import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  List,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Search,
  ChevronRight,
} from "lucide-react";
import { useState } from "react";
import {
  DistanceChips,
  Img,
  ItemCard,
  PriceTag,
  Rating,
  Shell,
  WishButton,
} from "@/components/loopin";
import { Button } from "@/components/ui/button";
import { CATEGORIES, unavailableFor, useStore, type Category } from "@/lib/store";
import { formatDistance } from "@/lib/filters";
import { inr, todayISO } from "@/lib/logic";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [
      { title: "Live map — Loopin" },
      { name: "description", content: "Find items to borrow on a map of your neighbourhood." },
      { property: "og:title", content: "Live map — Loopin" },
      {
        property: "og:description",
        content: "Find items to borrow on a map of your neighbourhood.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MapPage,
});

function MapPage() {
  const s = useStore();
  const [sel, setSel] = useState<string | null>("canon");
  const [radius, setRadius] = useState(3);
  const [cat, setCat] = useState<Category | "All">("All");
  const [freeOnly, setFreeOnly] = useState(false);
  const [availToday, setAvailToday] = useState(false);
  const [q, setQ] = useState("");
  const [view, setView] = useState<"map" | "list">("map");
  const t = todayISO();
  const items = s.items.filter(
    (i) =>
      !i.paused &&
      i.ownerId !== "me" &&
      i.distance <= radius &&
      (cat === "All" || i.category === cat) &&
      (!freeOnly || i.price === 0) &&
      (!availToday || !unavailableFor(s, i.id).has(t)) &&
      (!q || i.title.toLowerCase().includes(q.toLowerCase())),
  );
  const item = items.find((i) => i.id === sel);
  const ring = (radius / 10) * 90;

  return (
    <Shell>
      <div className="sticky top-0 z-20 space-y-2 bg-background/95 px-4 pb-3 pt-4 backdrop-blur">
        <div className="flex gap-2">
          <div className="glass flex min-h-12 flex-1 items-center gap-2 rounded-full border px-4">
            <Search className="size-5 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search in this area"
              className="min-h-11 w-full bg-transparent text-sm outline-none"
              aria-label="Search this area"
            />
          </div>
          <button
            onClick={() => setView(view === "map" ? "list" : "map")}
            className="glass flex min-h-12 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold"
            aria-label={view === "map" ? "Show list" : "Show map"}
          >
            {view === "map" ? <List className="size-5" /> : <MapIcon className="size-5" />}
            {view === "map" ? "List" : "Map"}
          </button>
        </div>
        <DistanceChips value={radius} onChange={setRadius} />
        <div className="chip-fade">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pr-8">
            <Chip on={freeOnly} onClick={() => setFreeOnly(!freeOnly)}>
              Free only
            </Chip>
            <Chip on={availToday} onClick={() => setAvailToday(!availToday)}>
              Today
            </Chip>
            <select
              value={cat}
              onChange={(e) => setCat(e.target.value as Category | "All")}
              className="glass min-h-11 shrink-0 rounded-full border px-3 text-xs font-medium"
              aria-label="Category"
            >
              <option>All</option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {view === "map" ? (
        <div className="map-grid relative mx-4 h-[460px] overflow-hidden rounded-3xl border">
          <span className="absolute left-[30%] top-[38%] text-xs font-medium text-muted-foreground">
            Green Park
          </span>
          <span className="absolute left-[58%] top-[56%] text-xs font-medium text-muted-foreground">
            Hauz Khas
          </span>
          <span className="absolute left-[66%] top-[88%] text-xs font-medium text-muted-foreground">
            Saket
          </span>
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 ring-1 ring-primary/30 transition-all"
            style={{ width: `${ring}%`, aspectRatio: "1" }}
          />
          <span className="glass absolute left-3 top-3 z-10 rounded-full border px-3 py-1.5 text-xs font-semibold">
            {formatDistance(radius)} from you
          </span>
          <div className="absolute left-1/2 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-chart-5 ring-4 ring-card" />
          {items.map((i) => (
            <button
              key={i.id}
              onClick={() => setSel(i.id)}
              className="absolute -translate-x-1/2 -translate-y-full transition"
              style={{ left: `clamp(4rem, ${i.x}%, calc(100% - 4rem))`, top: `${i.y}%` }}
              aria-label={`${i.title}, ${i.price === 0 ? "Free" : `${inr(i.price)} per day`}`}
            >
              <span
                className={cn(
                  "relative flex items-center rounded-full border-2 bg-card p-1 shadow-card ring-2 ring-primary/40",
                  sel === i.id ? "scale-110 border-primary ring-4 ring-primary/50" : "border-card",
                )}
              >
                <span className="block size-12 shrink-0 overflow-hidden rounded-full">
                  <Img src={i.image} alt="" className="size-full" />
                </span>
                <span className="px-2 text-xs font-bold whitespace-nowrap">
                  {i.price === 0 ? "Free" : inr(i.price)}
                </span>
                <span
                  className={cn(
                    "absolute -bottom-1 left-5 block size-3 rotate-45",
                    sel === i.id ? "bg-primary" : "bg-primary/70",
                  )}
                />
              </span>
            </button>
          ))}
          <button
            onClick={() => setSel(null)}
            className="glass absolute bottom-4 right-4 grid size-11 place-items-center rounded-full"
            aria-label="My location"
          >
            <LocateFixed className="size-5" />
          </button>
          {items.length === 0 && (
            <div className="absolute inset-x-6 top-1/3 rounded-2xl bg-card p-4 text-center text-sm shadow-card">
              No items in this area. Try a larger radius or{" "}
              <Link to="/post-request" className="font-semibold text-primary">
                post a request
              </Link>
              .
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 px-4">
          {items.map((i) => (
            <ItemCard key={i.id} item={i} wide />
          ))}
        </div>
      )}

      {view === "map" && item && (
        <div className="glass fixed bottom-[calc(var(--bottom-nav-height)+16px)] left-1/2 z-20 w-[calc(100%-2rem)] max-w-[26rem] -translate-x-1/2 rounded-3xl border p-4">
          <Link to="/item/$id" params={{ id: item.id }} className="flex gap-3">
            <div className="relative">
              <Img src={item.image} alt={item.title} className="size-24 rounded-2xl" />
              <WishButton id={item.id} className="absolute -right-1 -top-1" />
            </div>
            <div className="flex-1 space-y-1">
              <p className="font-bold">{item.title}</p>
              <PriceTag price={item.price} />
              <div>
                <Rating value={item.rating} count={item.reviews} />
              </div>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="size-3.5" />
                {item.distance} km · {item.area}
              </p>
              {!unavailableFor(s, item.id).has(t) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-xs font-medium text-success">
                  <CheckCircle2 className="size-3.5" />
                  Available today
                </span>
              )}
            </div>
            <ChevronRight className="size-5 self-center text-muted-foreground" />
          </Link>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button asChild variant="outline" size="lg">
              <Link to="/item/$id" params={{ id: item.id }}>
                View details
              </Link>
            </Button>
            <Button asChild size="lg">
              <Link to="/book/$id" params={{ id: item.id }}>
                Check availability
              </Link>
            </Button>
          </div>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Approximate location shown. Exact pickup point is shared after the owner approves.
          </p>
        </div>
      )}
    </Shell>
  );
}

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "glass min-h-11 shrink-0 rounded-full border px-4 text-xs font-medium",
        on && "border-primary bg-primary text-primary-foreground",
      )}
    >
      {children}
    </button>
  );
}
