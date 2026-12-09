import { createFileRoute, Link } from "@tanstack/react-router";
import { Empty, Img, Shell, TopBar, UserAvatar } from "@/components/loopin";
import { userOf, useStore } from "@/lib/store";

export const Route = createFileRoute("/messages")({
  head: () => ({
    meta: [
      { title: "Messages — Loopin" },
      { name: "description", content: "All your conversations with lenders and borrowers." },
      { property: "og:title", content: "Messages — Loopin" },
      { property: "og:description", content: "All your conversations with lenders and borrowers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Messages,
});

function Messages() {
  const s = useStore();
  const threads = s.bookings.filter((b) => s.threads[b.id]).map((b) => ({ b, item: s.items.find((i) => i.id === b.itemId)!, last: s.threads[b.id]?.at(-1) }));
  return (
    <Shell>
      <TopBar title="Messages" />
      <div className="space-y-2 px-4">
        {threads.length === 0 && <Empty title="No conversations" text="Messages start when you send or receive a request." />}
        {threads.map(({ b, item, last }) => {
          const other = userOf(item.ownerId === "me" ? b.borrowerId : item.ownerId);
          return (
            <Link key={b.id} to="/chat/$id" params={{ id: b.id }} className="glass flex items-center gap-3 rounded-2xl border p-3">
              <div className="relative"><UserAvatar src={other.avatar} name={other.name} className="size-12" /><Img src={item.image} alt="" className="absolute -bottom-1 -right-1 size-6 rounded-md border-2 border-card" /></div>
              <div className="min-w-0 flex-1"><p className="font-semibold">{other.name} · <span className="font-normal text-muted-foreground">{item.title}</span></p><p className="truncate text-sm text-muted-foreground">{last ? last.text : "No messages yet"}</p></div>
              {last && last.from !== "me" && <span className="size-2.5 rounded-full bg-primary" />}
            </Link>
          );
        })}
      </div>
    </Shell>
  );
}
