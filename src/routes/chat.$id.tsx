import { createFileRoute, Link } from "@tanstack/react-router";
import { Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Img, Shell, StatusBadge, TopBar } from "@/components/loopin";
import { fmtShort } from "@/lib/logic";
import { actions, userOf, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/chat/$id")({
  head: () => ({
    meta: [
      { title: "Message — Loopin" },
      { name: "description", content: "Plan pickup and return with your neighbour." },
      { property: "og:title", content: "Message — Loopin" },
      { property: "og:description", content: "Plan pickup and return with your neighbour." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Chat,
});

const REPLIES = [
  "Sounds good!",
  "Sure, see you then 👍",
  "Works for me.",
  "Great, I'll message when I'm there.",
];

function Chat() {
  const { id } = Route.useParams();
  const s = useStore();
  const [text, setText] = useState("");
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const end = useRef<HTMLDivElement>(null);
  const b = s.bookings.find((x) => x.id === id);
  const item = b && s.items.find((i) => i.id === b.itemId);
  const msgs = s.threads[id] ?? [];
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs.length]);
  if (!b || !item)
    return (
      <Shell>
        <TopBar title="Message" />
      </Shell>
    );
  const otherId = item.ownerId === "me" ? b.borrowerId : item.ownerId;
  const other = userOf(otherId);
  const send = (value = text) => {
    if (!value.trim()) return;
    actions.send(id, value.trim());
    setText("");
    setTimeout(
      () => actions.send(id, REPLIES[Math.floor(Math.random() * REPLIES.length)] ?? "👍", otherId),
      1200,
    );
  };
  return (
    <Shell nav={false}>
      <TopBar title={other.name} />
      <Link
        to="/booking/$id"
        params={{ id }}
        aria-label={`Pinned item: ${item.title}`}
        className="glass sticky top-[4.25rem] z-10 mx-4 flex items-center gap-3 rounded-2xl border p-3"
      >
        <Img src={item.image} alt="" className="size-12 rounded-xl" />
        <div className="flex-1">
          <p className="text-sm font-semibold">{item.title}</p>
          <p className="text-xs text-muted-foreground">
            {fmtShort(b.start)} – {fmtShort(b.end)}
          </p>
        </div>
        <StatusBadge status={b.status} />
      </Link>
      <div className="min-h-[50vh] space-y-2 p-4">
        {msgs.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">
            Say hi and agree on a handover spot.
          </p>
        )}
        {msgs.map((m) => (
          <div
            key={m.id}
            className={cn(
              "max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm",
              m.from === "me"
                ? "ml-auto bg-message-own text-message-own-foreground"
                : "border bg-raised",
            )}
          >
            {m.text}
            {ready && (
              <p
                className={cn(
                  "mt-1 text-right text-xs",
                  m.from === "me" ? "text-message-own-foreground" : "text-muted-foreground",
                )}
              >
                {new Date(m.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
              </p>
            )}
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="sticky bottom-0 space-y-2 border-t bg-card p-3">
        <div className="no-scrollbar flex gap-2 overflow-x-auto" aria-label="Quick replies">
          {["Is it available?", "Can we meet at…?", "On my way"].map((reply) => (
            <button
              key={reply}
              type="button"
              onClick={() => (reply.endsWith("…?") ? setText("Can we meet at ") : send(reply))}
              className="min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium"
            >
              {reply}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Type a message…"
            className="flex-1 rounded-full border bg-card px-4 text-sm outline-none focus:border-primary"
          />
          <button
            onClick={() => send()}
            className="grid size-11 place-items-center rounded-full bg-linear-to-br from-primary to-primary-dark text-primary-foreground shadow-float"
            aria-label="Send"
          >
            <Send className="size-4" />
          </button>
        </div>
      </div>
    </Shell>
  );
}
