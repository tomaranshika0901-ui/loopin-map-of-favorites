import {
  BadgeCheck,
  CalendarDays,
  ChevronDown,
  Clock3,
  MapPin,
  Package,
  ShieldCheck,
  MessageSquare,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ItemPhotoGallery } from "@/components/ItemPhotoGallery";
import { ItemCard, PriceTag, Rating, UserAvatar } from "@/components/loopin";
import { inr } from "@/lib/logic";
import { userOf, useStore, type Item } from "@/lib/store";

export function ListingPreview({ item, preview = false }: { item: Item; preview?: boolean }) {
  const owner = userOf(item.ownerId);
  const state = useStore();
  const alternatives = state.items.filter(
    (candidate) =>
      candidate.category === item.category && candidate.id !== item.id && !candidate.paused,
  );
  const photos = [item.image, ...(item.images ?? [])];

  return (
    <div aria-label="Borrower listing preview">
      <ItemPhotoGallery title={item.title} photos={photos} />
      <div className="space-y-5 p-4">
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="w-full text-2xl font-bold">{item.title}</h2>
            <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
              {item.category}
            </span>
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
              {item.condition}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <PriceTag price={item.price} className="text-base" />
            <Rating value={item.rating} count={item.reviews} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <InfoTile label="Refundable deposit" value={inr(item.deposit)} />
            <InfoTile label="Rental duration" value={`${item.minDays}–${item.maxDays} days`} />
          </div>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-4 text-primary" /> {item.distance} km away · {item.area}
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">{item.description}</p>
        </section>

        <section className="glass space-y-3 rounded-2xl border p-4" aria-label="Owner">
          <div className="flex items-center gap-3">
            <UserAvatar
              src={owner.avatar}
              name={owner.name}
              className="size-14"
              textClassName="text-base"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">{owner.name}</p>
                {owner.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-xs font-medium text-success">
                    <BadgeCheck className="size-3.5" /> ID verified
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <Rating value={owner.rating} count={owner.reviews} />
                <span>· Lent 12 times</span>
              </div>
            </div>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock3 className="size-4 text-primary" /> Usually replies within 1 hr
          </p>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => toast("Messaging opens once you send a request.")}
          >
            <MessageSquare /> Message
          </Button>
        </section>

        {item.accessories.length > 0 && (
          <PreviewBlock icon={Package} title="What's included">
            {item.accessories.map((accessory) => (
              <li key={accessory}>• {accessory}</li>
            ))}
          </PreviewBlock>
        )}
        {item.pickup.trim() && (
          <PreviewBlock icon={MapPin} title="Pickup info">
            <li>{item.pickup}</li>
            <li>Return clean, with all accessories, by the agreed time.</li>
          </PreviewBlock>
        )}
        <details className="glass group rounded-2xl border">
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 p-4 font-semibold [&::-webkit-details-marker]:hidden">
            <ShieldCheck className="size-4 text-primary" /> Rules & policies
            <ChevronDown className="ml-auto size-4 transition-transform group-open:rotate-180" />
          </summary>
          <ul className="space-y-2 px-4 pb-4 text-sm text-muted-foreground">
            <li>Meet in a public place. Check the item before collecting.</li>
            <li>Free cancellation until 24 h before pickup.</li>
            <li>Late returns: one day's rental (or ₹100 for free items) per day late.</li>
            <li>Deposit refunded within 48 h after a successful return.</li>
          </ul>
        </details>
        {alternatives.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-semibold">Similar items nearby</h2>
            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
              {alternatives.map((candidate) => (
                <ItemCard key={candidate.id} item={candidate} />
              ))}
            </div>
          </section>
        )}
      </div>
      <div className="glass sticky bottom-0 z-10 flex items-center gap-3 border-t p-4">
        <div className="flex-1">
          <p className="text-lg font-bold">
            {item.price ? inr(item.price) : "Free"}
            <span className="text-sm font-normal text-muted-foreground">
              {item.price ? " / day" : " to borrow"}
            </span>
          </p>
          <p className="text-xs text-muted-foreground">+ {inr(item.deposit)} deposit</p>
        </div>
        {preview ? (
          <Button size="lg" disabled>
            <CalendarDays /> Check availability
          </Button>
        ) : (
          <Button asChild size="lg" disabled={item.paused}>
            <Link to="/book/$id" params={{ id: item.id }}>
              <CalendarDays /> Check availability
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}

const InfoTile = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-2xl bg-secondary p-3">
    <p className="text-xs text-secondary-foreground">{label}</p>
    <p className="font-bold">{value}</p>
  </div>
);

function PreviewBlock({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof MapPin;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="glass rounded-2xl border p-4">
      <h3 className="mb-2 flex items-center gap-2 font-semibold">
        <Icon className="size-4 text-primary" /> {title}
      </h3>
      <ul className="space-y-1 text-sm text-muted-foreground">{children}</ul>
    </section>
  );
}
