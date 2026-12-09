import { useState } from "react";
import { BadgeCheck, CheckCircle2, Navigation, ShieldAlert, Star } from "lucide-react";
import { toast } from "sonner";
import { ConditionPhotos } from "@/components/ConditionPhotos";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Img, UserAvatar, inputCls } from "@/components/loopin";
import {
  bothReturned,
  depositOnHold,
  emptyJourney,
  PROBLEM_OPTIONS,
  RATING_TAGS,
  type JourneyPanel,
  type JourneyRole,
} from "@/lib/booking-journey";
import { actions, userOf, type Booking, type Item } from "@/lib/store";
import { fmtDate, inr, todayISO } from "@/lib/logic";
import { cn } from "@/lib/utils";

type Props = {
  booking: Booking;
  item: Item;
  panel: JourneyPanel | null;
  role: JourneyRole;
  onPanel: (panel: JourneyPanel | null) => void;
};
export function DemoBookingJourney({ booking, item, panel, role, onPanel }: Props) {
  const journey = booking.journey ?? emptyJourney();
  const current =
    panel ??
    (booking.status === "confirmed"
      ? "pickup"
      : booking.status === "in_use" || booking.status === "returned"
        ? "return"
        : "refund");
  const hold = depositOnHold(journey);
  return (
    <section className="space-y-5" aria-label="Demo booking journey">
      {hold && (
        <div
          role="status"
          className="space-y-2 rounded-2xl border border-warning/40 bg-warning-soft p-4"
        >
          <ShieldAlert className="size-6 text-warning" />
          <p className="font-semibold text-warning">Deposit is on hold until this is resolved.</p>
          <p className="text-sm text-muted-foreground">
            {journey.problem?.reason} · {journey.problem?.description}
          </p>
        </div>
      )}
      {current === "pickup" && (
        <Pickup booking={booking} item={item} onDone={() => onPanel(null)} />
      )}
      {current === "return" && (
        <ReturnFlow
          key={role}
          booking={booking}
          item={item}
          role={role}
          onRefund={() => {
            const result = actions.journeyEvent(booking.id, { type: "refund", date: todayISO() });
            if (result.error) toast.error(result.error);
            else onPanel("refund");
          }}
        />
      )}
      {current === "refund" && (
        <div className="space-y-4 py-6 text-center">
          <CheckCircle2 className="mx-auto size-16 text-success" />
          <h2 className="text-2xl font-bold">
            {journey.refundedAt && !hold
              ? `${inr(item.deposit)} deposit refunded`
              : "Deposit refund pending"}
          </h2>
          {journey.refundedAt && !hold && (
            <p className="text-sm text-muted-foreground">
              {fmtDate(journey.refundedAt)} {journey.refundedAt.slice(0, 4)} · Demo refund
            </p>
          )}
          <Button
            className="w-full"
            disabled={!bothReturned(journey)}
            onClick={() => onPanel("rating")}
          >
            Rate each other
          </Button>
        </div>
      )}
      {current === "rating" && (
        <RateExchange key={role} booking={booking} item={item} role={role} />
      )}
      {current === "problem" && <ProblemForm booking={booking} onBack={() => onPanel(null)} />}
    </section>
  );
}

function Pickup({ booking, item, onDone }: { booking: Booking; item: Item; onDone: () => void }) {
  const [photos, setPhotos] = useState(booking.journey?.pickupPhotos ?? []);
  const checks = [
    "Inspect overall condition",
    "Test basic functionality",
    ...item.accessories.map((a) => `Includes: ${a}`),
  ];
  const [done, setDone] = useState<string[]>([]);
  const meet = booking.meetPoint ?? item.pickup;
  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-primary/30 bg-secondary p-6 text-center">
        <p className="text-sm text-muted-foreground">Show this code to the owner:</p>
        <p
          className="mt-2 text-5xl font-extrabold text-primary"
          aria-label={`Pickup code ${booking.code}`}
        >
          {booking.code}
        </p>
      </div>
      <div className="space-y-2">
        <h2 className="font-semibold">Handover place</h2>
        <p className="text-sm text-muted-foreground">{meet}</p>
        <Button asChild variant="outline" className="w-full">
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${meet}, New Delhi`)}`}
            target="_blank"
            rel="noreferrer"
          >
            <Navigation />
            Directions
          </a>
        </Button>
      </div>
      <h2 className="font-semibold">Inspect before pickup</h2>
      <div className="space-y-1">
        {checks.map((check, index) => (
          <label
            key={check}
            htmlFor={`pickup-${booking.id}-${index}`}
            className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"
          >
            <Checkbox
              id={`pickup-${booking.id}-${index}`}
              checked={done.includes(check)}
              onCheckedChange={(checked) =>
                setDone((values) =>
                  checked ? [...values, check] : values.filter((v) => v !== check),
                )
              }
            />
            {check}
          </label>
        ))}
      </div>
      <ConditionPhotos label="Pickup condition photos" photos={photos} onChange={setPhotos} />
      <Button
        size="lg"
        className="w-full"
        disabled={done.length !== checks.length}
        onClick={() => {
          const result = actions.journeyEvent(booking.id, { type: "pickup", photos });
          if (result.error) toast.error(result.error);
          else {
            toast.success("Pickup confirmed");
            onDone();
          }
        }}
      >
        Confirm pickup
      </Button>
    </div>
  );
}

