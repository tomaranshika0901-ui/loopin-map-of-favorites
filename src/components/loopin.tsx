import { Link, useRouter } from "@tanstack/react-router";
import {
  Bell,
  ChevronLeft,
  Compass,
  Heart,
  MapPin,
  MessageCircle,
  Plus,
  Star,
  User as UserIcon,
  ClipboardList,
  PackageOpen,
  Wrench,
  Camera,
  Tent,
  House,
  Luggage,
  Bike,
  Palette,
  PartyPopper,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  actions,
  STATUS_LABEL,
  userOf,
  useStore,
  type Booking,
  type BookingStatus,
  type Item,
  type Category,
} from "@/lib/store";
import { DISTANCE_OPTIONS, formatDistance } from "@/lib/filters";
import { getInitials } from "@/lib/account";
import { fmtCompactRange, inr } from "@/lib/logic";
import { cn } from "@/lib/utils";

export function Shell({ children, nav = true }: { children: ReactNode; nav?: boolean }) {
  useStore();
  return (
    <div className="min-h-screen">
      <div className="relative mx-auto min-h-screen max-w-md bg-transparent pb-[calc(var(--bottom-nav-height)+24px)] shadow-card">
        {children}
        {nav && <BottomNav />}
      </div>
    </div>
  );
}

function BottomNav() {
  const [open, setOpen] = useState(false);
  const tab =
    "relative flex flex-1 flex-col items-center gap-1 py-1 text-xs font-medium text-muted-foreground";
  const active = { className: "nav-active" };
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-background/70 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="glass absolute bottom-28 left-1/2 w-[min(92vw,26rem)] -translate-x-1/2 space-y-2 rounded-3xl border p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="px-1 pb-1 text-sm font-semibold">What would you like to do?</p>
            <Link
              to="/list-item"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-2xl bg-secondary/90 p-4"
            >
              <PackageOpen className="size-6 text-primary" />
              <div>
                <p className="font-semibold">List an item</p>
                <p className="text-xs text-muted-foreground">Lend or rent something you own</p>
              </div>
            </Link>
            <Link
              to="/post-request"
              onClick={() => setOpen(false)}
              className="glass flex items-center gap-3 rounded-2xl border p-4"
            >
              <MessageCircle className="size-6 text-primary" />
              <div>
                <p className="font-semibold">Post what you need</p>
                <p className="text-xs text-muted-foreground">Let neighbours offer their items</p>
              </div>
            </Link>
          </div>
        </div>
      )}
      <nav className="glass fixed bottom-4 left-1/2 z-30 flex w-[calc(100%_-_2rem)] max-w-[26rem] -translate-x-1/2 items-end justify-around rounded-[28px] border px-3 pb-1 pt-1 shadow-float">
        <Link to="/" className={tab} activeProps={active} activeOptions={{ exact: true }}>
          <Compass className="size-6" />
          Explore
        </Link>
        <Link to="/map" className={tab} activeProps={active}>
          <MapPin className="size-6" />
          Map
        </Link>
        <button onClick={() => setOpen(true)} className={cn(tab, "-mt-6")} aria-label="Create">
          <span className="grid size-14 place-items-center rounded-full bg-linear-to-br from-primary to-primary-dark text-primary-foreground shadow-float">
            <Plus className="size-7" />
          </span>
          Create
        </button>
        <Link to="/activity" className={tab} activeProps={active}>
          <ClipboardList className="size-6" />
          Activity
        </Link>
        <Link to="/profile" className={tab} activeProps={active}>
          <UserIcon className="size-6" />
          Profile
        </Link>
      </nav>
    </>
  );
}

export function TopBar({ title, right }: { title: string; right?: ReactNode }) {
  const router = useRouter();
  return (
    <header className="glass sticky top-0 z-20 flex items-center gap-2 border-b px-4 py-3">
      <button
        onClick={() => router.history.back()}
        className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted"
        aria-label="Back"
      >
        <ChevronLeft className="size-5" />
      </button>
      <h1 className="flex-1 truncate text-lg font-bold">{title}</h1>
      {right}
    </header>
  );
}

export function NotifBell() {
  const s = useStore();
  const unread = s.notifs.filter((n) => !n.read).length;
  return (
    <Link
      to="/notifications"
      className="relative grid size-11 place-items-center rounded-full hover:bg-muted"
      aria-label="Notifications"
    >
      <Bell className="size-6" />
      {unread > 0 && (
        <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-destructive ring-2 ring-background" />
      )}
    </Link>
  );
}

const CATEGORY_ICONS = {
  Tools: Wrench,
  Electronics: Camera,
  Outdoor: Tent,
  Home: House,
  Travel: Luggage,
  Sports: Bike,
  Hobbies: Palette,
  Events: PartyPopper,
} satisfies Record<Category, typeof PackageOpen>;

export function Img({
  src,
  alt,
  className,
  category,
}: {
  src: string;
  alt: string;
  className?: string;
  category?: Category;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const Icon = category ? CATEGORY_ICONS[category] : PackageOpen;
  if (!src || failedSrc === src)
    return (
      <div
        role="img"
        aria-label={`${alt || category || "Item"} — photo unavailable`}
        className={cn("grid place-items-center bg-secondary text-primary", className)}
      >
        <Icon className="size-8" aria-hidden="true" />
      </div>
    );
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={cn("object-cover", className)}
    />
  );
}

