import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { useRef } from "react";

export function QrTicket({ booking }: {
  booking: { id: string; slot: string; vehicle_number: string; start_time: string };
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const payload = JSON.stringify({
    id: booking.id, slot: booking.slot, vehicle: booking.vehicle_number, ts: booking.start_time,
  });

  function download() {
    const svg = wrapRef.current?.querySelector("svg");
    if (!svg) return;
    const data = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([data], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `parkpilot-${booking.slot}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="rounded-xl border border-border bg-gradient-card p-6 text-center">
      <div ref={wrapRef} className="inline-block rounded-lg bg-white p-3">
        <QRCodeSVG value={payload} size={180} level="M" />
      </div>
      <div className="mt-4 space-y-1 text-sm">
        <div className="font-mono text-xs text-muted-foreground">#{booking.id.slice(0, 8).toUpperCase()}</div>
        <div className="text-2xl font-bold">Slot {booking.slot}</div>
        <div className="text-muted-foreground">{booking.vehicle_number}</div>
      </div>
      <Button onClick={download} variant="outline" size="sm" className="mt-4">
        <Download className="mr-2 h-4 w-4" /> Download QR
      </Button>
    </div>
  );
}