function ReturnFlow({
  booking,
  item,
  role,
  onRefund,
}: {
  booking: Booking;
  item: Item;
  role: JourneyRole;
  onRefund: () => void;
}) {
  const journey = booking.journey ?? emptyJourney();
  const [open, setOpen] = useState(
    journey.returns.borrower.confirmed || journey.returns.owner.confirmed,
  );
  const [photos, setPhotos] = useState(journey.returns[role].photos);
  const [condition, setCondition] = useState(false);
  const names = { borrower: userOf(booking.borrowerId), owner: userOf(item.ownerId) };
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Return item</h2>
      {(["borrower", "owner"] as const).map((side) => (
        <div key={side} className="space-y-3 border-b pb-3">
          <div className="flex items-center gap-3">
            <UserAvatar src={names[side].avatar} name={names[side].name} className="size-11" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">
                {names[side].name} · {side === "borrower" ? "Borrower" : "Owner"}
              </p>
              <p
                className={cn(
                  "text-xs",
                  journey.returns[side].confirmed ? "text-success" : "text-muted-foreground",
                )}
              >
                {journey.returns[side].confirmed
                  ? "Condition confirmed"
                  : "Waiting for condition confirmation"}
              </p>
            </div>
            {journey.returns[side].confirmed && <BadgeCheck className="size-5 text-success" />}
          </div>
          {journey.returns[side].photos.length > 0 && (
            <ConditionPhotos
              label={`${side === "borrower" ? "Borrower" : "Owner"} return photos`}
              photos={journey.returns[side].photos}
              onChange={() => {}}
              disabled
            />
          )}
        </div>
      ))}
      {!open && !bothReturned(journey) && (
        <Button size="lg" className="w-full" onClick={() => setOpen(true)}>
          Return item
        </Button>
      )}
      {open && !journey.returns[role].confirmed && (
        <div className="space-y-3">
          <p className="text-sm font-semibold">
            {role === "owner" ? "Owner" : "Borrower"} condition check
          </p>
          {journey.pickupPhotos.length > 0 && (
            <ConditionPhotos
              label="Original pickup photos"
              photos={journey.pickupPhotos}
              onChange={() => {}}
              disabled
            />
          )}
          <ConditionPhotos
            label={`${role === "owner" ? "Owner" : "Borrower"} condition photos`}
            photos={photos}
            onChange={setPhotos}
          />
          {!photos.length && (
            <p className="text-xs text-muted-foreground">Add at least 1 condition photo</p>
          )}
          <label
            htmlFor={`return-condition-${role}`}
            className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"
          >
            <Checkbox
              id={`return-condition-${role}`}
              checked={condition}
              onCheckedChange={(v) => setCondition(v === true)}
            />
            Item condition matches the pickup inspection
          </label>
          <Button
            className="w-full"
            disabled={!condition || !photos.length}
            onClick={() => {
              const result = actions.journeyEvent(booking.id, { type: "return", role, photos });
              if (result.error) toast.error(result.error);
              else toast.success("Return condition confirmed");
            }}
          >
            Confirm return condition
          </Button>
        </div>
      )}
      {bothReturned(journey) && (
        <>
          <p className="flex items-center gap-2 text-sm font-semibold text-success">
            <CheckCircle2 className="size-5" />
            Both sides confirmed the return
          </p>
          <Button className="w-full" disabled={depositOnHold(journey)} onClick={onRefund}>
            View deposit refund
          </Button>
        </>
      )}
    </div>
  );
}

