import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { UpiPromptDialog } from "@/components/AccountDialogs";
import { Empty, Img, PriceTag, Rating, Shell, TopBar, inputCls } from "@/components/loopin";
import { Button } from "@/components/ui/button";
import { fmtCompactRange, formatOfferCount, inr, rangeIsFree } from "@/lib/logic";
import { actions, unavailableFor, userOf, useStore } from "@/lib/store";

export const Route = createFileRoute("/requests/$id")({
  head: () => ({
    meta: [
      { title: "Request details — Loopin" },
      { name: "description", content: "Compare offers from neighbours or make your own." },
      { property: "og:title", content: "Request details — Loopin" },
      { property: "og:description", content: "Compare offers from neighbours or make your own." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RequestPage,
});

function RequestPage() {
  const { id } = Route.useParams();
  const s = useStore();
  const nav = useNavigate();
  const r = s.requests.find((x) => x.id === id);
  const myItems = s.items.filter((i) => i.ownerId === "me");
  const [pick, setPick] = useState(myItems[0]?.id ?? "");
  const [note, setNote] = useState("");
  const [sort, setSort] = useState<"price" | "distance" | "rating">("price");
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);
  if (!r)
    return (
      <Shell>
        <TopBar title="Request not found" />
      </Shell>
    );
  const mine = r.userId === "me";
  const offers = r.offers
    .map((o) => ({ o, item: s.items.find((i) => i.id === o.itemId)! }))
    .filter((x) => x.item)
    .sort((a, b) =>
      sort === "price"
        ? a.item.price - b.item.price
        : sort === "distance"
          ? a.item.distance - b.item.distance
          : b.item.rating - a.item.rating,
    );

  const createOfferBooking = (itemId: string) => {
    const res = actions.requestBooking({
      itemId,
      start: r.start,
      end: r.end,
      pickupTime: "10:00",
      returnTime: "10:00",
    });
    if ("error" in res) {
      toast.error(res.error);
      return;
    }
    actions.updateRequest(r.id, { status: "matched" });
    toast.success("Booking request sent to the owner");
    nav({ to: "/booking/$id", params: { id: res.id! } });
  };

  const accept = (itemId: string) => {
    if (!s.user.upiId) {
      setPendingItemId(itemId);
      return;
    }
    createOfferBooking(itemId);
  };

  return (
    <Shell nav={false}>
      <TopBar title="Looking for" />
      <div className="space-y-4 px-4 pb-6">
        <div className="rounded-2xl bg-secondary p-4">
          <p className="text-xl font-bold">{r.title}</p>
          <p className="text-sm text-secondary-foreground">
            {r.category} · {fmtCompactRange(r.start, r.end)} · {r.area}, within {r.maxKm} km
          </p>
          <p className="mt-1 text-sm">
            {r.pref}
            {r.budget ? ` · budget ${inr(r.budget)}/day` : ""} ·{" "}
            <span className="font-semibold capitalize">{r.status}</span>
          </p>
        </div>
        {mine ? (
          <>
            {offers.length > 0 && (
              <div className="flex items-center justify-between">
                <p className="font-bold">Offers ({offers.length})</p>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as typeof sort)}
                  className="rounded-full border glass px-3 py-1 text-xs"
                >
                  <option value="price">Lowest price</option>
                  <option value="distance">Nearest</option>
                  <option value="rating">Best rated</option>
                </select>
              </div>
            )}
            {offers.length === 0 && (
              <Empty
                title="No offers yet"
                text="Neighbours will see your request on the community board."
              />
            )}
            {offers.map(({ o, item }) => {
              const free = rangeIsFree(r.start, r.end, unavailableFor(s, item.id));
              return (
                <div key={o.id} className="space-y-2 rounded-2xl border glass p-3">
                  <div className="flex gap-3">
                    <Img src={item.image} alt="" className="size-16 rounded-xl" />
                    <div className="flex-1 space-y-1">
                      <p className="font-semibold">{item.title}</p>
                      <PriceTag price={item.price} />
                      <p className="text-xs text-muted-foreground">
                        {userOf(o.ownerId).name} · {item.distance} km · {item.condition} ·{" "}
                        <Rating value={userOf(o.ownerId).rating} />
                      </p>
                    </div>
                  </div>
                  {o.note.trim() && <p className="text-sm text-muted-foreground">“{o.note}”</p>}
                  <p className={free ? "text-xs text-success" : "text-xs text-destructive"}>
                    {free ? "Available for your dates" : "Not available for your dates"}
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link to="/item/$id" params={{ id: item.id }}>
                        View
                      </Link>
                    </Button>
                    <Button
                      size="sm"
                      disabled={!free || r.status === "matched"}
                      onClick={() => accept(item.id)}
                    >
                      Accept offer
                    </Button>
                  </div>
                </div>
              );
            })}
            {r.status !== "closed" && (
              <Button
                variant="ghost"
                className="w-full text-destructive"
                onClick={() => {
                  actions.updateRequest(r.id, { status: "closed" });
                  toast("Request closed");
                }}
              >
                Close request
              </Button>
            )}
          </>
        ) : (
          <div className="space-y-3 rounded-2xl border glass p-4">
            <p className="font-bold">Offer one of your items</p>
            {myItems.length ? (
              <>
                <select value={pick} onChange={(e) => setPick(e.target.value)} className={inputCls}>
                  {myItems.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.title}
                    </option>
                  ))}
                </select>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add a note"
                  className={inputCls}
                />
                <Button
                  className="w-full"
                  onClick={() => {
                    actions.offer(r.id, pick, note || "Happy to help!");
                    toast.success("Offer sent");
                  }}
                >
                  Send offer
                </Button>
              </>
            ) : null}
            <Button asChild variant="outline" className="w-full">
              <Link to="/list-item">List an item</Link>
            </Button>
            {r.offers.length > 0 && (
              <p className="text-xs text-muted-foreground">
                {formatOfferCount(r.offers.length)} sent so far.
              </p>
            )}
          </div>
        )}
      </div>
      <UpiPromptDialog
        open={pendingItemId !== null}
        onOpenChange={(open) => {
          if (!open) setPendingItemId(null);
        }}
        initialUpi={s.user.upiId ?? ""}
        onSaved={() => {
          if (pendingItemId) {
            const target = pendingItemId;
            setPendingItemId(null);
            createOfferBooking(target);
          }
        }}
      />
    </Shell>
  );
}
