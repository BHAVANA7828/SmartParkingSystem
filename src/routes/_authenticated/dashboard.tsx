import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { StatCard } from "@/components/stat-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, CircleCheck, CircleAlert, Clock, TrendingUp } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { formatINR } from "@/lib/pricing";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, LineChart, Line, CartesianGrid } from "recharts";
import { format } from "date-fns";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — ParkPilot" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ total: 0, available: 0, occupied: 0, reserved: 0 });
  const [current, setCurrent] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);

  useEffect(() => {
    async function load() {
      const { data: slots } = await supabase.from("parking_slots").select("status");
      if (slots) {
        setStats({
          total: slots.length,
          available: slots.filter(s => s.status === "available").length,
          occupied: slots.filter(s => s.status === "occupied").length,
          reserved: slots.filter(s => s.status === "reserved").length,
        });
      }
      if (!user) return;
      const { data: bookings } = await supabase
        .from("bookings")
        .select("*, parking_slots(slot_number)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10);
      if (bookings) {
        setHistory(bookings);
        setCurrent(bookings.find(b => b.status === "active") ?? null);
        // Chart: bookings per day (last 7)
        const map = new Map<string, number>();
        for (let i = 6; i >= 0; i--) {
          const d = new Date(); d.setDate(d.getDate() - i);
          map.set(format(d, "MMM d"), 0);
        }
        for (const b of bookings) {
          const k = format(new Date(b.created_at), "MMM d");
          if (map.has(k)) map.set(k, (map.get(k) || 0) + 1);
        }
        setChartData(Array.from(map, ([name, value]) => ({ name, value })));
      }
    }
    load();
  }, [user]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Overview</h1>
          <p className="text-sm text-muted-foreground">Live parking availability and your bookings.</p>
        </div>
        <Link to="/slots"><Button className="shadow-elegant">Book a slot</Button></Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total slots" value={stats.total} icon={MapPin} tone="primary" />
        <StatCard label="Available" value={stats.available} icon={CircleCheck} tone="success" />
        <StatCard label="Occupied" value={stats.occupied} icon={CircleAlert} tone="destructive" />
        <StatCard label="Reserved" value={stats.reserved} icon={Clock} tone="warning" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Your bookings this week</h2>
              <p className="text-xs text-muted-foreground">Last 7 days</p>
            </div>
            <TrendingUp className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Bar dataKey="value" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-6">
          <h2 className="font-semibold">Current booking</h2>
          {current ? (
            <div className="mt-4 space-y-2">
              <div className="text-3xl font-bold">Slot {current.parking_slots?.slot_number}</div>
              <div className="text-sm text-muted-foreground">{current.vehicle_number} · {current.vehicle_type}</div>
              <div className="text-sm">Until {format(new Date(current.end_time), "PPp")}</div>
              <div className="text-sm font-medium">{formatINR(Number(current.amount))}</div>
              <Link to="/history"><Button variant="outline" size="sm" className="mt-2 w-full">View details</Button></Link>
            </div>
          ) : (
            <div className="mt-6 text-center text-sm text-muted-foreground">
              <p>No active booking.</p>
              <Link to="/slots"><Button variant="outline" size="sm" className="mt-4">Book now</Button></Link>
            </div>
          )}
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="font-semibold">Recent bookings</h2>
        {history.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No bookings yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-border">
            {history.slice(0, 5).map((b) => (
              <div key={b.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <div className="font-medium">Slot {b.parking_slots?.slot_number} · {b.vehicle_number}</div>
                  <div className="text-xs text-muted-foreground">{format(new Date(b.start_time), "PPp")}</div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs font-medium capitalize px-2 py-1 rounded-md bg-secondary">{b.status}</span>
                  <span className="font-medium">{formatINR(Number(b.amount))}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