export function UserAvatar({
  src,
  name,
  className,
  textClassName,
}: {
  src?: string | undefined;
  name: string;
  className?: string;
  textClassName?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const initials = getInitials(name);
  if (!src || failedSrc === src) {
    return (
      <span
        role="img"
        aria-label={name || "User"}
        className={cn(
          "inline-grid shrink-0 place-items-center rounded-full bg-primary font-bold text-primary-foreground select-none",
          className,
        )}
      >
        <span className={cn("text-xs leading-none", textClassName)}>{initials}</span>
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={name || "User"}
      onError={() => setFailedSrc(src)}
      className={cn("shrink-0 rounded-full object-cover", className)}
    />
  );
}

export function PriceTag({ price, className }: { price: number; className?: string }) {
  return (
    <span
      className={cn(
        "rounded-full bg-linear-to-br from-primary to-primary-dark px-3 py-1 text-sm font-bold text-primary-foreground",
        className,
      )}
    >
      {price === 0 ? "Free" : `${inr(price)} / day`}
    </span>
  );
}

export function Rating({ value, count }: { value: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium">
      <Star className="size-3.5 fill-star text-star" />
      {value ? value.toFixed(1) : "New"}
      {count !== undefined && <span className="text-muted-foreground">({count})</span>}
    </span>
  );
}

export function WishButton({ id, className }: { id: string; className?: string }) {
  const s = useStore();
  const on = s.wishlist.includes(id);
  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        actions.toggleWish(id);
      }}
      aria-label="Save"
      className={cn(
        "grid size-11 place-items-center rounded-full bg-card/95 shadow-card",
        className,
      )}
    >
      <Heart
        className={cn("size-4", on ? "fill-destructive text-destructive" : "text-foreground")}
      />
    </button>
  );
}

export function ItemCard({ item, wide }: { item: Item; wide?: boolean }) {
  const owner = userOf(item.ownerId);
  return (
    <Link
      to="/item/$id"
      params={{ id: item.id }}
      className={cn(
        "glass block shrink-0 overflow-hidden rounded-2xl border",
        wide ? "w-full" : "w-44",
      )}
    >
      <div className="relative aspect-[4/3]">
        <Img src={item.image} alt={item.title} category={item.category} className="size-full" />
        {item.ownerId !== "me" && <WishButton id={item.id} className="absolute right-2 top-2" />}
        <PriceTag price={item.price} className="absolute bottom-2 left-2" />
      </div>
      <div className="space-y-1.5 p-3">
        <p className="line-clamp-1 text-sm font-semibold">{item.title}</p>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" />
            {item.distance ? `${item.distance} km` : "Your item"}
          </span>
          <Rating value={item.rating} />
        </div>
        {owner && (
          <div className="flex items-center gap-1.5 text-xs">
            <UserAvatar
              src={owner.avatar}
              name={owner.name}
              className="size-5"
              textClassName="text-[9px]"
            />
            <span className="truncate">{owner.name}</span>
          </div>
        )}
      </div>
    </Link>
  );
}

const STATUS_STYLE: Record<BookingStatus, string> = {
  pending: "bg-warning-soft text-warning",
  confirmed: "bg-success-soft text-success",
  in_use: "bg-success-soft text-success",
  returned: "bg-secondary text-secondary-foreground",
  completed: "bg-muted text-muted-foreground",
  declined: "bg-danger-soft text-destructive",
  cancelled: "bg-danger-soft text-destructive",
};
export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
        STATUS_STYLE[status],
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

export function BookingRow({ b }: { b: Booking }) {
  const s = useStore();
  const item = s.items.find((i) => i.id === b.itemId);
  if (!item) return null;
  const other = userOf(b.borrowerId === "me" ? item.ownerId : b.borrowerId);
  return (
    <Link
      to="/booking/$id"
      params={{ id: b.id }}
      className="glass flex gap-3 rounded-2xl border p-3"
    >
      <Img
        src={item.image}
        alt={item.title}
        category={item.category}
        className="size-16 rounded-xl"
      />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="truncate text-sm font-semibold">{item.title}</p>
        <p className="text-xs text-muted-foreground">
          {b.borrowerId === "me" ? "From" : "To"} {other?.name} · {fmtCompactRange(b.start, b.end)}
        </p>
        <StatusBadge status={b.status} />
      </div>
    </Link>
  );
}

export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 px-4 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Empty({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="py-6 text-center">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block space-y-1.5">
    <span className="text-sm font-medium">{label}</span>
    {children}
  </label>
);
export const inputCls =
  "min-h-11 w-full rounded-[14px] border bg-card px-3.5 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/25";

export function DistanceChips({
  value,
  onChange,
}: {
  value: number;
  onChange: (distance: number) => void;
}) {
  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto" aria-label="Distance">
      {DISTANCE_OPTIONS.map((distance) => (
        <button
          key={distance}
          type="button"
          onClick={() => onChange(distance)}
          aria-pressed={value === distance}
          className={cn(
            "glass min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium",
            value === distance && "border-primary bg-primary text-primary-foreground",
          )}
        >
          {formatDistance(distance)}
        </button>
      ))}
    </div>
  );
}
