import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { pad, todayISO } from "@/lib/logic";
import { cn } from "@/lib/utils";

type Props = {
  unavailable: Set<string>;
  pending?: Set<string>;
  start?: string | null;
  end?: string | null;
  onPick: (d: string) => void;
  /** owner mode: past days disabled only; unavailable dates still clickable (to unblock) */
  ownerMode?: boolean;
  booked?: Set<string>;
};

export function AvailabilityCalendar({
  unavailable,
  pending,
  start,
  end,
  onPick,
  ownerMode,
  booked,
}: Props) {
  const t = todayISO();
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const first = new Date(ym.y, ym.m, 1);
  const lead = (first.getDay() + 6) % 7;
  const daysIn = new Date(ym.y, ym.m + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array(lead).fill(null),
    ...Array.from({ length: daysIn }, (_, i) => `${ym.y}-${pad(ym.m + 1)}-${pad(i + 1)}`),
  ];
  const shift = (n: number) =>
    setYm(({ y, m }) => {
      const d = new Date(y, m + n, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  const canPrev = ym.y > now.getFullYear() || ym.m > now.getMonth();

  return (
    <div className="rounded-2xl border glass p-2">
      <div className="mb-3 flex items-center justify-between px-2">
        <button
          disabled={!canPrev}
          onClick={() => shift(-1)}
          className="grid size-11 place-items-center rounded-full hover:bg-muted disabled:opacity-30"
          aria-label="Previous month"
        >
          <ChevronLeft className="size-4" />
        </button>
        <p className="font-semibold">
          {first.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
        </p>
        <button
          onClick={() => shift(1)}
          className="grid size-11 place-items-center rounded-full hover:bg-muted"
          aria-label="Next month"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center text-xs font-medium text-muted-foreground">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i} className="py-1">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((d, i) => {
          if (!d) return <span key={i} />;
          const past = d < t;
          const isBooked = booked?.has(d);
          const un = unavailable.has(d);
          const pend = pending?.has(d);
          const edge = d === start || d === end;
          const inRange = start && end && d > start && d < end;
          const disabled = past || (!ownerMode && un) || (ownerMode && isBooked);
          return (
            <button
              key={d}
              disabled={disabled}
              onClick={() => onPick(d)}
              className={cn(
                "relative mx-auto grid size-11 place-items-center rounded-full text-sm transition",
                past && "text-muted-foreground/40",
                !past && un && !ownerMode && "text-muted-foreground/50 line-through",
                ownerMode && un && !isBooked && "bg-muted text-muted-foreground line-through",
                isBooked && "bg-success-soft text-success",
                pend && !edge && !inRange && "bg-warning-soft text-warning",
                inRange && "rounded-none bg-primary/20",
                edge && "bg-primary font-semibold text-primary-foreground",
                !disabled && !edge && "hover:ring-1 hover:ring-primary",
              )}
            >
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
        <Legend cls="bg-primary" label="Selected" />
        <Legend cls="bg-warning-soft border border-warning" label="Pending" />
        {ownerMode && <Legend cls="bg-success-soft border border-success" label="Booked" />}
        <Legend cls="bg-muted border" label={ownerMode ? "Blocked" : "Unavailable"} />
      </div>
    </div>
  );
}
const Legend = ({ cls, label }: { cls: string; label: string }) => (
  <span className="inline-flex items-center gap-1.5">
    <span className={cn("size-3 rounded-full", cls)} />
    {label}
  </span>
);
