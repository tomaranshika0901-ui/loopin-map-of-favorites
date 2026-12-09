import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  BadgeCheck,
  CalendarDays,
  Check,
  ChevronRight,
  Heart,
  HelpCircle,
  Lock,
  Monitor,
  Moon,
  Pencil,
  Phone,
  RotateCcw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DigiLockerDialog, ProfileFormFields } from "@/components/AccountDialogs";
import { BookingRow, Img, ItemCard, Rating, Section, Shell, UserAvatar } from "@/components/loopin";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_NEIGHBOURHOOD, formatDisplayArea, formatMemberSince } from "@/lib/account";
import { actions, userOf, useStore } from "@/lib/store";
import { useTheme, type ThemePreference } from "@/lib/theme";
import { cn } from "@/lib/utils";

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

const THEME_OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  label: string;
  description: string;
  icon: typeof Sun;
}> = [
  {
    value: "light",
    label: "Light Mode",
    description: "Always use the light appearance.",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Dark Mode",
    description: "Always use the dark appearance.",
    icon: Moon,
  },
  {
    value: "system",
    label: "System Default",
    description: "Automatically follow your device settings.",
    icon: Monitor,
  },
];

function Profile() {
  const s = useStore();
  const nav = useNavigate();
  const me = userOf("me");
  const { preference, setPreference } = useTheme();
  const [alerts, setAlerts] = useState(true);
  const [hideDist, setHideDist] = useState(false);
  const [list, setList] = useState<"Borrowed" | "Lent" | "Saved" | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const activeTheme =
    THEME_OPTIONS.find((option) => option.value === preference) ?? THEME_OPTIONS[2]!;

  const saved = s.items.filter((i) => s.wishlist.includes(i.id));
  const listings = s.items.filter((i) => i.ownerId === "me");
  const borrowed = s.bookings.filter((b) => b.borrowerId === "me");
  const lent = s.bookings.filter((b) => s.items.find((i) => i.id === b.itemId)?.ownerId === "me");
  const areaLabel = formatDisplayArea(me.area);
  const memberSince = formatMemberSince(me.joinedAt ?? Date.now());

  return (
    <Shell>
      <div className="flex flex-col items-center px-4 pt-8 text-center">
        <UserAvatar
          src={me.avatar}
          name={me.name || "Loopin"}
          className="size-24 border-4 border-card shadow-card"
          textClassName="text-2xl"
        />
        <p className="mt-3 flex items-center gap-1.5 text-xl font-bold">
          {me.name || "Loopin Member"}
          {me.verified && <BadgeCheck className="size-5 text-primary" aria-label="ID verified" />}
        </p>
        {me.username && <p className="text-sm font-medium text-primary">@{me.username}</p>}
        <p className="mt-0.5 text-sm text-muted-foreground">
          {areaLabel} · {me.verified ? "ID verified" : "ID not verified"}
        </p>
        <div className="mt-1.5">
          {me.reviews > 0 && me.rating > 0 ? (
            <Rating value={me.rating} count={me.reviews} />
          ) : (
            <span className="inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
              New member
            </span>
          )}
        </div>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => setEditOpen(true)}>
          <Pencil className="size-3.5" />
          Edit profile
        </Button>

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
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2">
              {me.verified ? (
                <>
                  <ShieldCheck className="size-5 text-success" />
                  <span>ID verified</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="size-5 text-warning" />
                  <span className="text-muted-foreground">ID not verified</span>
                </>
              )}
            </p>
            {!me.verified && (
              <Button size="sm" variant="outline" onClick={() => setVerifyOpen(true)}>
                Verify now
              </Button>
            )}
          </div>
          <p className="flex items-center gap-2 text-muted-foreground">
            <Phone className="size-5" />
            {me.phoneVerified && me.phone ? `Phone verified (${me.phone})` : "Phone not verified"}
          </p>
          <p className="flex items-center gap-2 text-muted-foreground">
            <CalendarDays className="size-5" />
            Member since {memberSince}
          </p>
          {me.upiId && (
            <p className="flex items-center gap-2 text-muted-foreground">
              <Wallet className="size-5" />
              UPI saved ({me.upiId})
            </p>
          )}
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
          <RowLink
            icon={activeTheme.icon}
            label="Appearance"
            value={activeTheme.label}
            onClick={() => setThemeOpen(true)}
          />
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
          <RowLink icon={Settings} label="Account settings" onClick={() => setEditOpen(true)} />
          <RowLink icon={RotateCcw} label="Reset demo data" onClick={() => setResetOpen(true)} />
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

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[88vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto">
          <DialogHeader className="pr-10 text-left">
            <DialogTitle>Edit profile</DialogTitle>
            <DialogDescription>Update how neighbours see you on Loopin.</DialogDescription>
          </DialogHeader>
          <ProfileFormFields
            initial={{
              name: me.name,
              username: me.username ?? "",
              area: me.area || DEFAULT_NEIGHBOURHOOD,
              avatar: me.avatar,
            }}
            currentUsername={me.username}
            submitLabel="Save profile"
            onCancel={() => setEditOpen(false)}
            onSubmit={(values) => {
              actions.updateProfile(values);
              setEditOpen(false);
              toast.success("Profile updated");
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={themeOpen} onOpenChange={setThemeOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md">
          <DialogHeader className="pr-10 text-left">
            <DialogTitle>Appearance</DialogTitle>
            <DialogDescription>Choose how Loopin looks on this device.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2.5" role="radiogroup" aria-label="Appearance">
            {THEME_OPTIONS.map((option) => {
              const Icon = option.icon;
              const selected = preference === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setPreference(option.value)}
                  className={cn(
                    "flex w-full items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-colors",
                    selected
                      ? "border-primary bg-primary/10 ring-1 ring-primary"
                      : "bg-card hover:bg-secondary/70",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-xl",
                      selected
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-foreground",
                    )}
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-foreground">
                      {option.label}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {option.description}
                    </span>
                  </span>
                  {selected && (
                    <Check className="size-5 shrink-0 text-primary" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      <DigiLockerDialog
        open={verifyOpen}
        onOpenChange={setVerifyOpen}
        onVerified={() => actions.verifyId()}
      />

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Reset demo data?</AlertDialogTitle>
            <AlertDialogDescription>
              This clears your account, onboarding progress, UPI ID, and verification status, then
              restarts the welcome slides.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid grid-cols-2 gap-2">
            <AlertDialogCancel className="mt-0">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                actions.resetDemo();
                setResetOpen(false);
                toast.success("Demo data reset");
                void nav({ to: "/onboarding", replace: true });
              }}
            >
              Reset
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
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
  value,
  onClick,
}: {
  icon: typeof Heart;
  label: string;
  value?: string;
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
      {value && <span className="text-xs font-medium text-muted-foreground">{value}</span>}
      <ChevronRight className="size-4 text-muted-foreground" />
    </Button>
  );
}
