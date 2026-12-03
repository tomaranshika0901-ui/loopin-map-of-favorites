import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AvailabilityCalendar } from "@/components/AvailabilityCalendar";
import { BookingRow, Empty, Img, Shell } from "@/components/loopin";
import { Button } from "@/components/ui/button";
import { rangeDates } from "@/lib/logic";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/activity")({
  head: () => ({
    meta: [
      { title: "My activity — Loopin" },
      { name: "description", content: "Your borrowings, lending, requests and upcoming exchanges." },
      { property: "og:title", content: "My activity — Loopin" },
      { property: "og:description", content: "Your borrowings, lending, requests and upcoming exchanges." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Activity,
});

const TABS = ["Borrowing", "Lending", "Looking for", "Calendar", "Past"] as const;
const ACTIVE = ["pending", "confirmed", "in_use", "returned"];

function Activity() {
  const s = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Borrowing");
  const owned = new Set(s.items.filter((i) => i.ownerId === "me").map((i) => i.id));
  const borrowing = s.bookings.filter((b) => b.borrowerId === "me" && ACTIVE.includes(b.status));
  const lending = s.bookings.filter((b) => owned.has(b.itemId) && ACTIVE.includes(b.status));
  const past = s.bookings.filter((b) => (b.borrowerId === "me" || owned.has(b.itemId)) && !ACTIVE.includes(b.status));
  const myReqs = s.requests.filter((r) => r.userId === "me");
  const mine = s.bookings.filter((b) => b.borrowerId === "me" && ["confirmed", "in_use"].includes(b.status));
  const booked = new Set<string>(); mine.forEach((b) => rangeDates(b.start, b.end).forEach((d) => booked.add(d)));
  const pend = new Set<string>(); s.bookings.filter((b) => b.borrowerId === "me" && b.status === "pending").forEach((b) => rangeDates(b.start, b.end).forEach((d) => pend.add(d)));

  return (
    <Shell>
      <h1 className="px-4 pt-6 text-2xl font-bold">My Activity</h1>
      <div className="no-scrollbar sticky top-0 z-10 flex gap-2 overflow-x-auto bg-background px-4 py-3">
        {TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-medium", tab === t && "border-primary bg-primary text-primary-foreground")}>{t}</button>)}
      </div>
      <div className="space-y-3 px-4">
        {tab === "Borrowing" && (borrowing.length ? borrowing.map((b) => <BookingRow key={b.id} b={b} />) : <Empty title="Nothing borrowed yet" text="Find something nearby."><Button asChild><Link to="/">Explore</Link></Button></Empty>)}
        {tab === "Lending" && (
          <>
            {lending.length > 0 && <p className="text-sm font-semibold">Requests & bookings</p>}
            {lending.map((b) => <BookingRow key={b.id} b={b} />)}
            <div className="flex items-center justify-between pt-2"><p className="text-sm font-semibold">My listings</p><Link to="/list-item" className="text-sm font-semibold text-primary">+ New</Link></div>
            {s.items.filter((i) => i.ownerId === "me").map((i) => (
              <Link key={i.id} to="/item/$id" params={{ id: i.id }} className="flex items-center gap-3 rounded-2xl border glass p-3">
                <Img src={i.image} alt="" className="size-14 rounded-xl" />
                <div className="flex-1"><p className="font-semibold">{i.title}</p><p className="text-xs text-muted-foreground">{i.paused ? "Paused" : "Live"} · {i.blocked.length} blocked days</p></div>
                <span className="text-xs font-semibold text-primary">Manage</span>
              </Link>
            ))}
          </>
        )}
        {tab === "Looking for" && (
          <>
            {myReqs.map((r) => (
              <Link key={r.id} to="/requests/$id" params={{ id: r.id }} className="block rounded-2xl border glass p-4">
                <div className="flex justify-between"><p className="font-semibold">{r.title}</p><span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium capitalize">{r.status === "offers" ? `${r.offers.length} offer(s)` : r.status}</span></div>
                <p className="text-xs text-muted-foreground">{r.category} · within {r.maxKm} km</p>
              </Link>
            ))}
            <Button asChild variant="outline" className="w-full"><Link to="/requests">Browse community board</Link></Button>
          </>
        )}
        {tab === "Calendar" && (
          <>
            <AvailabilityCalendar ownerMode unavailable={new Set()} booked={booked} pending={pend} onPick={() => {}} />
            {mine.map((b) => <BookingRow key={b.id} b={b} />)}
          </>
        )}
        {tab === "Past" && (past.length ? past.map((b) => <BookingRow key={b.id} b={b} />) : <Empty title="No past exchanges" text="Completed and cancelled bookings show here." />)}
      </div>
    </Shell>
  );
}
