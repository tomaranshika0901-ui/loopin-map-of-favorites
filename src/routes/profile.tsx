import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BadgeCheck,
  ChevronRight,
  Heart,
  HelpCircle,
  Lock,
  RotateCcw,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ItemCard, Rating, Section, Shell, Empty } from "@/components/loopin";
import { Switch } from "@/components/ui/switch";
import { actions, userOf, useStore } from "@/lib/store";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile — Loopin" },
      { name: "description", content: "Your verification, reviews, saved items and settings." },
      { property: "og:title", content: "Profile — Loopin" },
      {
        property: "og:description",
        content: "Your verification, reviews, saved items and settings.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Profile,
});

function Profile() {
  const s = useStore();
  const me = userOf("me");
  const [alerts, setAlerts] = useState(true);
  const [hideDist, setHideDist] = useState(false);
  const saved = s.items.filter((i) => s.wishlist.includes(i.id));
  const borrowed = s.bookings.filter((b) => b.borrowerId === "me").length;
  const lent = s.bookings.filter(
    (b) => s.items.find((i) => i.id === b.itemId)?.ownerId === "me",
  ).length;
  return (
    <Shell>
      <div className="flex flex-col items-center px-4 pt-8 text-center">
        <img
          src={me.avatar}
          alt=""
          className="size-24 rounded-full border-4 border-card shadow-card"
        />
        <p className="mt-3 flex items-center gap-1 text-xl font-bold">
          {me.name}
          <BadgeCheck className="size-5 text-primary" />
        </p>
        <p className="text-sm text-muted-foreground">{me.area}, Delhi · ID verified</p>
        <div className="mt-1">
          <Rating value={me.rating} count={me.reviews} />
        </div>
        <div className="mt-4 grid w-full grid-cols-3 gap-2">
          {[
            ["Borrowed", borrowed],
            ["Lent", lent],
            ["Saved", saved.length],
          ].map(([l, v]) => (
            <div key={l} className="rounded-2xl bg-secondary p-3">
              <p className="text-xl font-bold">{v}</p>
              <p className="text-xs text-secondary-foreground">{l}</p>
            </div>
          ))}
        </div>
      </div>
      <Section title="Saved items">
        {saved.length ? (
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
            {saved.map((i) => (
              <ItemCard key={i.id} item={i} />
            ))}
          </div>
        ) : (
          <Empty title="No saved items" text="Tap the heart on any item to save it." />
        )}
      </Section>
      <Section title="Settings & privacy">
        <div className="divide-y rounded-2xl border glass">
          <Toggle icon={Heart} label="Nearby availability alerts" on={alerts} set={setAlerts} />
          <Toggle icon={Lock} label="Hide my exact distance" on={hideDist} set={setHideDist} />
          <RowLink
            icon={ShieldCheck}
            label="Help & safety centre"
            onClick={() =>
              toast(
                "Meet in public, check items before collecting, and report issues from any booking.",
              )
            }
          />
          <RowLink
            icon={HelpCircle}
            label="Deposit, cancellation & late-return policy"
            onClick={() =>
              toast(
                "Free cancellation until 24 h before pickup. Deposits refunded within 48 h of return.",
              )
            }
          />
          <RowLink
            icon={Settings}
            label="Account settings"
            onClick={() => toast("Account settings coming soon")}
          />
          <RowLink
            icon={RotateCcw}
            label="Reset demo data"
            onClick={() => {
              actions.reset();
              toast.success("Demo data reset");
            }}
          />
        </div>
        <Link to="/messages" className="block text-center text-sm font-semibold text-primary">
          Open messages
        </Link>
      </Section>
    </Shell>
  );
}
function Toggle({
  icon: Icon,
  label,
  on,
  set,
}: {
  icon: typeof Heart;
  label: string;
  on: boolean;
  set: (v: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 items-center gap-3 p-4">
      <Icon className="size-5 text-primary" />
      <span className="flex-1 text-sm">{label}</span>
      <Switch checked={on} onCheckedChange={set} aria-label={label} />
    </label>
  );
}
function RowLink({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Heart;
  label: string;
  onClick: () => void;
}) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 p-4 text-left">
      <Icon className="size-5 text-primary" />
      <span className="flex-1 text-sm">{label}</span>
      <ChevronRight className="size-4 text-muted-foreground" />
    </button>
  );
}
