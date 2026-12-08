import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { Empty, Shell, TopBar } from "@/components/loopin";
import { actions, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — Loopin" },
      { name: "description", content: "Requests, approvals, reminders and offers." },
      { property: "og:title", content: "Notifications — Loopin" },
      { property: "og:description", content: "Requests, approvals, reminders and offers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Notifs,
});

function Notifs() {
  const s = useStore();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  useEffect(() => {
    const t = setTimeout(actions.readAll, 1500);
    return () => clearTimeout(t);
  }, []);
  return (
    <Shell>
      <TopBar title="Notifications" />
      <div className="space-y-2 px-4">
        {s.notifs.length === 0 && (
          <Empty title="All caught up" text="We'll let you know about requests and reminders." />
        )}
        {s.notifs.map((n) => (
          <button
            key={n.id}
            onClick={() => router.history.push(n.to)}
            className={cn(
              "glass flex w-full text-left items-start gap-3 rounded-2xl border p-3",
              !n.read && "border-primary/40 bg-secondary/50",
            )}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-primary">
              <Bell className="size-4" />
            </span>
            <div className="flex-1">
              <p className="text-sm font-medium">{n.text}</p>
              {ready && (
                <p className="text-xs text-muted-foreground">
                  {new Date(n.at).toLocaleString("en-IN", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              )}
            </div>
            {!n.read && <span className="mt-1 size-2.5 rounded-full bg-primary" />}
          </button>
        ))}
      </div>
    </Shell>
  );
}
