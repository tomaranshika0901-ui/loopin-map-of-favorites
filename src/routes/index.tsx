import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronDown,
  MapPin,
  Megaphone,
  MessageSquare,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import {
  DistanceChips,
  Empty,
  ItemCard,
  NotifBell,
  Section,
  Shell,
  UserAvatar,
} from "@/components/loopin";
import { formatDisplayArea } from "@/lib/account";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  DEFAULT_EXPLORE_FILTERS,
  DEFAULT_MAX_KM,
  describeEmptyResults,
  formatDistance,
  type ExploreFilterState,
  type PriceFilter,
} from "@/lib/filters";
import { todayISO } from "@/lib/logic";
import {
  CATEGORIES,
  unavailableFor,
  userOf,
  useStore,
  type Category,
  type Item,
} from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Explore nearby items — Loopin" },
      {
        name: "description",
        content: "Borrow or rent cameras, tools, tents and more from neighbours near you.",
      },
      { property: "og:title", content: "Explore nearby items — Loopin" },
      {
        property: "og:description",
        content: "Borrow or rent cameras, tools, tents and more from neighbours near you.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Explore,
});

function Explore() {
  const s = useStore();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category | "All">("All");
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<ExploreFilterState>(DEFAULT_EXPLORE_FILTERS);
  const [draft, setDraft] = useState<ExploreFilterState>(DEFAULT_EXPLORE_FILTERS);
  const me = userOf("me");
  const today = todayISO();

  const matchingItems = (filter: ExploreFilterState, items: Item[]) =>
    items
      .filter((i) => !i.paused)
      .filter((i) => cat === "All" || i.category === cat)
      .filter(
        (i) => filter.price === "Any" || (filter.price === "Free" ? i.price === 0 : i.price > 0),
      )
      .filter((i) => i.distance <= filter.maxKm)
      .filter((i) => !filter.availableToday || !unavailableFor(s, i.id).has(today))
      .filter(
        (i) =>
          !q || `${i.title} ${i.category} ${i.description}`.toLowerCase().includes(q.toLowerCase()),
      );

  const results = matchingItems(filters, s.items);
  const draftCount = matchingItems(draft, s.items).length;
  const recent = s.recent.map((id) => s.items.find((i) => i.id === id)).filter(Boolean);
  const activeFilters = [
    ...(q ? [{ key: "query", label: `“${q}”`, clear: () => setQ("") }] : []),
    ...(cat !== "All" ? [{ key: "category", label: cat, clear: () => setCat("All") }] : []),
    ...(filters.price !== "Any"
      ? [
          {
            key: "price",
            label: filters.price,
            clear: () => setFilters((f) => ({ ...f, price: "Any" })),
          },
        ]
      : []),
    ...(filters.maxKm !== DEFAULT_MAX_KM
      ? [
          {
            key: "distance",
            label: `Within ${formatDistance(filters.maxKm)}`,
            clear: () => setFilters((f) => ({ ...f, maxKm: DEFAULT_MAX_KM })),
          },
        ]
      : []),
    ...(filters.availableToday
      ? [
          {
            key: "available",
            label: "Available today",
            clear: () => setFilters((f) => ({ ...f, availableToday: false })),
          },
        ]
      : []),
  ];
  const filtering = activeFilters.length > 0;
  const popular = filtering
    ? results
    : results.filter((i) => i.ownerId !== "me").sort((a, b) => b.rating - a.rating);
  const clearAll = () => {
    setQ("");
    setCat("All");
    setFilters(DEFAULT_EXPLORE_FILTERS);
  };
  const openFilters = (open: boolean) => {
    if (open) setDraft(filters);
    setShowFilters(open);
  };

  return (
    <Shell>
      <header className="flex items-start justify-between gap-2 px-4 pt-5">
        <div className="min-w-0 flex-1">
          <div className="flex h-11 items-center">
            <Logo size="medium" />
          </div>
          {me.name && (
            <p className="mt-1 truncate text-xs font-medium text-muted-foreground">Hi, {me.name}</p>
          )}
          <button className="inline-flex min-h-11 items-center gap-1 text-sm font-medium">
            <MapPin className="size-4 shrink-0 text-primary" />
            <span className="truncate">{formatDisplayArea(me.area)}</span>
            <ChevronDown className="size-4 shrink-0" />
          </button>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Link
            to="/messages"
            className="grid size-11 place-items-center rounded-full hover:bg-muted"
            aria-label="Messages"
          >
            <MessageSquare className="size-6" />
          </Link>
          <NotifBell />
          <Link
            to="/profile"
            aria-label={me.name ? `${me.name} profile` : "Profile"}
            className="grid size-11 place-items-center"
          >
            <UserAvatar
              src={me.avatar}
              name={me.name || "Loopin"}
              className="size-11 border-2 border-card shadow-card"
            />
          </Link>
        </div>
      </header>

      <div className="flex gap-2 px-4 pt-3">
        <div className="glass flex min-h-12 flex-1 items-center gap-2 rounded-full border px-4">
          <Search className="size-5 shrink-0 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="What do you need today?"
            className="min-h-11 w-full bg-transparent text-sm outline-none"
            aria-label="Search items"
          />
        </div>
        <button
          onClick={() => openFilters(true)}
          className={cn(
            "glass grid size-12 shrink-0 place-items-center rounded-full border",
            filtering && "border-primary text-primary",
          )}
          aria-label="Filters"
          aria-haspopup="dialog"
        >
          <SlidersHorizontal className="size-5" />
        </button>
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pt-3" aria-label="Categories">
        {(["All", ...CATEGORIES] as const).map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            aria-pressed={cat === c}
            className={cn(
              "glass min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium",
              cat === c && "border-primary bg-primary text-primary-foreground",
            )}
          >
            {c}
          </button>
        ))}
      </div>

      {filtering && (
        <div
          className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 pt-3"
          aria-label="Active filters"
        >
          {activeFilters.map((filter) => (
            <button
              key={filter.key}
              onClick={filter.clear}
              className="glass flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-primary/40 px-3 text-xs font-medium"
              aria-label={`Remove ${filter.label} filter`}
            >
              {filter.label}
              <X className="size-3.5" />
            </button>
          ))}
          <button
            className="min-h-11 shrink-0 px-3 text-sm font-semibold text-primary"
            onClick={clearAll}
          >
            Clear
          </button>
        </div>
      )}

      <Section
        title={
          filtering
            ? `${results.length} result${results.length === 1 ? "" : "s"}`
            : "Popular near you"
        }
        action={
          <Link to="/map" className="min-h-11 text-sm font-semibold text-primary">
            See all
          </Link>
        }
      >
        {popular.length ? (
          <div className="grid grid-cols-2 gap-3">
            {popular.map((i) => (
              <ItemCard key={i.id} item={i} wide />
            ))}
          </div>
        ) : (
          <Empty
            title={describeEmptyResults({
              category: cat,
              price: filters.price,
              maxKm: filters.maxKm,
              query: q,
              availableToday: filters.availableToday,
            })}
            text="Try changing your search or let neighbours know what you need."
          >
            <div className="flex flex-col gap-2">
              <Button variant="outline" onClick={() => setFilters((f) => ({ ...f, maxKm: 10 }))}>
                Widen to 10 km
              </Button>
              <Button variant="outline" onClick={() => setFilters((f) => ({ ...f, price: "Any" }))}>
                Include free items
              </Button>
              <Button asChild>
                <Link to="/post-request">Post what you need</Link>
              </Button>
            </div>
          </Empty>
        )}
      </Section>

      {!filtering && (
        <>
          <div className="glass mx-4 mt-5 flex items-center gap-3 rounded-3xl border p-4">
            <div className="flex-1">
              <p className="text-base font-bold">Looking for something?</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Let nearby people offer their items.
              </p>
              <Button asChild className="mt-3">
                <Link to="/post-request">
                  Post what you need <ArrowRight />
                </Link>
              </Button>
            </div>
            <Megaphone className="size-10 shrink-0 -rotate-12 text-primary" />
          </div>
          {results.some((i) => i.price === 0) && (
            <Section title="Free to borrow">
              <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
                {results
                  .filter((i) => i.price === 0)
                  .map((i) => (
                    <ItemCard key={i.id} item={i} />
                  ))}
              </div>
            </Section>
          )}
          <Section title="Weekend collections">
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["Movie night", "Electronics"],
                  ["Weekend camping", "Outdoor"],
                  ["Home DIY", "Tools"],
                  ["House party", "Events"],
                ] as const
              )
                .filter(([, category]) => results.some((i) => i.category === category))
                .map(([title, category]) => (
                  <button
                    key={title}
                    onClick={() => setCat(category)}
                    className="glass min-h-11 rounded-2xl border p-4 text-left"
                  >
                    <p className="font-semibold">{title}</p>
                    <p className="text-xs text-muted-foreground">
                      {results.filter((i) => i.category === category).length} items
                    </p>
                  </button>
                ))}
            </div>
          </Section>
          {recent.length > 0 && (
            <Section title="Recently viewed">
              <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
                {recent.map((item) => item && <ItemCard key={item.id} item={item} />)}
              </div>
            </Section>
          )}
        </>
      )}

      <Sheet open={showFilters} onOpenChange={openFilters}>
        <SheetContent
          side="bottom"
          className="glass mx-auto max-h-[90vh] w-full max-w-md gap-5 overflow-y-auto rounded-t-[28px] p-5"
        >
          <SheetHeader className="pr-11 text-left">
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>Choose what works for this search.</SheetDescription>
          </SheetHeader>
          <div className="space-y-3">
            <p className="text-sm font-semibold">Price</p>
            <div className="flex gap-2">
              {(["Any", "Free", "Paid"] as PriceFilter[]).map((price) => (
                <button
                  key={price}
                  onClick={() => setDraft((f) => ({ ...f, price }))}
                  aria-pressed={draft.price === price}
                  className={cn(
                    "min-h-11 flex-1 rounded-full border px-3 text-sm font-medium",
                    draft.price === price && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {price}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <p className="text-sm font-semibold">Distance</p>
            <DistanceChips
              value={draft.maxKm}
              onChange={(maxKm) => setDraft((f) => ({ ...f, maxKm }))}
            />
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={draft.availableToday}
            onClick={() => setDraft((f) => ({ ...f, availableToday: !f.availableToday }))}
            className="flex min-h-12 w-full items-center justify-between rounded-2xl border bg-card px-4 text-left text-sm font-medium"
          >
            Available today
            <span
              className={cn(
                "flex h-6 w-11 items-center rounded-full p-1 transition-colors",
                draft.availableToday ? "justify-end bg-primary" : "justify-start bg-input",
              )}
              aria-hidden="true"
            >
              <span className="size-4 rounded-full bg-background" />
            </span>
          </button>
          <Button
            size="lg"
            className="w-full"
            onClick={() => {
              setFilters(draft);
              setShowFilters(false);
            }}
          >
            Show {draftCount} result{draftCount === 1 ? "" : "s"}
          </Button>
        </SheetContent>
      </Sheet>
    </Shell>
  );
}
