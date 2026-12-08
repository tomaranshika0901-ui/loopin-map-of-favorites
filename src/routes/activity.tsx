import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, CalendarDays, MapPin, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ActivityCalendar } from "@/components/ActivityCalendar";
import { BookingRow, Empty, Img, Shell, StatusBadge } from "@/components/loopin";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { fmtCompactRange, formatOfferCount, inr, priceBreakdown } from "@/lib/logic";
import { actions, userOf, useStore, type Booking, type Item } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/activity")({
  head: () => ({
    meta: [
      { title: "My activity — Loopin" },
      {
        name: "description",
        content: "Your borrowings, lending, requests and upcoming exchanges.",
      },
      { property: "og:title", content: "My activity — Loopin" },
      {
        property: "og:description",
        content: "Your borrowings, lending, requests and upcoming exchanges.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Activity,
});

const TABS = ["Borrowing", "Lending", "Requests", "Past"] as const;
const ACTIVE = ["pending", "confirmed", "in_use", "returned"];

function Activity() {
  const s = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Borrowing");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const owned = new Set(s.items.filter((item) => item.ownerId === "me").map((item) => item.id));
  const relevant = s.bookings.filter(
    (booking) => booking.borrowerId === "me" || owned.has(booking.itemId),
  );
  const borrowing = relevant.filter(
    (booking) => booking.borrowerId === "me" && ACTIVE.includes(booking.status),
  );
  const lending = relevant.filter(
    (booking) => owned.has(booking.itemId) && ACTIVE.includes(booking.status),
  );
  const past = relevant.filter((booking) => !ACTIVE.includes(booking.status));
  const myRequests = s.requests.filter((request) => request.userId === "me");
  const lendingRequests = lending.filter((booking) => booking.status === "pending");
  const upcoming = lending.filter((booking) => booking.status !== "pending");

  return (
    <Shell>
      <header className="flex items-center justify-between px-4 pt-6">
        <h1 className="text-2xl font-bold">My Activity</h1>
        <Dialog open={calendarOpen} onOpenChange={setCalendarOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open booking calendar">
              <CalendarDays />
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[88vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto p-4">
            <DialogHeader className="pr-10 text-left">
              <DialogTitle>Booking calendar</DialogTitle>
              <DialogDescription>All your borrowing and lending bookings.</DialogDescription>
            </DialogHeader>
            <ActivityCalendar bookings={relevant} onSelect={() => setCalendarOpen(false)} />
          </DialogContent>
        </Dialog>
      </header>

      <div
        className="sticky top-0 z-10 grid grid-cols-4 gap-1 bg-background px-2 py-3"
        role="tablist"
        aria-label="Activity sections"
      >
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={tab === name}
            onClick={() => setTab(name)}
            className={cn(
              "min-w-0 rounded-xl border border-transparent px-1 text-xs font-semibold",
              tab === name && "border-primary bg-primary text-primary-foreground",
            )}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="space-y-3 px-4" role="tabpanel">
        {tab === "Borrowing" &&
          (borrowing.length ? (
            borrowing.map((booking) => <BookingRow key={booking.id} b={booking} />)
          ) : (
            <Empty title="Nothing borrowed yet" text="Find something nearby.">
              <Button asChild>
                <Link to="/">Explore</Link>
              </Button>
            </Empty>
          ))}

        {tab === "Lending" && (
          <>
            {lendingRequests.length > 0 && <p className="pt-1 text-sm font-semibold">Requests</p>}
            {lendingRequests.map((booking) => {
              const item = s.items.find((candidate) => candidate.id === booking.itemId);
              return item ? (
                <LendingRequest key={booking.id} booking={booking} item={item} />
              ) : null;
            })}
            {upcoming.length > 0 && <p className="pt-3 text-sm font-semibold">Upcoming</p>}
            {upcoming.map((booking) => {
              const item = s.items.find((candidate) => candidate.id === booking.itemId);
              return item ? (
                <UpcomingBooking key={booking.id} booking={booking} item={item} />
              ) : null;
            })}
            {!lending.length && (
              <Empty
                title="No lending activity"
                text="Requests and upcoming handovers will appear here."
              />
            )}
            {owned.size > 0 && (
              <div className="flex items-center justify-between pt-3">
                <p className="text-sm font-semibold">My listings</p>
                <Link to="/list-item" className="px-2 text-sm font-semibold text-primary">
                  List an item
                </Link>
              </div>
            )}
            {s.items
              .filter((item) => item.ownerId === "me")
              .map((item) => (
                <Link
                  key={item.id}
                  to="/item/$id"
                  params={{ id: item.id }}
                  className="flex items-center gap-3 rounded-2xl border glass p-3"
                >
                  <Img src={item.image} alt="" className="size-14 rounded-xl" />
                  <div className="flex-1">
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.paused ? "Paused" : "Live"} · {item.blocked.length} blocked days
                    </p>
                  </div>
                  <span className="px-2 text-xs font-semibold text-primary">Manage</span>
                </Link>
              ))}
          </>
        )}

        {tab === "Requests" && (
          <>
            <div>
              <p className="font-semibold">Looking for</p>
              <p className="text-xs text-muted-foreground">
                Your requests and offers from neighbours.
              </p>
            </div>
            {myRequests.map((request) => (
              <Link
                key={request.id}
                to="/requests/$id"
                params={{ id: request.id }}
                className="block rounded-2xl border glass p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold">{request.title}</p>
                  <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium">
                    {request.offers.length
                      ? formatOfferCount(request.offers.length)
                      : request.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {fmtCompactRange(request.start, request.end)} · {request.category} · within{" "}
                  {request.maxKm} km
                </p>
              </Link>
            ))}
            {!myRequests.length && (
              <Empty
                title="No requests yet"
                text="Post what you need and neighbours can offer their items."
              />
            )}
            <Button asChild className="w-full">
              <Link to="/post-request">Post what you need</Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link to="/requests">Browse community board</Link>
            </Button>
          </>
        )}

        {tab === "Past" &&
          (past.length ? (
            past.map((booking) => <BookingRow key={booking.id} b={booking} />)
          ) : (
            <Empty title="No past exchanges" text="Completed and cancelled bookings show here." />
          ))}
      </div>
    </Shell>
  );
}

function LendingRequest({ booking, item }: { booking: Booking; item: Item }) {
  const borrower = userOf(booking.borrowerId);
  const earnings = priceBreakdown(item.price, item.deposit, booking.start, booking.end).subtotal;
  const decide = (accept: boolean) => {
    const result = actions.decide(booking.id, accept);
    if (result.error) toast.error(result.error);
    else toast.success(accept ? "Request accepted — moved to Upcoming" : "Request declined");
  };

  return (
    <article className="space-y-3 rounded-2xl border glass p-4">
      <div className="flex items-center gap-3">
        <img
          src={borrower.avatar}
          alt={borrower.name}
          className="size-12 rounded-full object-cover"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">{borrower.name}</p>
            {borrower.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">
                <BadgeCheck className="size-3.5" /> ID verified
              </span>
            )}
          </div>
          <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Star className="size-3.5 fill-star text-star" /> {borrower.rating.toFixed(1)} rating
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3 rounded-xl bg-secondary p-3">
        <Img src={item.image} alt={item.title} className="size-12 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{item.title}</p>
          <p className="text-xs text-muted-foreground">
            {fmtCompactRange(booking.start, booking.end)}
          </p>
        </div>
        <p className="shrink-0 text-sm font-bold text-success">You earn {inr(earnings)}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => decide(true)}>Accept</Button>
        <Button variant="outline" onClick={() => decide(false)}>
          Decline
        </Button>
      </div>
      <Link
        to="/chat/$id"
        params={{ id: booking.id }}
        className="w-full justify-center text-sm font-semibold text-primary"
      >
        Suggest other dates
      </Link>
    </article>
  );
}

function UpcomingBooking({ booking, item }: { booking: Booking; item: Item }) {
  const borrower = userOf(booking.borrowerId);
  return (
    <article className="space-y-3 rounded-2xl border glass p-4">
      <div className="flex gap-3">
        <Img src={item.image} alt={item.title} className="size-16 rounded-xl" />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate font-semibold">{item.title}</p>
          <p className="text-xs text-muted-foreground">
            To {borrower.name} · {fmtCompactRange(booking.start, booking.end)}
          </p>
          <StatusBadge status={booking.status} />
        </div>
      </div>
      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 rounded-xl bg-secondary p-3 text-sm">
        <span className="text-muted-foreground">Pickup code</span>
        <span className="font-bold tracking-[0.2em] text-primary">{booking.code}</span>
        <span className="inline-flex items-center gap-1 text-muted-foreground">
          <MapPin className="size-3.5" /> Handover
        </span>
        <span>{booking.meetPoint ?? `${item.area} — agree in messages`}</span>
      </div>
      <Button asChild variant="outline" className="w-full">
        <Link to="/booking/$id" params={{ id: booking.id }}>
          View handover details
        </Link>
      </Button>
    </article>
  );
}
