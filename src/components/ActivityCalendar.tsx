import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { BookingRow, Img } from "@/components/loopin";
import { Button } from "@/components/ui/button";
import { fmtShort, pad, rangeDates } from "@/lib/logic";
import { useStore, type Booking } from "@/lib/store";
import { cn } from "@/lib/utils";

export function ActivityCalendar({
  bookings,
  onSelect,
}: {
  bookings: Booking[];
  onSelect: () => void;
}) {
  const s = useStore();
  const now = new Date();
  const [month, setMonth] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [selected, setSelected] = useState<string | null>(null);
  const first = new Date(month.year, month.month, 1);
  const lead = (first.getDay() + 6) % 7;
  const daysIn = new Date(month.year, month.month + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array(lead).fill(null),
    ...Array.from(
      { length: daysIn },
      (_, i) => `${month.year}-${pad(month.month + 1)}-${pad(i + 1)}`,
    ),
  ];
  const monthName = first.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const bookingsOn = (date: string) =>
    bookings.filter((booking) => rangeDates(booking.start, booking.end).includes(date));
  const monthBookings = bookings.filter(
    (booking) =>
      booking.start.slice(0, 7) === `${month.year}-${pad(month.month + 1)}` ||
      booking.end.slice(0, 7) === `${month.year}-${pad(month.month + 1)}` ||
      (booking.start < `${month.year}-${pad(month.month + 1)}-01` &&
        booking.end > `${month.year}-${pad(month.month + 1)}-${pad(daysIn)}`),
  );
  const visibleBookings = selected ? bookingsOn(selected) : monthBookings;
  const shift = (amount: number) => {
    const next = new Date(month.year, month.month + amount, 1);
    setMonth({ year: next.getFullYear(), month: next.getMonth() });
    setSelected(null);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border glass p-2">
        <div className="mb-2 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => shift(-1)}
            className="grid size-11 place-items-center rounded-full hover:bg-muted"
            aria-label="Previous month"
          >
            <ChevronLeft className="size-4" />
          </button>
          <p className="font-semibold">{monthName}</p>
          <button
            type="button"
            onClick={() => shift(1)}
            className="grid size-11 place-items-center rounded-full hover:bg-muted"
            aria-label="Next month"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        <div className="grid grid-cols-7 text-center text-xs font-medium text-muted-foreground">
          {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
            <span key={index} className="py-1">
              {day}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {cells.map((date, index) => {
            if (!date) return <span key={`empty-${index}`} />;
            const daily = bookingsOn(date);
            return (
              <button
                key={date}
                type="button"
                aria-pressed={selected === date}
                aria-label={`${fmtShort(date)}: ${daily.length} booking${daily.length === 1 ? "" : "s"}`}
                onClick={() => setSelected(date)}
                className={cn(
                  "mx-auto flex min-h-14 w-full max-w-11 flex-col items-center justify-start rounded-xl border border-transparent px-0.5 pt-1 text-xs",
                  daily.length > 0 && "border-primary/25 bg-primary/10",
                  selected === date && "border-primary bg-primary text-primary-foreground",
                )}
              >
                <span className="font-semibold">{Number(date.slice(8))}</span>
                <span className="mt-1 flex -space-x-1">
                  {daily.slice(0, 2).map((booking) => {
                    const item = s.items.find((candidate) => candidate.id === booking.itemId);
                    return item ? (
                      <Img
                        key={booking.id}
                        src={item.image}
                        alt=""
                        className="size-4 rounded-full border border-card"
                      />
                    ) : null;
                  })}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold">{selected ? fmtShort(selected) : `${monthName} bookings`}</p>
          {selected && (
            <Button variant="ghost" size="sm" onClick={() => setSelected(null)}>
              Show month
            </Button>
          )}
        </div>
        {visibleBookings.length ? (
          visibleBookings.map((booking) => (
            <div key={booking.id} onClick={onSelect}>
              <BookingRow b={booking} />
            </div>
          ))
        ) : (
          <p className="rounded-2xl border border-dashed p-5 text-center text-sm text-muted-foreground">
            {selected ? "No bookings on this day." : "No bookings this month."}
          </p>
        )}
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Tap a highlighted day to see its bookings.
      </p>
      <Link to="/activity" className="hidden" aria-hidden="true" tabIndex={-1}>
        My Activity
      </Link>
    </div>
  );
}
