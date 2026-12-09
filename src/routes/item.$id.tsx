import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BadgeCheck,
  CalendarDays,
  ChevronDown,
  Clock3,
  MapPin,
  MessageSquare,
  Pause,
  Pencil,
  Play,
  ShieldCheck,
  Package,
} from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";
import { AvailabilityCalendar } from "@/components/AvailabilityCalendar";
import { ListingPreview } from "@/components/ListingPreview";
import { ItemPhotoGallery } from "@/components/ItemPhotoGallery";
import {
  Img,
  ItemCard,
  PriceTag,
  Rating,
  Shell,
  TopBar,
  UserAvatar,
  WishButton,
  BookingRow,
} from "@/components/loopin";
import { Button } from "@/components/ui/button";
import { inr, rangeDates } from "@/lib/logic";
import { actions, pendingFor, userOf, useStore } from "@/lib/store";

export const Route = createFileRoute("/item/$id")({
  head: () => ({
    meta: [
      { title: "Item details — Loopin" },
      {
        name: "description",
        content: "See photos, price, deposit and availability before you borrow.",
      },
      { property: "og:title", content: "Item details — Loopin" },
      {
        property: "og:description",
        content: "See photos, price, deposit and availability before you borrow.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ItemPage,
  notFoundComponent: () => (
    <Shell>
      <TopBar title="Item not found" />
      <p className="p-6 text-muted-foreground">This listing no longer exists.</p>
    </Shell>
  ),
});

const GALLERY_PHOTOS: Record<string, string[]> = {
  canon: [
    "https://images.unsplash.com/photo-1510127034890-ba27508e9f1c?w=600&q=70&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=600&q=70&auto=format&fit=crop",
  ],
};

function ItemPage() {
  const { id } = Route.useParams();
  const s = useStore();
  const item = s.items.find((i) => i.id === id);
  const itemId = item?.id;
  useEffect(() => {
    if (itemId) actions.viewItem(itemId);
  }, [itemId]);
  if (!item)
    return (
      <Shell>
        <TopBar title="Item not found" />
        <p className="p-6 text-muted-foreground">This listing no longer exists.</p>
      </Shell>
    );
  const owner = userOf(item.ownerId);
  const mine = item.ownerId === "me";
  const booked = new Set<string>();
  s.bookings
    .filter((b) => b.itemId === item.id && ["confirmed", "in_use"].includes(b.status))
    .forEach((b) => rangeDates(b.start, b.end).forEach((d) => booked.add(d)));
  const alternatives = s.items.filter(
    (i) => i.category === item.category && i.id !== item.id && !i.paused,
  );
  const incoming = s.bookings.filter(
    (b) => b.itemId === item.id && !["declined", "cancelled", "completed"].includes(b.status),
  );

  if (!mine)
    return (
      <Shell nav={false}>
        <TopBar title={item.title} right={<WishButton id={item.id} />} />
        <ListingPreview item={{ ...item, images: item.images ?? GALLERY_PHOTOS[item.id] ?? [] }} />
      </Shell>
    );

  return (
    <Shell nav={false}>
      <TopBar title={item.title} right={mine ? null : <WishButton id={item.id} />} />
      <ItemPhotoGallery
        title={item.title}
        photos={[item.image, ...(item.images ?? GALLERY_PHOTOS[item.id] ?? [])]}
      />
      <div className="space-y-5 p-4">
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="w-full text-2xl font-bold">{item.title}</h1>
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
              {item.category}
            </span>
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
              {item.condition}
            </span>
            {item.paused && (
              <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-medium text-warning">
                Paused
              </span>
            )}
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
            <MapPin className="size-4 text-primary" />
            {mine ? `Your listing · ${item.area}` : `${item.distance} km away · ${item.area}`}
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">{item.description}</p>
        </section>

        {mine ? (
          <div className="space-y-3">
            <h2 className="font-bold">Manage availability</h2>
            <p className="text-xs text-muted-foreground">
              Tap a date to block or unblock it. Booked dates can't be changed.
            </p>
            <AvailabilityCalendar
              ownerMode
              unavailable={new Set(item.blocked)}
              booked={booked}
              pending={pendingFor(s, item.id)}
              onPick={(d) => actions.toggleBlock(item.id, d)}
            />
            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={() => {
                actions.updateItem(item.id, { paused: !item.paused });
                toast.success(item.paused ? "Listing is live again" : "Listing paused");
              }}
            >
              {item.paused ? (
                <>
                  <Play /> Relist item
                </>
              ) : (
                <>
                  <Pause /> Pause listing
                </>
              )}
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full">
              <Link to="/list-item" search={{ edit: item.id }}>
                <Pencil /> Edit listing
              </Link>
            </Button>
            {incoming.length > 0 && (
              <>
                <h2 className="pt-2 font-bold">Requests & bookings</h2>
                {incoming.map((b) => (
                  <BookingRow key={b.id} b={b} />
                ))}
              </>
            )}
          </div>
        ) : (
          <section className="glass space-y-3 rounded-2xl border p-4" aria-label="Owner">
            <div className="flex items-center gap-3">
              <UserAvatar src={owner.avatar} name={owner.name} className="size-14" textClassName="text-base" />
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
        )}

        {item.accessories.length > 0 && (
          <Block icon={Package} title="What's included">
            {item.accessories.map((a) => (
              <li key={a}>• {a}</li>
            ))}
          </Block>
        )}
        {item.pickup && (
          <Block icon={MapPin} title="Pickup info">
            <li>{item.pickup}</li>
            <li>Return clean, with all accessories, by the agreed time.</li>
          </Block>
        )}
        <details className="glass group rounded-2xl border">
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 p-4 font-semibold [&::-webkit-details-marker]:hidden">
            <ShieldCheck className="size-4 text-primary" />
            Rules & policies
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
              {alternatives.map((i) => (
                <ItemCard key={i.id} item={i} />
              ))}
            </div>
          </section>
        )}
      </div>
      {!mine && (
        <div className="glass sticky bottom-0 z-20 flex items-center gap-3 border-t p-4">
          <div className="flex-1">
            <p className="text-lg font-bold">
              {item.price ? inr(item.price) : "Free"}
              <span className="text-sm font-normal text-muted-foreground">
                {item.price ? " / day" : " to borrow"}
              </span>
            </p>
            <p className="text-xs text-muted-foreground">+ {inr(item.deposit)} deposit</p>
          </div>
          <Button asChild size="lg" disabled={item.paused}>
            <Link to="/book/$id" params={{ id: item.id }}>
              <CalendarDays /> Check availability
            </Link>
          </Button>
        </div>
      )}
    </Shell>
  );
}

const InfoTile = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-2xl bg-secondary p-3">
    <p className="text-xs text-secondary-foreground">{label}</p>
    <p className="font-bold">{value}</p>
  </div>
);

function Block({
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
      <h2 className="mb-2 flex items-center gap-2 font-semibold">
        <Icon className="size-4 text-primary" />
        {title}
      </h2>
      <ul className="space-y-1 text-sm text-muted-foreground">{children}</ul>
    </section>
  );
}