function RateExchange({
  booking,
  item,
  role,
}: {
  booking: Booking;
  item: Item;
  role: JourneyRole;
}) {
  const journey = booking.journey ?? emptyJourney();
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const other = userOf(role === "borrower" ? item.ownerId : booking.borrowerId);
  const submitted = journey.ratings[role];
  if (submitted)
    return (
      <div className="space-y-3 py-6 text-center">
        <CheckCircle2 className="mx-auto size-14 text-success" />
        <h2 className="text-xl font-bold">Thanks! Your rating helps the community.</h2>
        <p className="text-sm text-muted-foreground">
          You rated {other.name} {submitted.stars}/5
        </p>
        {submitted.tags.length > 0 && (
          <p className="text-sm text-muted-foreground">{submitted.tags.join(" · ")}</p>
        )}
      </div>
    );
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Rate {other.name}</h2>
      <div className="flex justify-center gap-2" aria-label="Rating stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <Button
            key={n}
            variant="ghost"
            size="icon"
            aria-label={`${n} stars`}
            aria-pressed={stars === n}
            onClick={() => setStars(n)}
          >
            <Star
              className={cn("size-8", n <= stars ? "fill-star text-star" : "text-muted-foreground")}
            />
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {RATING_TAGS.map((tag) => (
          <Button
            key={tag}
            variant={tags.includes(tag) ? "secondary" : "outline"}
            aria-pressed={tags.includes(tag)}
            onClick={() =>
              setTags((values) =>
                values.includes(tag) ? values.filter((v) => v !== tag) : [...values, tag],
              )
            }
          >
            {tag}
          </Button>
        ))}
      </div>
      <label className="block space-y-2 text-sm">
        <span>Comment (optional)</span>
        <textarea
          className={cn(inputCls, "min-h-24")}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={500}
          placeholder="Share your experience"
        />
      </label>
      <Button
        className="w-full"
        disabled={stars === 0}
        onClick={() => {
          const result = actions.journeyEvent(booking.id, {
            type: "rate",
            role,
            rating: { stars, tags, comment: comment.trim() },
          });
          if (result.error) toast.error(result.error);
        }}
      >
        Submit rating
      </Button>
    </div>
  );
}

function ProblemForm({ booking, onBack }: { booking: Booking; onBack: () => void }) {
  const [reason, setReason] = useState<(typeof PROBLEM_OPTIONS)[number] | null>(null);
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [details, setDetails] = useState(false);
  const journey = booking.journey ?? emptyJourney();
  if (depositOnHold(journey))
    return (
      <div className="space-y-3">
        <h2 className="text-xl font-bold">Problem reported</h2>
        <p className="text-sm text-muted-foreground">
          Your report and condition photos have been saved.
        </p>
        {journey.problem && journey.problem.photos.length > 0 && (
          <ConditionPhotos
            label="Problem photos"
            photos={journey.problem.photos}
            onChange={() => {}}
            disabled
          />
        )}
        <Button variant="outline" className="w-full" onClick={onBack}>
          Back to booking
        </Button>
      </div>
    );
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Report a problem</h2>
      {!details ? (
        <>
          <div className="space-y-2">
            {PROBLEM_OPTIONS.map((option) => (
              <Button
                key={option}
                variant={reason === option ? "secondary" : "outline"}
                className="w-full justify-start"
                aria-pressed={reason === option}
                onClick={() => setReason(option)}
              >
                {option}
              </Button>
            ))}
          </div>
          <Button className="w-full" disabled={!reason} onClick={() => setDetails(true)}>
            Continue
          </Button>
        </>
      ) : (
        <>
          <p className="text-sm font-semibold">{reason}</p>
          <label className="block space-y-2 text-sm">
            <span>What happened?</span>
            <textarea
              className={cn(inputCls, "min-h-24")}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              placeholder="Describe the problem"
            />
          </label>
          <ConditionPhotos label="Problem photos" photos={photos} onChange={setPhotos} />
          <Button
            className="w-full"
            disabled={!description.trim()}
            onClick={() => {
              if (!reason) return;
              const result = actions.journeyEvent(booking.id, {
                type: "report",
                reason,
                description,
                photos,
              });
              if (result.error) toast.error(result.error);
              else toast.success("Problem reported");
            }}
          >
            Submit report
          </Button>
          <Button variant="ghost" className="w-full" onClick={() => setDetails(false)}>
            Change problem type
          </Button>
        </>
      )}
    </div>
  );
}
