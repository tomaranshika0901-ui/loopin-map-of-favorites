import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, CalendarDays, Info, MapPin, MessageSquare, Pause, Play, ShieldCheck, Package } from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";
import { AvailabilityCalendar } from "@/components/AvailabilityCalendar";
import { Img, ItemCard, PriceTag, Rating, Shell, TopBar, WishButton, BookingRow } from "@/components/loopin";
import { Button } from "@/components/ui/button";
import { inr, rangeDates } from "@/lib/logic";
import { actions, pendingFor, unavailableFor, userOf, useStore } from "@/lib/store";

export const Route = createFileRoute("/item/$id")({
  head: () => ({
    meta: [
      { title: "Item details — Loopin" },
      { name: "description", content: "See photos, price, deposit and availability before you borrow." },
      { property: "og:title", content: "Item details — Loopin" },
      { property: "og:description", content: "See photos, price, deposit and availability before you borrow." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ItemPage,
  notFoundComponent: () => <Shell><TopBar title="Item not found" /><p className="p-6 text-muted-foreground">This listing no longer exists.</p></Shell>,
});

function ItemPage() {
  const { id } = Route.useParams();
  const s = useStore();
  const item = s.items.find((i) => i.id === id);
  useEffect(() => { if (item) actions.viewItem(item.id); }, [item?.id]);
  if (!item) return <Shell><TopBar title="Item not found" /><p className="p-6 text-muted-foreground">This listing no longer exists.</p></Shell>;
  const owner = userOf(item.ownerId);
  const mine = item.ownerId === "me";
  const unav = unavailableFor(s, item.id);
  const booked = new Set<string>();
  s.bookings.filter((b) => b.itemId === item.id && ["confirmed", "in_use"].includes(b.status)).forEach((b) => rangeDates(b.start, b.end).forEach((d) => booked.add(d)));
  const alternatives = s.items.filter((i) => i.category === item.category && i.id !== item.id && !i.paused);
  const incoming = s.bookings.filter((b) => b.itemId === item.id && !["declined", "cancelled", "completed"].includes(b.status));

  return (
    <Shell nav={false}>
      <TopBar title={item.title} right={<WishButton id={item.id} />} />
      <Img src={item.image} alt={item.title} className="mx-4 aspect-[4/3] w-[calc(100%-2rem)] rounded-3xl" />
      <div className="space-y-5 p-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2"><span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">{item.category}</span><span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">{item.condition}</span>{item.paused && <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-medium text-warning">Paused</span>}</div>
          <h1 className="text-2xl font-bold">{item.title}</h1>
          <div className="flex items-center gap-3"><PriceTag price={item.price} className="text-sm" /><Rating value={item.rating} count={item.reviews} /><span className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3.5" />{mine ? "Your listing" : `${item.distance} km · ${item.area}`}</span></div>
          <p className="text-sm leading-relaxed text-muted-foreground">{item.description}</p>
        </div>

        {mine ? (
          <div className="space-y-3">
            <h2 className="font-bold">Manage availability</h2>
            <p className="text-xs text-muted-foreground">Tap a date to block or unblock it. Booked dates can't be changed.</p>
            <AvailabilityCalendar ownerMode unavailable={new Set(item.blocked)} booked={booked} pending={pendingFor(s, item.id)} onPick={(d) => actions.toggleBlock(item.id, d)} />
            <Button variant="outline" size="lg" className="w-full" onClick={() => { actions.updateItem(item.id, { paused: !item.paused }); toast.success(item.paused ? "Listing is live again" : "Listing paused"); }}>{item.paused ? <><Play /> Relist item</> : <><Pause /> Pause listing</>}</Button>
            <h2 className="pt-2 font-bold">Requests & bookings</h2>
            {incoming.length ? incoming.map((b) => <BookingRow key={b.id} b={b} />) : <p className="text-sm text-muted-foreground">No active requests.</p>}
          </div>
        ) : (
          <div className="glass flex items-center gap-3 rounded-2xl border p-3">
            <img src={owner.avatar} alt="" className="size-12 rounded-full" />
            <div className="flex-1"><p className="flex items-center gap-1 font-semibold">{owner.name}{owner.verified && <BadgeCheck className="size-4 text-primary" />}</p><Rating value={owner.rating} count={owner.reviews} /></div>
            <Button variant="outline" size="sm" onClick={() => toast("Messaging opens once you send a request.")}><MessageSquare /> Chat</Button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <InfoTile label="Refundable deposit" value={inr(item.deposit)} />
          <InfoTile label="Duration" value={`${item.minDays}–${item.maxDays} days`} />
        </div>

        <Block icon={Package} title="Included">{item.accessories.map((a) => <li key={a}>• {a}</li>)}</Block>
        <Block icon={MapPin} title="Pickup & return"><li>{item.pickup}</li><li>Return clean, with all accessories, by the agreed time.</li></Block>
        <Block icon={ShieldCheck} title="Safety & policies"><li>Meet in a public place. Check the item before collecting.</li><li>Free cancellation until 24 h before pickup.</li><li>Late returns: one day's rental (or ₹100 for free items) per day late.</li><li>Deposit refunded within 48 h after a successful return.</li></Block>

        {!mine && unav.size > 0 && alternatives.length > 0 && (
          <div className="space-y-2"><p className="flex items-center gap-1 text-sm font-semibold"><Info className="size-4" />Similar items nearby</p>
            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">{alternatives.map((i) => <ItemCard key={i.id} item={i} />)}</div></div>
        )}
      </div>
      {!mine && (
        <div className="glass sticky bottom-0 flex items-center gap-3 border-t p-4">
          <div className="flex-1"><p className="text-lg font-bold">{item.price ? `${inr(item.price)}` : "Free"}<span className="text-sm font-normal text-muted-foreground">{item.price ? " / day" : " to borrow"}</span></p><p className="text-xs text-muted-foreground">+ {inr(item.deposit)} deposit</p></div>
          <Button asChild size="lg" disabled={item.paused}><Link to="/book/$id" params={{ id: item.id }}><CalendarDays /> Check Availability</Link></Button>
        </div>
      )}
    </Shell>
  );
}

const InfoTile = ({ label, value }: { label: string; value: string }) => <div className="rounded-2xl bg-secondary p-3"><p className="text-xs text-secondary-foreground">{label}</p><p className="font-bold">{value}</p></div>;
function Block({ icon: Icon, title, children }: { icon: typeof MapPin; title: string; children: React.ReactNode }) {
  return <div className="glass rounded-2xl border p-4"><p className="mb-2 flex items-center gap-2 font-semibold"><Icon className="size-4 text-primary" />{title}</p><ul className="space-y-1 text-sm text-muted-foreground">{children}</ul></div>;
}
