import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronDown, LayoutGrid, MapPin, Megaphone, MessageSquare, Search, SlidersHorizontal, ArrowRight, Wrench, Laptop, Tent, Sofa, Luggage, Volleyball, Palette, PartyPopper } from "lucide-react";
import { useMemo, useState } from "react";
import { Empty, ItemCard, NotifBell, Section, Shell } from "@/components/loopin";
import { Button } from "@/components/ui/button";
import { CATEGORIES, userOf, useStore, type Category } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Explore nearby items — Loopin" },
      { name: "description", content: "Borrow or rent cameras, tools, tents and more from neighbours near you." },
      { property: "og:title", content: "Explore nearby items — Loopin" },
      { property: "og:description", content: "Borrow or rent cameras, tools, tents and more from neighbours near you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Explore,
});

const CAT_ICON: Record<Category | "All", typeof Wrench> = { All: LayoutGrid, Tools: Wrench, Electronics: Laptop, Outdoor: Tent, Home: Sofa, Travel: Luggage, Sports: Volleyball, Hobbies: Palette, Events: PartyPopper };

function Explore() {
  const s = useStore();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category | "All">("All");
  const [showFilters, setShowFilters] = useState(false);
  const [price, setPrice] = useState<"Any" | "Free" | "Paid">("Any");
  const [maxKm, setMaxKm] = useState(5);
  const me = userOf("me");

  const results = useMemo(() => s.items.filter((i) => !i.paused)
    .filter((i) => cat === "All" || i.category === cat)
    .filter((i) => price === "Any" || (price === "Free" ? i.price === 0 : i.price > 0))
    .filter((i) => i.distance <= maxKm)
    .filter((i) => !q || `${i.title} ${i.category} ${i.description}`.toLowerCase().includes(q.toLowerCase())), [s.items, cat, price, maxKm, q]);
  const filtering = q || cat !== "All" || price !== "Any" || maxKm !== 5;
  const recent = s.recent.map((id) => s.items.find((i) => i.id === id)).filter(Boolean);

  return (
    <Shell>
      <header className="flex items-start justify-between px-4 pt-6">
        <div>
          <p className="font-display text-3xl font-extrabold tracking-tight text-primary">Loopin</p>
          <button className="mt-1 inline-flex items-center gap-1 text-sm font-medium"><MapPin className="size-4 text-primary" />{me.area}, Delhi<ChevronDown className="size-4" /></button>
        </div>
        <div className="flex items-center gap-1">
          <Link to="/messages" className="grid size-10 place-items-center rounded-full hover:bg-muted" aria-label="Messages"><MessageSquare className="size-6" /></Link>
          <NotifBell />
          <Link to="/profile"><img src={me.avatar} alt="Profile" className="size-11 rounded-full border-2 border-card shadow-card" /></Link>
        </div>
      </header>

      <div className="flex gap-2 px-4 pt-4">
        <div className="glass flex flex-1 items-center gap-2 rounded-full border px-4">
          <Search className="size-5 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you need today?" className="w-full bg-transparent py-3 text-sm outline-none" />
        </div>
        <button onClick={() => setShowFilters((v) => !v)} className={cn("glass grid size-12 place-items-center rounded-full border", showFilters && "bg-primary text-primary-foreground")} aria-label="Filters"><SlidersHorizontal className="size-5" /></button>
      </div>

      {showFilters && (
        <div className="glass mx-4 mt-3 space-y-3 rounded-2xl border p-4">
          <div className="flex gap-2">{(["Any", "Free", "Paid"] as const).map((p) => <button key={p} onClick={() => setPrice(p)} className={cn("rounded-full border px-3 py-1.5 text-xs font-medium", price === p && "border-primary bg-primary text-primary-foreground")}>{p}</button>)}</div>
          <div><p className="text-xs font-medium">Within {maxKm} km</p><input type="range" min={0.5} max={5} step={0.5} value={maxKm} onChange={(e) => setMaxKm(+e.target.value)} className="w-full accent-primary" /></div>
        </div>
      )}

      <div className="grid grid-cols-5 gap-y-4 px-4 pt-5">
        {(["All", ...CATEGORIES.slice(0, 9)] as const).map((c) => {
          const Icon = CAT_ICON[c];
          return (
            <button key={c} onClick={() => setCat(c)} className="flex flex-col items-center gap-1.5">
              <span className={cn("glass grid size-14 place-items-center rounded-full border text-primary transition", cat === c && "bg-primary text-primary-foreground")}><Icon className="size-6" /></span>
              <span className="text-xs font-medium">{c}</span>
            </button>
          );
        })}
      </div>

      {filtering ? (
        <Section title={`${results.length} result${results.length === 1 ? "" : "s"}`} action={<button className="text-sm font-semibold text-primary" onClick={() => { setQ(""); setCat("All"); setPrice("Any"); setMaxKm(5); }}>Clear</button>}>
          {results.length ? <div className="grid grid-cols-2 gap-3">{results.map((i) => <ItemCard key={i.id} item={i} wide />)}</div> : (
            <Empty title="Nothing nearby yet" text="Post a request and let neighbours offer what you need.">
              <Button asChild><Link to="/post-request">Post What You Need</Link></Button>
            </Empty>
          )}
        </Section>
      ) : (
        <>
          <div className="glass mx-4 mt-6 flex items-center gap-3 rounded-3xl border p-5">
            <div className="flex-1">
              <p className="text-xl font-bold">Looking for something?</p>
              <p className="mt-1 text-sm text-muted-foreground">Post a request and let nearby people offer their items.</p>
              <Button asChild className="mt-3"><Link to="/post-request">Post What You Need <ArrowRight /></Link></Button>
            </div>
            <Megaphone className="size-16 -rotate-12 text-primary" />
          </div>
          <Section title="Popular near you" action={<Link to="/map" className="text-sm font-semibold text-primary">See all</Link>}>
            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">{results.filter((i) => i.ownerId !== "me").sort((a, b) => b.rating - a.rating).map((i) => <ItemCard key={i.id} item={i} />)}</div>
          </Section>
          <Section title="Free to borrow">
            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">{results.filter((i) => i.price === 0).map((i) => <ItemCard key={i.id} item={i} />)}</div>
          </Section>
          {recent.length > 0 && (
            <Section title="Recently viewed">
              <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">{recent.map((i) => i && <ItemCard key={i.id} item={i} />)}</div>
            </Section>
          )}
          <Section title="Weekend collections">
            <div className="grid grid-cols-2 gap-3">
              {([["Movie night", "Electronics"], ["Weekend camping", "Outdoor"], ["Home DIY", "Tools"], ["House party", "Events"]] as const).map(([t, c]) => (
                <button key={t} onClick={() => setCat(c)} className="glass rounded-2xl border p-4 text-left"><p className="font-semibold">{t}</p><p className="text-xs text-muted-foreground">{s.items.filter((i) => i.category === c).length} items</p></button>
              ))}
            </div>
          </Section>
        </>
      )}
    </Shell>
  );
}
