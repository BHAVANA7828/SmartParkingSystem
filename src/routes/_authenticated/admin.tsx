import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/stat-card";
import { Users, MapPin, CalendarCheck, IndianRupee, CircleCheck, CircleAlert } from "lucide-react";
import { formatINR } from "@/lib/pricing";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid, Legend } from "recharts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { format } from "date-fns";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Admin — ParkPilot" }] }),
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.from("user_roles").select("role").eq("user_id", (context as any).user.id).eq("role", "admin").maybeSingle();
    if (!data) throw redirect({ to: "/dashboard" });
  },
  component: AdminPanel,
});

function AdminPanel() {
  const [stats, setStats] = useState({ users: 0, slots: 0, today: 0, revenue: 0, available: 0, occupied: 0 });
  const [monthly, setMonthly] = useState<any[]>([]);
  const [util, setUtil] = useState<any[]>([]);
  const [peakHours, setPeakHours] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);

  async function load() {
    const [{ count: users }, { data: slots }, { data: allBookings }] = await Promise.all([
      supabase.from("profiles").select("*", { count: "exact", head: true }),
      supabase.from("parking_slots").select("*"),
      supabase.from("bookings").select("*, parking_slots(slot_number)").order("created_at", { ascending: false }),
    ]);

    const today = new Date().toDateString();
    const todaysBookings = (allBookings ?? []).filter(b => new Date(b.created_at).toDateString() === today);
    const revenue = (allBookings ?? []).reduce((s, b) => s + Number(b.amount), 0);

    setStats({
      users: users ?? 0,
      slots: slots?.length ?? 0,
      today: todaysBookings.length,
      revenue,
      available: slots?.filter(s => s.status === "available").length ?? 0,
      occupied: slots?.filter(s => s.status === "occupied" || s.status === "reserved").length ?? 0,
    });

    // Monthly bookings (last 6 months)
    const months = new Map<string, { bookings: number; revenue: number }>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setMonth(d.getMonth() - i); d.setDate(1);
      months.set(format(d, "MMM"), { bookings: 0, revenue: 0 });
    }
    (allBookings ?? []).forEach(b => {
      const k = format(new Date(b.created_at), "MMM");
      if (months.has(k)) {
        const cur = months.get(k)!;
        months.set(k, { bookings: cur.bookings + 1, revenue: cur.revenue + Number(b.amount) });
      }
    });
    setMonthly(Array.from(months, ([name, v]) => ({ name, ...v })));

    // Slot utilization by type
    const byType: Record<string, number> = { car: 0, bike: 0, ev: 0 };
    (allBookings ?? []).forEach(b => { byType[b.vehicle_type] = (byType[b.vehicle_type] || 0) + 1; });
    setUtil([
      { name: "Car", value: byType.car, fill: "var(--chart-1)" },
      { name: "Bike", value: byType.bike, fill: "var(--chart-2)" },
      { name: "EV", value: byType.ev, fill: "var(--chart-3)" },
    ]);

    // Peak hours (AI-style prediction from historical data)
    const hours = new Array(24).fill(0);
    (allBookings ?? []).forEach(b => { hours[new Date(b.start_time).getHours()]++; });
    setPeakHours(hours.map((v, h) => ({ hour: `${h}:00`, bookings: v })));

    setBookings((allBookings ?? []).slice(0, 20));
  }

  useEffect(() => { load(); }, []);

  async function updateSlotStatus(id: string, status: "available" | "occupied" | "reserved" | "maintenance") {
    const { error } = await supabase.rpc("set_slot_status", { _slot_id: id, _status: status });
    if (error) return toast.error(error.message);
    toast.success("Slot updated");
    load();
  }

  async function cancelBooking(id: string, slotId: string) {
    await supabase.from("bookings").update({ status: "cancelled" }).eq("id", id);
    await supabase.rpc("set_slot_status", { _slot_id: slotId, _status: "available" });
    toast.success("Cancelled");
    load();
  }

  const bestHour = peakHours.reduce((a, b) => (b.bookings > a.bookings ? b : a), { hour: "-", bookings: 0 });
  const quietHour = peakHours.filter(p => p.bookings === 0)[0]?.hour ?? "off-peak hours";

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full">
      <div>
        <h1 className="text-3xl font-bold">Admin panel</h1>
        <p className="text-sm text-muted-foreground">Full operational overview and management.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Users" value={stats.users} icon={Users} tone="primary" />
        <StatCard label="Slots" value={stats.slots} icon={MapPin} tone="default" />
        <StatCard label="Today" value={stats.today} icon={CalendarCheck} tone="success" hint="Bookings" />
        <StatCard label="Revenue" value={formatINR(stats.revenue)} icon={IndianRupee} tone="warning" hint="All time" />
        <StatCard label="Available" value={stats.available} icon={CircleCheck} tone="success" />
        <StatCard label="Occupied" value={stats.occupied} icon={CircleAlert} tone="destructive" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-semibold mb-4">Monthly bookings & revenue</h2>
          <div className="h-64">
            <ResponsiveContainer>
              <LineChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Legend />
                <Line type="monotone" dataKey="bookings" stroke="var(--chart-1)" strokeWidth={2} />
                <Line type="monotone" dataKey="revenue" stroke="var(--chart-2)" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-6">
          <h2 className="font-semibold mb-4">Utilization by vehicle</h2>
          <div className="h-64">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={util} dataKey="value" nameKey="name" outerRadius={90} label>
                  {util.map((e, i) => <Cell key={i} fill={e.fill} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="p-6 bg-gradient-card">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold">🧠 Peak-hour prediction</h2>
            <p className="text-sm text-muted-foreground">Based on historical booking patterns.</p>
          </div>
          <div className="text-right">
            <div className="text-sm text-muted-foreground">Best time to visit</div>
            <div className="text-2xl font-bold text-success">{quietHour}</div>
            <div className="text-xs text-muted-foreground">Peak: {bestHour.hour} ({bestHour.bookings} bookings)</div>
          </div>
        </div>
        <div className="h-48 mt-4">
          <ResponsiveContainer>
            <BarChart data={peakHours}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="hour" fontSize={10} />
              <YAxis fontSize={10} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
              <Bar dataKey="bookings" fill="var(--primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="font-semibold mb-4">Recent bookings</h2>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow><TableHead>ID</TableHead><TableHead>Slot</TableHead><TableHead>Vehicle</TableHead><TableHead>Amount</TableHead><TableHead>Status</TableHead><TableHead></TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {bookings.map(b => (
                <TableRow key={b.id}>
                  <TableCell className="font-mono text-xs">#{b.id.slice(0, 8).toUpperCase()}</TableCell>
                  <TableCell><Badge variant="secondary">{b.parking_slots?.slot_number}</Badge></TableCell>
                  <TableCell>{b.vehicle_number}</TableCell>
                  <TableCell>{formatINR(Number(b.amount))}</TableCell>
                  <TableCell><Badge>{b.status}</Badge></TableCell>
                  <TableCell>
                    {b.status === "active" && <Button size="sm" variant="ghost" onClick={() => cancelBooking(b.id, b.slot_id)}>Cancel</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
