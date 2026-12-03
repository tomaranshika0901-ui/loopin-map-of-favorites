import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AvailabilityCalendar } from "@/components/AvailabilityCalendar";
import { Img, Shell, TopBar, Field, inputCls } from "@/components/loopin";
import { Button } from "@/components/ui/button";
import { fmtDate, inr, priceBreakdown, rangeIsFree, rentalDays } from "@/lib/logic";
import { actions, pendingFor, unavailableFor, userOf, useStore } from "@/lib/store";

export const Route = createFileRoute("/book/$id")({
  head: () => ({
    meta: [
      { title: "Check availability — Loopin" },
      { name: "description", content: "Pick your dates, see the full price and send a borrow request." },
      { property: "og:title", content: "Check availability — Loopin" },
      { property: "og:description", content: "Pick your dates, see the full price and send a borrow request." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Book,
});

const TIMES = ["08:00", "09:00", "10:00", "11:00", "12:00", "14:00", "16:00", "18:00", "20:00"];

function Book() {
  const { id } = Route.useParams();
  const s = useStore();
  const nav = useNavigate();
  const item = s.items.find((i) => i.id === id);
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const [pickup, setPickup] = useState("10:00");
  const [ret, setRet] = useState("10:00");
  const [error, setError] = useState("");
  if (!item) return <Shell><TopBar title="Not found" /></Shell>;
  const unav = unavailableFor(s, item.id);

  const pick = (d: string) => {
    setError("");
    if (!start || end || d < start) { setStart(d); setEnd(null); return; }
    if (!rangeIsFree(start, d, unav)) { setError("Your range includes unavailable dates. Pick a different end date."); return; }
    if (rentalDays(start, d) > item.maxDays) { setError(`Maximum rental is ${item.maxDays} days.`); return; }
    setEnd(d);
  };
  const p = start && end ? priceBreakdown(item.price, item.deposit, start, end) : null;
  const submit = () => {
    if (!start || !end) return;
    if (start === end && ret <= pickup) { setError("Return time must be after pickup time."); return; }
    const r = actions.requestBooking({ itemId: item.id, start, end, pickupTime: pickup, returnTime: ret });
    if ("error" in r) { setError(r.error!); return; }
    toast.success("Request sent! Waiting for owner approval.");
    nav({ to: "/booking/$id", params: { id: r.id! } });
  };

  return (
    <Shell nav={false}>
      <TopBar title="Select dates" />
      <div className="space-y-4 px-4">
        <div className="flex items-center gap-3 rounded-2xl border glass p-3"><Img src={item.image} alt="" className="size-14 rounded-xl" /><div><p className="font-semibold">{item.title}</p><p className="text-xs text-muted-foreground">Owner: {userOf(item.ownerId).name}</p></div></div>
        <AvailabilityCalendar unavailable={unav} pending={pendingFor(s, item.id)} start={start} end={end} onPick={pick} />
        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-secondary p-3 text-sm">
          <div><p className="text-xs text-secondary-foreground">Pickup</p><p className="font-semibold">{start ? fmtDate(start) : "Select date"}</p></div>
          <div><p className="text-xs text-secondary-foreground">Return</p><p className="font-semibold">{end ? fmtDate(end) : "Select date"}</p></div>
        </div>
        {error && <p className="rounded-xl bg-danger-soft p-3 text-sm text-destructive">{error}</p>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Pickup time"><select value={pickup} onChange={(e) => setPickup(e.target.value)} className={inputCls}>{TIMES.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Return time"><select value={ret} onChange={(e) => setRet(e.target.value)} className={inputCls}>{TIMES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        </div>
        {p && (
          <div className="space-y-2 rounded-2xl border glass p-4 text-sm">
            <p className="font-bold">Price breakdown</p>
            <Row l={`${item.price ? inr(item.price) : "Free"} × ${p.days} day${p.days > 1 ? "s" : ""}`} r={inr(p.subtotal)} />
            <Row l="Service fee (5%)" r={inr(p.fee)} />
            <Row l="Refundable deposit" r={inr(p.deposit)} />
            <div className="border-t pt-2"><Row l={<b>Total due</b>} r={<b>{inr(p.total)}</b>} /></div>
            <p className="text-xs text-muted-foreground">Deposit is refunded within 48 h after the owner confirms the item was returned in the same condition. No payment is taken until the owner approves.</p>
          </div>
        )}
      </div>
      <div className="sticky bottom-0 mt-4 border-t bg-card p-4">
        <Button size="lg" className="w-full" disabled={!p} onClick={submit}>{p ? `Send request · ${inr(p.total)}` : "Select start and end dates"}</Button>
      </div>
    </Shell>
  );
}
const Row = ({ l, r }: { l: React.ReactNode; r: React.ReactNode }) => <div className="flex justify-between"><span className="text-muted-foreground">{l}</span><span>{r}</span></div>;
