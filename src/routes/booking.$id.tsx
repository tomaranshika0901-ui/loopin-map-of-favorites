import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  Navigation,
  Star,
  Flag,
  PartyPopper,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BookingPrice } from "@/components/BookingPrice";
import { DemoBookingJourney } from "@/components/DemoBookingJourney";
import {
  depositOnHold,
  emptyJourney,
  type JourneyPanel,
  type JourneyRole,
} from "@/lib/booking-journey";
import { Img, Shell, StatusBadge, TopBar, UserAvatar, inputCls } from "@/components/loopin";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { addDays, daysBetween, fmtDate, fmtDateRange, inr, todayISO } from "@/lib/logic";
import { actions, userOf, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/booking/$id")({
  head: () => ({
    meta: [
      { title: "Booking — Loopin" },
      { name: "description", content: "Track your borrow request from approval to return." },
      { property: "og:title", content: "Booking — Loopin" },
      { property: "og:description", content: "Track your borrow request from approval to return." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BookingPage,
});

const STEPS = ["pending", "confirmed", "in_use", "returned", "completed"] as const;
const STEP_LABELS = ["Requested", "Approved", "Picked up", "Returned", "Deposit back"];

function BookingPage() {
  const { id } = Route.useParams();
  const s = useStore();
  const [demoPanel, setDemoPanel] = useState<JourneyPanel | null>(null);
  const [demoRole, setDemoRole] = useState<JourneyRole>("borrower");
  const b = s.bookings.find((x) => x.id === id);
  const item = b && s.items.find((i) => i.id === b.itemId);
  if (!b || !item)
    return (
      <Shell>
        <TopBar title="Booking not found" />
      </Shell>
    );
  const asOwner = item.ownerId === "me";
  const demo = b.id === "b1" && item.id === "canon";
  const other = userOf(asOwner ? b.borrowerId : item.ownerId);
  const stepIdx = STEPS.indexOf(b.status as (typeof STEPS)[number]);
  const run = (r: { error?: string } | void, ok: string) =>
    r && r.error ? toast.error(r.error) : toast.success(ok);

  return (
    <Shell nav={false}>
      <TopBar
        title={asOwner ? "Incoming request" : "My booking"}
        right={
          (b.status === "pending" && !asOwner) || demo ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Prototype controls">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-2xl p-2">
                <DropdownMenuLabel>Prototype controls</DropdownMenuLabel>
                {demo && (
                  <>
                    {(
                      [
                        ["pickup", "Pickup"],
                        ["return", "Return"],
                        ["refund", "Deposit back"],
                        ["rating", "Rate each other"],
                        ["problem", "Report a problem"],
                      ] as const
                    ).map(([panel, label]) => (
                      <DropdownMenuItem
                        key={panel}
                        className="min-h-11 rounded-xl"
                        onSelect={() => {
                          const result = actions.jumpDemo(b.id, panel);
                          if (result.error) toast.error(result.error);
                          else {
                            setDemoPanel(panel);
                            setDemoRole("borrower");
                          }
                        }}
                      >
                        {label}
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuItem asChild className="min-h-11 rounded-xl">
                      <Link to="/chat/$id" params={{ id: b.id }}>
                        Message conversation
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="min-h-11 rounded-xl"
                      onSelect={() => setDemoRole(demoRole === "borrower" ? "owner" : "borrower")}
                    >
                      {demoRole === "borrower" ? "Act as owner (Rohan)" : "Act as borrower"}
                    </DropdownMenuItem>
                    {depositOnHold(b.journey ?? emptyJourney()) && (
                      <DropdownMenuItem
                        className="min-h-11 rounded-xl"
                        onSelect={() => {
                          actions.journeyEvent(b.id, { type: "resolve" });
                          setDemoPanel(null);
                          toast.success("Problem resolved (demo)");
                        }}
                      >
                        Resolve problem (demo)
                      </DropdownMenuItem>
                    )}
                  </>
                )}
                {b.status === "pending" && (
                  <>
                    <DropdownMenuItem
                      className="min-h-11 rounded-xl"
                      onSelect={() =>
                        run(actions.decide(b.id, true), `${other.name} accepted (demo)`)
                      }
                    >
                      Owner accepts
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="min-h-11 rounded-xl"
                      onSelect={() =>
                        run(actions.decide(b.id, false), `${other.name} declined (demo)`)
                      }
                    >
                      Owner declines
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : undefined
        }
      />
      <div className="space-y-4 px-4 pb-6">
        {b.status === "confirmed" && !asOwner && (
          <div className="rounded-3xl bg-secondary p-5 text-center">
            <CheckCircle2 className="mx-auto size-12 text-primary" />
            <p className="mt-2 text-xl font-bold">Booking confirmed!</p>
            <p className="text-sm text-muted-foreground">{other.name} accepted your request.</p>
          </div>
        )}
        <Link
          to="/item/$id"
          params={{ id: item.id }}
          className="flex gap-3 rounded-2xl border glass p-3"
        >
          <Img src={item.image} alt="" className="size-20 rounded-xl" />
          <div className="space-y-1">
            <p className="font-bold">{item.title}</p>
            <p className="text-sm">{item.price ? `${inr(item.price)} / day` : "Free borrow"}</p>
            <StatusBadge status={b.status} />
          </div>
        </Link>

        {stepIdx >= 0 && (
          <ol className="flex px-1" aria-label="Booking progress">
            {STEPS.map((st, i) => (
              <li
                key={st}
                aria-current={i === stepIdx ? "step" : undefined}
                className="relative flex min-w-0 flex-1 flex-col items-center gap-2 text-center"
              >
                {i > 0 && (
                  <span
                    className={cn(
                      "absolute right-1/2 top-3.5 h-0.5 w-full",
                      i <= stepIdx ? "bg-primary" : "bg-border",
                    )}
                  />
                )}
                <span
                  className={cn(
                    "relative z-10 grid size-7 place-items-center rounded-full border text-xs font-bold",
                    i < stepIdx && "border-primary bg-primary text-primary-foreground",
                    i === stepIdx &&
                      "border-primary bg-primary text-primary-foreground ring-4 ring-primary/15",
                    i > stepIdx && "border-border bg-card text-muted-foreground",
                  )}
                >
                  {i < stepIdx ? <Check className="size-4" aria-label="Completed" /> : i + 1}
                </span>
                <span
                  className={cn(
                    "text-[10px] font-semibold leading-tight",
                    i === stepIdx ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  {STEP_LABELS[i]}
                </span>
              </li>
            ))}
          </ol>
        )}

        <div className="divide-y rounded-2xl border glass text-sm">
          <Line icon={CalendarDays} l="Dates" r={fmtDateRange(b.start, b.end)} />
          <Line icon={Clock} l="Pickup / return" r={`${b.pickupTime} / ${b.returnTime}`} />
          <Line
            icon={MapPin}
            l="Handover"
            r={
              ["confirmed", "in_use"].includes(b.status)
                ? (b.meetPoint ?? "Agree in messages")
                : `${item.area} (exact spot shared after approval)`
            }
          />
        </div>

        <BookingPrice pricePerDay={item.price} deposit={item.deposit} start={b.start} end={b.end} />

        <div className="flex items-center gap-3 rounded-2xl border glass p-3">
          <UserAvatar src={other.avatar} name={other.name} className="size-11" />
          <div className="flex-1">
            <p className="font-semibold">{other.name}</p>
            <p className="text-xs text-muted-foreground">
              {asOwner ? "Borrower" : "Owner"} · ★ {other.rating}
              {!other.verified && " · Not verified"}
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/chat/$id" params={{ id: b.id }}>
              <MessageSquare /> Message
            </Link>
          </Button>
        </div>

        {/* PENDING */}
        {b.status === "pending" && asOwner && (
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="lg"
              onClick={() => run(actions.decide(b.id, false), "Request declined")}
            >
              Decline
            </Button>
            <Button
              size="lg"
              onClick={() => run(actions.decide(b.id, true), "Accepted — dates reserved")}
            >
              Accept
            </Button>
          </div>
        )}
        {b.status === "pending" && !asOwner && (
          <div className="space-y-3 rounded-2xl bg-warning-soft p-4 text-sm">
            <p className="font-semibold text-warning">Waiting for {other.name} to respond</p>
            <p className="text-muted-foreground">You won't be charged until the owner accepts.</p>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="outline">
                  Cancel request
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="w-[calc(100%-2rem)] max-w-sm">
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel this request?</AlertDialogTitle>
                  <AlertDialogDescription>{other.name} will be notified.</AlertDialogDescription>
                </AlertDialogHeader>
                <div className="grid grid-cols-2 gap-2">
                  <AlertDialogCancel className="mt-0">Keep request</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      actions.cancel(b.id);
                      toast("Request cancelled");
                    }}
                  >
                    Cancel request
                  </AlertDialogAction>
                </div>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}

        {/* CONFIRMED -> collection */}
        {b.status === "confirmed" && !demo && (
          <Collect
            bid={b.id}
            code={b.code}
            ownerName={asOwner ? "you" : other.name}
            accessories={item.accessories}
            meet={b.meetPoint}
            asOwner={asOwner}
          />
        )}

        {/* IN USE */}
        {b.status === "in_use" && <Active b={b} asOwner={asOwner} hideReturn={demo} />}

        {demo && ["confirmed", "in_use", "returned", "completed"].includes(b.status) && (
          <DemoBookingJourney
            key={`${b.id}-${demoPanel ?? "auto"}`}
            booking={b}
            item={item}
            panel={demoPanel}
            role={demoRole}
            onPanel={setDemoPanel}
          />
        )}

        {/* RETURNED -> review */}
        {b.status === "returned" && !demo && <Review bid={b.id} name={other.name} />}
        {b.status === "completed" && !demo && (
          <div className="rounded-2xl bg-secondary p-4 text-center text-sm">
            <PartyPopper className="mx-auto size-8 text-primary" />
            <p className="mt-1 font-semibold">Exchange completed</p>
            {b.review && (
              <p className="mt-1 text-muted-foreground">
                You rated {"★".repeat(b.review.rating)} — “{b.review.text}”
              </p>
            )}
          </div>
        )}
        {["declined", "cancelled"].includes(b.status) && (
          <div className="space-y-2 rounded-2xl bg-danger-soft p-4 text-sm">
            <p className="font-semibold text-destructive">This booking was {b.status}.</p>
            <Button asChild size="sm">
              <Link to="/book/$id" params={{ id: item.id }}>
                Pick new dates
              </Link>
            </Button>
          </div>
        )}
        {b.status === "confirmed" && !asOwner && daysBetween(todayISO(), b.start) >= 1 && (
          <button
            className="w-full text-center text-sm font-medium text-destructive"
            onClick={() => {
              actions.cancel(b.id);
              toast("Booking cancelled. Full refund issued.");
            }}
          >
            Cancel booking (free until 24 h before pickup)
          </button>
        )}
        <Button
          variant="ghost"
          className="w-full text-muted-foreground"
          onClick={() =>
            demo
              ? setDemoPanel("problem")
              : toast("Report submitted. Our safety team will reach out within 24 h.")
          }
        >
          <Flag className="size-3.5" />
          Report a problem
        </Button>
      </div>
    </Shell>
  );
}

function Line({ icon: Icon, l, r }: { icon: typeof MapPin; l: string; r: string }) {
  return (
    <div className="flex gap-3 p-3">
      <Icon className="size-4 shrink-0 text-primary" />
      <span className="w-28 shrink-0 text-muted-foreground">{l}</span>
      <span className="font-medium">{r}</span>
    </div>
  );
}

function Collect({
  bid,
  code,
  ownerName,
  accessories,
  meet,
  asOwner,
}: {
  bid: string;
  code: string;
  ownerName: string;
  accessories: string[];
  meet?: string | undefined;
  asOwner: boolean;
}) {
  const checks = [
    "Inspect overall condition",
    "Test basic functionality",
    ...accessories.map((a) => `Includes: ${a}`),
  ];
  const [done, setDone] = useState<string[]>([]);
  const [entered, setEntered] = useState("");
  const all = done.length === checks.length;
  return (
    <div className="space-y-3 rounded-2xl border glass p-4">
      <p className="font-bold">Pickup & collection</p>
      <a
        href={`https://www.google.com/maps/search/${encodeURIComponent((meet ?? "") + " New Delhi")}`}
        target="_blank"
        rel="noreferrer"
        className="flex items-center gap-2 rounded-xl bg-secondary p-3 text-sm font-medium"
      >
        <Navigation className="size-4 text-primary" />
        {meet} · Directions ↗
      </a>
      {asOwner ? (
        <>
          <p className="text-sm text-muted-foreground">
            Ask the borrower for their 4-digit code to confirm handover.
          </p>
          <input
            value={entered}
            onChange={(e) => setEntered(e.target.value.replace(/\D/g, "").slice(0, 4))}
            placeholder="Enter code"
            className={cn(inputCls, "text-center text-xl tracking-[0.5em]")}
          />
          <Button
            size="lg"
            className="w-full"
            disabled={entered.length !== 4}
            onClick={() => {
              if (entered !== code) {
                toast.error("Code doesn't match");
                return;
              }
              actions.collect(bid);
              toast.success("Handover confirmed");
            }}
          >
            Confirm handover
          </Button>
        </>
      ) : (
        <>
          <div className="rounded-xl bg-muted p-4 text-center">
            <p className="text-xs text-muted-foreground">Show this code to {ownerName}</p>
            <p className="mt-1 text-4xl font-extrabold tracking-[0.4em] text-primary">{code}</p>
          </div>
          <p className="text-sm font-semibold">Check the item before collecting</p>
          {checks.map((c) => (
            <label key={c} className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={done.includes(c)}
                onChange={() =>
                  setDone((d) => (d.includes(c) ? d.filter((x) => x !== c) : [...d, c]))
                }
              />
              {c}
            </label>
          ))}
          <Button
            size="lg"
            className="w-full"
            disabled={!all}
            onClick={() => {
              actions.collect(bid);
              toast.success("Marked as collected");
            }}
          >
            <CheckCircle2 />{" "}
            {all ? "Confirm Collection" : `Complete checklist (${done.length}/${checks.length})`}
          </Button>
        </>
      )}
    </div>
  );
}

function Active({
  b,
  asOwner,
  hideReturn = false,
}: {
  b: { id: string; end: string; returnTime: string; extension?: { end: string; status: string } };
  asOwner: boolean;
  hideReturn?: boolean;
}) {
  const left = daysBetween(todayISO(), b.end);
  const [extDays, setExtDays] = useState(1);
  const items = ["Clean the item", "Pack all accessories", "Take return photos"];
  const [done, setDone] = useState<string[]>([]);
  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-secondary p-4">
        <p className="text-xs text-secondary-foreground">Time remaining</p>
        <p className="text-2xl font-bold">
          {left > 0
            ? `${left} day${left > 1 ? "s" : ""}`
            : left === 0
              ? "Return due today"
              : `${-left} day(s) late`}
        </p>
        <p className="text-xs text-muted-foreground">
          Return by {fmtDate(b.end)}, {b.returnTime}
        </p>
      </div>
      {b.extension?.status === "pending" ? (
        <div className="rounded-2xl bg-warning-soft p-4 text-sm">
          <p className="font-semibold text-warning">
            Extension to {fmtDate(b.extension.end)} pending
          </p>
          <div className="mt-2 flex gap-2">
            <Button
              size="sm"
              onClick={() => {
                const r = actions.decideExtension(b.id, true);
                if (r.error) toast.error(r.error);
                else toast.success("Extension approved");
              }}
            >
              {asOwner ? "Approve" : "Demo: owner approves"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => actions.decideExtension(b.id, false)}
            >
              Decline
            </Button>
          </div>
        </div>
      ) : (
        !asOwner && (
          <div className="flex items-center gap-2 rounded-2xl border glass p-3 text-sm">
            <span className="flex-1">Need it longer?</span>
            <select
              value={extDays}
              onChange={(e) => setExtDays(+e.target.value)}
              className="rounded-lg border px-2 py-1"
            >
              {[1, 2, 3, 5, 7].map((n) => (
                <option key={n} value={n}>
                  +{n} day
                </option>
              ))}
            </select>
            <Button
              size="sm"
              onClick={() => {
                const r = actions.requestExtension(b.id, addDays(b.end, extDays));
                if (r.error) toast.error(r.error);
                else toast.success("Extension requested");
              }}
            >
              Request
            </Button>
          </div>
        )
      )}
      {b.extension && b.extension.status !== "pending" && (
        <p className="text-xs text-muted-foreground">
          Last extension request: {b.extension.status}.
        </p>
      )}
      {!hideReturn && (
        <div className="space-y-2 rounded-2xl border glass p-4">
          <p className="font-semibold">Return checklist</p>
          {items.map((c) => (
            <label key={c} className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={done.includes(c)}
                onChange={() =>
                  setDone((d) => (d.includes(c) ? d.filter((x) => x !== c) : [...d, c]))
                }
              />
              {c}
            </label>
          ))}
          <Button
            size="lg"
            className="w-full"
            disabled={done.length < items.length}
            onClick={() => {
              actions.markReturned(b.id);
              toast.success("Return confirmed");
            }}
          >
            Mark as Returned
          </Button>
        </div>
      )}
    </div>
  );
}

function Review({ bid, name }: { bid: string; name: string }) {
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  return (
    <div className="space-y-3 rounded-2xl border glass p-4">
      <p className="font-bold">How was it with {name}?</p>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onClick={() => setRating(n)} aria-label={`${n} stars`}>
            <Star className={cn("size-8", n <= rating ? "fill-star text-star" : "text-border")} />
          </button>
        ))}
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Share a few words (optional)"
        className={cn(inputCls, "min-h-20")}
      />
      <Button
        size="lg"
        className="w-full"
        onClick={() => {
          actions.review(bid, rating, text || "Great exchange!");
          toast.success("Thanks for your review!");
        }}
      >
        Submit review
      </Button>
    </div>
  );
}
