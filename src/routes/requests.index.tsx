import { createFileRoute, Link } from "@tanstack/react-router";
import { Shell, TopBar } from "@/components/loopin";
import { Button } from "@/components/ui/button";
import { fmtShort } from "@/lib/logic";
import { userOf, useStore } from "@/lib/store";

export const Route = createFileRoute("/requests/")({
  head: () => ({
    meta: [
      { title: "Looking for — Loopin community board" },
      { name: "description", content: "See what neighbours need and offer your items." },
      { property: "og:title", content: "Looking for — Loopin community board" },
      { property: "og:description", content: "See what neighbours need and offer your items." },
    ],
  }),
  component: Board,
});

function Board() {
  const s = useStore();
  return (
    <Shell>
      <TopBar title="Looking for" right={<Button asChild size="sm"><Link to="/post-request">+ Post</Link></Button>} />
      <div className="space-y-3 px-4">
        {s.requests.map((r) => (
          <Link key={r.id} to="/requests/$id" params={{ id: r.id }} className="block rounded-2xl border bg-card p-4 shadow-card">
            <div className="flex items-center gap-2"><img src={userOf(r.userId).avatar} alt="" className="size-7 rounded-full" /><span className="text-xs text-muted-foreground">{r.userId === "me" ? "You" : userOf(r.userId).name} · {r.area}</span><span className="ml-auto rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium capitalize">{r.status === "offers" ? `${r.offers.length} offers` : r.status}</span></div>
            <p className="mt-2 font-semibold">{r.title}</p>
            <p className="text-xs text-muted-foreground">{r.category} · {fmtShort(r.start)} – {fmtShort(r.end)} · {r.pref}{r.budget ? ` · up to ₹${r.budget}/day` : ""}</p>
          </Link>
        ))}
      </div>
    </Shell>
  );
}
