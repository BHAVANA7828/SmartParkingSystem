import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { calculateAmount, formatINR, RATES, type VehicleType } from "@/lib/pricing";
import { QrTicket } from "@/components/qr-ticket";
import { Zap, ShieldCheck, Star } from "lucide-react";

export const Route = createFileRoute("/_authenticated/slots")({
  head: () => ({ meta: [{ title: "Book a slot — ParkPilot" }] }),
  component: SlotsPage,
});

type Slot = {
  id: string; slot_number: string; floor: number; slot_type: VehicleType;
  status: "available" | "occupied" | "reserved" | "maintenance";
  is_ev_charging: boolean; is_covered: boolean; is_premium: boolean; hourly_rate: number;
};

function SlotsPage() {
  const { user } = useAuth();
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selected, setSelected] = useState<Slot | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState<any>(null);

  // form
  const [name, setName] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [hours, setHours] = useState(2);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState(new Date().toTimeString().slice(0, 5));
  const [loading, setLoading] = useState(false);

  async function loadSlots() {
    const { data } = await supabase.from("parking_slots").select("*").order("slot_number");
    if (data) setSlots(data as Slot[]);
  }

  useEffect(() => { loadSlots(); }, []);
  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("full_name, vehicle_number").eq("id", user.id).maybeSingle()
      .then(({ data }) => { if (data) { setName(data.full_name ?? ""); setVehicle(data.vehicle_number ?? ""); } });
  }, [user]);

  const filteredSlots = slots.filter(s => {
    if (filter === "available" && s.status !== "available") return false;
    if (filter === "occupied" && s.status !== "occupied") return false;
    if (filter === "ev" && !s.is_ev_charging) return false;
    if (filter === "covered" && !s.is_covered) return false;
    if (filter === "premium" && !s.is_premium) return false;
    if (typeFilter !== "all" && s.slot_type !== typeFilter) return false;
    return true;
  });

  const floors = Array.from(new Set(filteredSlots.map(s => s.floor))).sort();

  function openBook(slot: Slot) {
    if (slot.status !== "available") { toast.error("Slot not available"); return; }
    setSelected(slot);
    setOpen(true);
  }

  async function submit() {
    if (!user || !selected) return;
    if (!name || !vehicle) { toast.error("Fill in your details"); return; }
    setLoading(true);
    const start = new Date(`${date}T${time}`);
    const end = new Date(start.getTime() + hours * 3600 * 1000);
    const amount = calculateAmount(selected.slot_type, hours);
    const { data: booking, error } = await supabase.from("bookings").insert({
      user_id: user.id, slot_id: selected.id, name, vehicle_number: vehicle,
      vehicle_type: selected.slot_type, start_time: start.toISOString(), end_time: end.toISOString(),
      duration_hours: hours, amount, status: "active",
    }).select("*, parking_slots(slot_number)").single();
    if (error) { setLoading(false); toast.error(error.message); return; }
    await supabase.rpc("set_slot_status", { _slot_id: selected.id, _status: "reserved" });
    await supabase.from("payments").insert({ booking_id: booking.id, user_id: user.id, amount, status: "paid", method: "card" });
    setLoading(false);
    setOpen(false);
    setConfirmation(booking);
    loadSlots();
    toast.success("Booking confirmed!");
  }

  const statusStyle = (s: Slot["status"], isSelected: boolean) => {
    if (isSelected) return "bg-primary text-primary-foreground border-primary";
    switch (s) {
      case "available": return "bg-success/10 text-success border-success/30 hover:bg-success/20";
      case "occupied": return "bg-destructive/10 text-destructive border-destructive/30 cursor-not-allowed";
      case "reserved": return "bg-warning/10 text-warning border-warning/30 cursor-not-allowed";
      default: return "bg-muted text-muted-foreground border-border cursor-not-allowed";
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full">
      <div>
        <h1 className="text-3xl font-bold">Book a slot</h1>
        <p className="text-sm text-muted-foreground">Pick any green slot on the map to reserve.</p>
      </div>

      <Card className="p-4 flex flex-wrap items-center gap-3">
        <ToggleGroup type="single" value={filter} onValueChange={(v) => v && setFilter(v)}>
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          <ToggleGroupItem value="available">Available</ToggleGroupItem>
          <ToggleGroupItem value="occupied">Occupied</ToggleGroupItem>
          <ToggleGroupItem value="ev">EV</ToggleGroupItem>
          <ToggleGroupItem value="covered">Covered</ToggleGroupItem>
          <ToggleGroupItem value="premium">Premium</ToggleGroupItem>
        </ToggleGroup>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Vehicle" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All vehicles</SelectItem>
            <SelectItem value="car">Car — {formatINR(RATES.car)}/hr</SelectItem>
            <SelectItem value="bike">Bike — {formatINR(RATES.bike)}/hr</SelectItem>
            <SelectItem value="ev">EV — {formatINR(RATES.ev)}/hr</SelectItem>
          </SelectContent>
        </Select>
        <div className="ml-auto flex gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-success" /> Available</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-destructive" /> Occupied</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-warning" /> Reserved</span>
        </div>
      </Card>

      {floors.map((floor) => (
        <Card key={floor} className="p-6">
          <h2 className="mb-4 font-semibold">Floor {floor}</h2>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-3">
            {filteredSlots.filter(s => s.floor === floor).map((s) => (
              <button
                key={s.id}
                onClick={() => openBook(s)}
                disabled={s.status !== "available"}
                className={cn(
                  "relative aspect-square rounded-lg border-2 font-semibold text-sm flex flex-col items-center justify-center transition-all",
                  statusStyle(s.status, selected?.id === s.id),
                )}
              >
                <span>{s.slot_number}</span>
                <span className="mt-0.5 flex gap-0.5">
                  {s.is_ev_charging && <Zap className="h-3 w-3" />}
                  {s.is_covered && <ShieldCheck className="h-3 w-3" />}
                  {s.is_premium && <Star className="h-3 w-3" />}
                </span>
              </button>
            ))}
          </div>
        </Card>
      ))}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reserve slot {selected?.slot_number}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="flex gap-2">
                {selected.is_ev_charging && <Badge variant="secondary"><Zap className="h-3 w-3 mr-1" />EV</Badge>}
                {selected.is_covered && <Badge variant="secondary"><ShieldCheck className="h-3 w-3 mr-1" />Covered</Badge>}
                {selected.is_premium && <Badge variant="secondary"><Star className="h-3 w-3 mr-1" />Premium</Badge>}
                <Badge>{formatINR(selected.hourly_rate)}/hr</Badge>
              </div>
              <div className="space-y-2"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
              <div className="space-y-2"><Label>Vehicle number</Label><Input value={vehicle} onChange={(e) => setVehicle(e.target.value)} placeholder="MH12AB1234" /></div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>Date</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
                <div className="space-y-2"><Label>Time</Label><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
                <div className="space-y-2"><Label>Hours</Label><Input type="number" min={1} max={24} value={hours} onChange={(e) => setHours(Number(e.target.value))} /></div>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-secondary/60 p-3">
                <span className="text-sm text-muted-foreground">Total ({hours}h × {formatINR(RATES[selected.slot_type])})</span>
                <span className="text-xl font-bold">{formatINR(calculateAmount(selected.slot_type, hours))}</span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submit} disabled={loading}>Confirm & pay</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmation} onOpenChange={(o) => !o && setConfirmation(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Booking confirmed 🎉</DialogTitle></DialogHeader>
          {confirmation && (
            <QrTicket booking={{
              id: confirmation.id,
              slot: confirmation.parking_slots?.slot_number,
              vehicle_number: confirmation.vehicle_number,
              start_time: confirmation.start_time,
            }} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
