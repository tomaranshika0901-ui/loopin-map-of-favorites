import { inr, priceBreakdown } from "@/lib/logic";

export function BookingPrice({
  pricePerDay,
  deposit,
  start,
  end,
}: {
  pricePerDay: number;
  deposit: number;
  start?: string | null;
  end?: string | null;
}) {
  const price = start && end ? priceBreakdown(pricePerDay, deposit, start, end) : null;

  return (
    <div className="space-y-2 rounded-2xl border glass p-4 text-sm">
      <p className="font-bold">Price breakdown</p>
      {price ? (
        <p>
          <span className="text-muted-foreground">Rent: </span>
          {price.days} day{price.days === 1 ? "" : "s"} × {inr(pricePerDay)} ={" "}
          <span className="font-medium">{inr(price.subtotal)}</span>
        </p>
      ) : (
        <p className="text-muted-foreground">Rent: select start and end dates</p>
      )}
      <Row label="Service fee (5%):" value={price ? inr(price.fee) : "—"} />
      <Row label="Refundable deposit:" value={inr(deposit)} />
      <div className="border-t pt-2">
        <Row label="Total:" value={price ? inr(price.total) : "—"} bold />
      </div>
      <p className="text-xs text-muted-foreground">
        You won't be charged until the owner accepts. Deposit returned within 48 h after a safe
        return.
      </p>
    </div>
  );
}

function Row({ label, value, bold = false }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${bold ? "font-bold" : ""}`}>
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  );
}
