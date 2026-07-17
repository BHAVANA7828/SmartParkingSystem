import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { formatINR } from "@/lib/pricing";
import { Search, XCircle, Download } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({ meta: [{ title: "History — ParkPilot" }] }),
  component: HistoryPage,
});

function HistoryPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");

  async function load() {
    if (!user) return;
    const { data } = await supabase.from("bookings")
      .select("*, parking_slots(slot_number)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setRows(data ?? []);
  }

  useEffect(() => { load(); }, [user]);

  async function cancel(id: string, slotId: string) {
    const { error } = await supabase.from("bookings").update({ status: "cancelled" }).eq("id", id);
    if (error) return toast.error(error.message);
    await supabase.rpc("set_slot_status", { _slot_id: slotId, _status: "available" });
    toast.success("Booking cancelled");
    load();
  }

  const filtered = rows.filter(r => {
    if (status !== "all" && r.status !== status) return false;
    if (q && !`${r.parking_slots?.slot_number} ${r.vehicle_number} ${r.id}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  function exportCSV() {
    const header = ["Booking ID", "Slot", "Vehicle", "Type", "Start", "End", "Hours", "Amount", "Status"];
    const csv = [header.join(","), ...filtered.map(r => [
      r.id, r.parking_slots?.slot_number, r.vehicle_number, r.vehicle_type,
      r.start_time, r.end_time, r.duration_hours, r.amount, r.status,
    ].join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "bookings.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  const statusBadge = (s: string) => {
    const map: Record<string, string> = {
      active: "bg-success/10 text-success", completed: "bg-secondary text-secondary-foreground",
      cancelled: "bg-muted text-muted-foreground", expired: "bg-destructive/10 text-destructive",
    };
    return <span className={`px-2 py-0.5 rounded-md text-xs font-medium capitalize ${map[s]}`}>{s}</span>;
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Booking history</h1>
          <p className="text-sm text-muted-foreground">All your parking reservations.</p>
        </div>
        <Button variant="outline" onClick={exportCSV}><Download className="mr-2 h-4 w-4" />Export CSV</Button>
      </div>

      <Card className="p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search slot, vehicle, ID..." className="pl-9" />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="expired">Expired</SelectItem>
          </SelectContent>
        </Select>
      </Card>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead><TableHead>Slot</TableHead><TableHead>Vehicle</TableHead>
              <TableHead>Start</TableHead><TableHead>Hours</TableHead><TableHead>Amount</TableHead>
              <TableHead>Status</TableHead><TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow><TableCell colSpan={8} className="text-center text-sm text-muted-foreground py-8">No bookings found.</TableCell></TableRow>
            )}
            {filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-mono text-xs">#{r.id.slice(0, 8).toUpperCase()}</TableCell>
                <TableCell><Badge variant="secondary">{r.parking_slots?.slot_number}</Badge></TableCell>
                <TableCell>{r.vehicle_number}</TableCell>
                <TableCell className="text-sm">{format(new Date(r.start_time), "PP p")}</TableCell>
                <TableCell>{r.duration_hours}h</TableCell>
                <TableCell className="font-medium">{formatINR(Number(r.amount))}</TableCell>
                <TableCell>{statusBadge(r.status)}</TableCell>
                <TableCell>
                  {r.status === "active" && (
                    <Button size="sm" variant="ghost" onClick={() => cancel(r.id, r.slot_id)}>
                      <XCircle className="h-4 w-4 mr-1" />Cancel
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
