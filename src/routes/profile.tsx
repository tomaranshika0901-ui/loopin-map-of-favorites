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
  Phone,
  CalendarDays,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ItemCard, Rating, Section, Shell, Img, BookingRow } from "@/components/loopin";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { actions, userOf, useStore } from "@/lib/store";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile — Loopin" },
      {
        name: "description",
        content: "Your trust details, borrowings, lending, saved items and listings.",
      },
      { property: "og:title", content: "Profile — Loopin" },
      {
        property: "og:description",
        content: "Your trust details, borrowings, lending, saved items and listings.",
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
  const [list, setList] = useState<"Borrowed" | "Lent" | "Saved" | null>(null);
  const saved = s.items.filter((i) => s.wishlist.includes(i.id));
  const listings = s.items.filter((i) => i.ownerId === "me");
  const borrowed = s.bookings.filter((b) => b.borrowerId === "me");
  const lent = s.bookings.filter((b) => s.items.find((i) => i.id === b.itemId)?.ownerId === "me");
  return (
    <Shell>
      <div className="flex flex-col items-center px-4 pt-8 text-center">
        <Img
          src={me.avatar}
          alt={me.name}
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
          {(
            [
              ["Borrowed", borrowed.length],
              ["Lent", lent.length],
              ["Saved", saved.length],
            ] as const
          ).map(([l, v]) => (
            <Button
              key={l}
              variant="secondary"
              className="h-auto flex-col gap-1 rounded-2xl p-3"
              onClick={() => setList(l)}
              aria-label={`${l}: ${v}, open list`}
            >
              <span className="text-xl font-bold text-foreground">{v}</span>
              <span className="text-xs text-secondary-foreground">{l}</span>
            </Button>
          ))}
        </div>
      </div>
      <Section title="Trust">
        <div className="space-y-3 text-sm">
          <p className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-success" />
            {me.verified ? "ID verified" : "ID not verified"}
          </p>
          <p className="flex items-center gap-2 text-muted-foreground">
            <Phone className="size-5" />
            Phone not verified
          </p>
          <p className="flex items-center gap-2 text-muted-foreground">
            <CalendarDays className="size-5" />
            Member since Dec 2026
          </p>
        </div>
      </Section>
      {listings.length > 0 && (
        <Section title="My listings">
          <div className="space-y-3">
            {listings.map((item) => (
              <div key={item.id} className="glass flex items-center gap-3 rounded-2xl border p-3">
                <Img
                  src={item.image}
                  alt={item.title}
                  category={item.category}
                  className="size-16 shrink-0 rounded-xl"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-sm font-semibold">{item.title}</p>
                  <span
                    className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${item.paused ? "bg-warning-soft text-warning" : "bg-success-soft text-success"}`}
                  >
                    {item.paused ? "Paused" : "Live"}
                  </span>
                </div>
                <Button asChild variant="link" size="sm">
                  <Link to="/item/$id" params={{ id: item.id }}>
                    Manage
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        </Section>
      )}
      {saved.length > 0 && (
        <Section title="Saved items">
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
            {saved.map((i) => (
              <ItemCard key={i.id} item={i} />
            ))}
          </div>
        </Section>
      )}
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
      <Dialog
        open={list !== null}
        onOpenChange={(open) => {
          if (!open) setList(null);
        }}
      >
        <DialogContent className="max-h-[85vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto">
          <DialogHeader className="pr-10 text-left">
            <DialogTitle>
              {list === "Saved" ? "Saved items" : `${list ?? "Your"} items`}
            </DialogTitle>
            <DialogDescription>
              {list === "Saved"
                ? "Items you saved."
                : "All matching bookings, including past exchanges."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {list === "Saved"
              ? saved.map((item) => <ItemCard key={item.id} item={item} wide />)
              : (list === "Borrowed" ? borrowed : lent).map((b) => <BookingRow key={b.id} b={b} />)}
            {(list === "Saved"
              ? saved.length
              : list === "Borrowed"
                ? borrowed.length
                : lent.length) === 0 && (
              <Button asChild variant="outline">
                <Link to={list === "Lent" ? "/list-item" : "/"}>
                  {list === "Lent" ? "List an item" : "Explore"}
                </Link>
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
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
    <Button
      variant="ghost"
      onClick={onClick}
      className="h-auto w-full justify-start whitespace-normal rounded-none p-4 text-left font-normal"
    >
      <Icon className="size-5 text-primary" />
      <span className="flex-1 text-sm">{label}</span>
      <ChevronRight className="size-4 text-muted-foreground" />
    </Button>
  );
}
