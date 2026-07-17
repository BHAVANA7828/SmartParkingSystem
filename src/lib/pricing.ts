export const RATES = { bike: 20, car: 40, ev: 50 } as const;
export type VehicleType = keyof typeof RATES;

export function calculateAmount(vehicleType: VehicleType, hours: number): number {
  return Math.max(1, Math.ceil(hours)) * RATES[vehicleType];
}

export function formatINR(n: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
}
