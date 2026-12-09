import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { UpiPromptDialog } from "@/components/AccountDialogs";
import { AvailabilityCalendar } from "@/components/AvailabilityCalendar";
import { BookingPrice } from "@/components/BookingPrice";
import { Img, Shell, TopBar } from "@/components/loopin";
import { Button } from "@/components/ui/button";
import { fmtDate, inr, priceBreakdown, rangeIsFree, rentalDays } from "@/lib/logic";
import { actions, pendingFor, unavailableFor, userOf, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/book/$id")({
  head: () => ({
    meta: [
      { title: "Check availability — Loopin" },
      {
        name: "description",
        content: "Pick your dates, see the full price and send a borrow request.",
      },
      { property: "og:title", content: "Check availability — Loopin" },
      {
        property: "og:description",
        content: "Pick your dates, see the full price and send a borrow request.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Book,
});

const TIME_SLOTS = [
  { id: "morning", label: "Morning", hours: "9–12", pickup: "09:00", return: "12:00" },
  { id: "afternoon", label: "Afternoon", hours: "12–4", pickup: "12:00", return: "16:00" },
  { id: "evening", label: "Evening", hours: "4–8", pickup: "16:00", return: "20:00" },
];

function Book() {
  const { id } = Route.useParams();
  const s = useStore();
  const nav = useNavigate();
  const item = s.items.find((i) => i.id === id);
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const [slot, setSlot] = useState("morning");
  const [error, setError] = useState("");
  const [upiOpen, setUpiOpen] = useState(false);
  if (!item)
    return (
      <Shell>
        <TopBar title="Not found" />
      </Shell>
    );
  const unav = unavailableFor(s, item.id);

  const pick = (d: string) => {
    setError("");
    if (!start || end || d < start) {
      setStart(d);
      setEnd(null);
      return;
    }
    if (!rangeIsFree(start, d, unav)) {
      setError("Your range includes unavailable dates. Pick a different end date.");
      return;
    }
    if (rentalDays(start, d) > item.maxDays) {
      setError(`Maximum rental is ${item.maxDays} days.`);
      return;
    }
    setEnd(d);
  };
  const p = start && end ? priceBreakdown(item.price, item.deposit, start, end) : null;
  const createBooking = () => {
    if (!start || !end) return;
    const time = TIME_SLOTS.find((timeSlot) => timeSlot.id === slot)!;
    const r = actions.requestBooking({
      itemId: item.id,
      start,
      end,
      pickupTime: time.pickup,
      returnTime: time.return,
    });
    if ("error" in r) {
      setError(r.error!);
      return;
    }
    toast.success("Request sent! Waiting for owner approval.");
    nav({ to: "/booking/$id", params: { id: r.id! } });
  };
  const submit = () => {
    if (!start || !end) return;
    if (!s.user.upiId) {
      setUpiOpen(true);
      return;
    }
    createBooking();
  };

  return (
    <Shell nav={false}>
      <TopBar title="Select dates" />
      <div className="space-y-4 px-4">
        <div className="flex items-center gap-3 rounded-2xl border glass p-3">
          <Img src={item.image} alt="" className="size-14 rounded-xl" />
          <div>
            <p className="font-semibold">{item.title}</p>
            <p className="text-xs text-muted-foreground">Owner: {userOf(item.ownerId).name}</p>
          </div>
        </div>
        <AvailabilityCalendar
          unavailable={unav}
          pending={pendingFor(s, item.id)}
          start={start}
          end={end}
          onPick={pick}
        />
        {start && end && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Pickup & return time</p>
            <div
              className="no-scrollbar flex gap-2 overflow-x-auto"
              aria-label="Pickup and return time"
            >
              {TIME_SLOTS.map((time) => (
                <button
                  key={time.id}
                  type="button"
                  aria-pressed={slot === time.id}
                  onClick={() => setSlot(time.id)}
                  className={cn(
                    "glass min-h-11 shrink-0 whitespace-nowrap rounded-full border px-3 text-xs font-semibold",
                    slot === time.id && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {time.label} ({time.hours})
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-secondary p-3 text-sm">
          <div>
            <p className="text-xs text-secondary-foreground">Pickup</p>
            <p className="font-semibold">{start ? fmtDate(start) : "Select date"}</p>
          </div>
          <div>
            <p className="text-xs text-secondary-foreground">Return</p>
            <p className="font-semibold">{end ? fmtDate(end) : "Select date"}</p>
          </div>
        </div>
        {error && <p className="rounded-xl bg-danger-soft p-3 text-sm text-destructive">{error}</p>}
        <BookingPrice pricePerDay={item.price} deposit={item.deposit} start={start} end={end} />
      </div>
      <div className="sticky bottom-0 mt-4 border-t bg-card p-4">
        <Button size="lg" className="w-full" disabled={!p} onClick={submit}>
          {p ? `Send request · ${inr(p.total)}` : "Select start and end dates"}
        </Button>
      </div>
      <UpiPromptDialog
        open={upiOpen}
        onOpenChange={setUpiOpen}
        initialUpi={s.user.upiId ?? ""}
        onSaved={() => createBooking()}
      />
    </Shell>
  );
}
