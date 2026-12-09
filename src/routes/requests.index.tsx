import { createFileRoute, Link } from "@tanstack/react-router";
import { Shell, TopBar, UserAvatar } from "@/components/loopin";
import { Button } from "@/components/ui/button";
import { fmtCompactRange, formatOfferCount } from "@/lib/logic";
import { userOf, useStore } from "@/lib/store";

export const Route = createFileRoute("/requests/")({
  head: () => ({
    meta: [
      { title: "Looking for — Loopin community board" },
      { name: "description", content: "See what neighbours need and offer your items." },
      { property: "og:title", content: "Looking for — Loopin community board" },
      { property: "og:description", content: "See what neighbours need and offer your items." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Board,
});

function Board() {
  const s = useStore();
  return (
    <Shell>
      <TopBar
        title="Looking for"
        right={
          <Button asChild size="sm">
            <Link to="/post-request">Post what you need</Link>
          </Button>
        }
      />
      <div className="space-y-3 px-4">
        {s.requests.map((r) => (
          <Link
            key={r.id}
            to="/requests/$id"
            params={{ id: r.id }}
            className="glass block rounded-2xl border p-4"
          >
            <div className="flex items-center gap-2">
              <UserAvatar
                src={userOf(r.userId).avatar}
                name={userOf(r.userId).name || "You"}
                className="size-7"
                textClassName="text-[10px]"
              />
              <span className="text-xs text-muted-foreground">
                {r.userId === "me" ? "You" : userOf(r.userId).name} · {r.area}
              </span>
              <span className="ml-auto rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium">
                {r.offers.length ? formatOfferCount(r.offers.length) : r.status}
              </span>
            </div>
            <p className="mt-2 font-semibold">{r.title}</p>
            <p className="text-xs text-muted-foreground">
              {r.category} · {fmtCompactRange(r.start, r.end)} · {r.pref}
              {r.budget ? ` · up to ₹${r.budget}/day` : ""}
            </p>
          </Link>
        ))}
      </div>
    </Shell>
  );
}
