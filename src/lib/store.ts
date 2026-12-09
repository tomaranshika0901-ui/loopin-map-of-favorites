import { useEffect, useState, useSyncExternalStore } from "react";
import {
  addDays,
  rangeDates,
  rangeIsFree,
  rangesOverlap,
  RESERVING,
  todayISO,
  priceBreakdown,
} from "./logic";
import {
  bothReturned,
  depositOnHold,
  emptyJourney,
  transitionJourney,
  type BookingJourney,
  type JourneyEvent,
  type JourneyPanel,
} from "./booking-journey";
import { DEFAULT_NEIGHBOURHOOD } from "./account";

export type Category =
  "Tools" | "Electronics" | "Outdoor" | "Home" | "Travel" | "Sports" | "Hobbies" | "Events";
export const CATEGORIES: Category[] = [
  "Tools",
  "Electronics",
  "Outdoor",
  "Home",
  "Travel",
  "Sports",
  "Hobbies",
  "Events",
];

export type User = {
  id: string;
  name: string;
  username?: string;
  avatar: string;
  phone?: string;
  phoneVerified?: boolean;
  rating: number;
  reviews: number;
  verified: boolean;
  area: string;
  joinedAt?: number;
  upiId?: string;
};

export type OnboardingStep = "intro" | "phone" | "profile" | "verify";
export type OnboardingProgress = {
  completed: boolean;
  step: OnboardingStep;
  slide: number;
};

export type Item = {
  id: string;
  title: string;
  category: Category;
  image: string;
  description: string;
  condition: string;
  price: number;
  deposit: number;
  ownerId: string;
  distance: number;
  rating: number;
  reviews: number;
  accessories: string[];
  area: string;
  x: number;
  y: number;
  blocked: string[];
  paused?: boolean;
  pickup: string;
  minDays: number;
  maxDays: number;
  images?: string[];
};
export type BookingStatus =
  "pending" | "confirmed" | "declined" | "cancelled" | "in_use" | "returned" | "completed";
export type Booking = {
  id: string;
  itemId: string;
  borrowerId: string;
  start: string;
  end: string;
  pickupTime: string;
  returnTime: string;
  status: BookingStatus;
  total: number;
  createdAt: number;
  code: string;
  extension?: { end: string; status: "pending" | "approved" | "declined" };
  review?: { rating: number; text: string };
  meetPoint?: string;
  journey?: BookingJourney;
};
export type Msg = { id: string; from: string; text: string; at: number };
export type Offer = { id: string; itemId: string; ownerId: string; note: string };
export type LookReq = {
  id: string;
  userId: string;
  title: string;
  category: Category;
  start: string;
  end: string;
  area: string;
  maxKm: number;
  pref: "Free" | "Paid" | "Either";
  budget?: number | undefined;
  status: "open" | "offers" | "matched" | "closed" | "expired";
  offers: Offer[];
  createdAt: number;
};
export type Notif = { id: string; text: string; to: string; at: number; read: boolean };

export const ME = "me";

const NEIGHBOURS: Record<string, User> = {
  rohan: {
    id: "rohan",
    name: "Rohan S.",
    username: "rohan_s",
    avatar: "",
    rating: 4.8,
    reviews: 24,
    verified: true,
    area: "Green Park",
  },
  neha: {
    id: "neha",
    name: "Neha K.",
    username: "neha_k",
    avatar: "",
    rating: 4.7,
    reviews: 18,
    verified: true,
    area: "Hauz Khas",
  },
  arjun: {
    id: "arjun",
    name: "Arjun M.",
    username: "arjun_m",
    avatar: "",
    rating: 4.9,
    reviews: 31,
    verified: true,
    area: "Saket",
  },
  priya: {
    id: "priya",
    name: "Priya R.",
    username: "priya_r",
    avatar: "",
    rating: 4.6,
    reviews: 9,
    verified: true,
    area: "Malviya Nagar",
  },
  kabir: {
    id: "kabir",
    name: "Kabir D.",
    username: "kabir_d",
    avatar: "",
    rating: 4.5,
    reviews: 7,
    verified: true,
    area: "SDA",
  },
};

const u = (id: string) => `https://images.unsplash.com/photo-${id}?w=600&q=70&auto=format&fit=crop`;
const T = todayISO();

function seedNeighbourItems(): Item[] {
  const base = {
    blocked: [] as string[],
    pickup: "Pickup near owner's area. Exact spot shared after approval.",
    minDays: 1,
    maxDays: 14,
  };
  return [
    {
      ...base,
      id: "canon",
      title: "Canon EOS 200D",
      category: "Electronics",
      image: u("1516035069371-29a1b244cc32"),
      description:
        "24MP DSLR, great for travel and portraits. Lightly used, sensor cleaned recently.",
      condition: "Like new",
      price: 300,
      deposit: 2000,
      ownerId: "rohan",
      distance: 1.2,
      rating: 4.8,
      reviews: 24,
      accessories: ["18–55mm lens", "Battery + charger", "32GB SD card", "Camera bag"],
      area: "Green Park",
      x: 42,
      y: 30,
      images: [u("1510127034890-ba27508e9f1c"), u("1502920917128-1aa500764cbd")],
      blocked: [addDays(T, 10), addDays(T, 11)],
    },
    {
      ...base,
      id: "tent",
      title: "Camping Tent (3-person)",
      category: "Outdoor",
      image: u("1504280390367-361c6d9f38f4"),
      description: "Waterproof dome tent, sets up in 10 minutes.",
      condition: "Good",
      price: 0,
      deposit: 500,
      ownerId: "neha",
      distance: 2.1,
      rating: 4.7,
      reviews: 15,
      accessories: ["Rain fly", "Pegs", "Carry bag"],
      area: "Hauz Khas",
      x: 22,
      y: 18,
    },
    {
      ...base,
      id: "projector",
      title: "Projector (1080p)",
      category: "Electronics",
      image: u("1478720568477-152d9b164e26"),
      description: "Full HD projector, perfect for movie nights. HDMI + USB.",
      condition: "Very good",
      price: 500,
      deposit: 3000,
      ownerId: "arjun",
      distance: 1.8,
      rating: 4.9,
      reviews: 31,
      accessories: ["HDMI cable", "Remote", "Power cable"],
      area: "Saket",
      x: 78,
      y: 45,
    },
    {
      ...base,
      id: "drill",
      title: "Cordless Drill",
      category: "Tools",
      image: u("1504148455328-c376907d081c"),
      description: "18V drill with two batteries and a bit set.",
      condition: "Good",
      price: 150,
      deposit: 1000,
      ownerId: "kabir",
      distance: 0.8,
      rating: 4.6,
      reviews: 11,
      accessories: ["2 batteries", "Charger", "Bit set"],
      area: "SDA",
      x: 70,
      y: 28,
    },
    {
      ...base,
      id: "suitcase",
      title: "Travel Suitcase (L)",
      category: "Travel",
      image: u("1565026057447-bc90a3dceb87"),
      description: "Large 4-wheel hard-shell suitcase with TSA lock.",
      condition: "Good",
      price: 100,
      deposit: 800,
      ownerId: "neha",
      distance: 2.4,
      rating: 4.5,
      reviews: 6,
      accessories: ["Luggage tag"],
      area: "Hauz Khas",
      x: 26,
      y: 55,
    },
    {
      ...base,
      id: "speaker",
      title: "Party Speaker",
      category: "Events",
      image: u("1608043152269-423dbba4e7e1"),
      description: "Bluetooth speaker with deep bass, 12-hour battery.",
      condition: "Very good",
      price: 250,
      deposit: 1500,
      ownerId: "arjun",
      distance: 3.1,
      rating: 4.8,
      reviews: 19,
      accessories: ["Charging cable", "Aux cable"],
      area: "Saket",
      x: 84,
      y: 66,
    },
    {
      ...base,
      id: "headphones",
      title: "Noise-cancelling Headphones",
      category: "Electronics",
      image: u("1505740420928-5e560c06d30e"),
      description: "Over-ear ANC headphones for travel or focus.",
      condition: "Like new",
      price: 0,
      deposit: 1000,
      ownerId: "rohan",
      distance: 1.5,
      rating: 4.7,
      reviews: 8,
      accessories: ["Case", "USB-C cable"],
      area: "Green Park",
      x: 18,
      y: 72,
    },
    {
      ...base,
      id: "cycle",
      title: "City Bicycle",
      category: "Sports",
      image: u("1485965120184-e220f721d03e"),
      description: "Comfortable 7-speed city bike with lock and helmet.",
      condition: "Good",
      price: 120,
      deposit: 1000,
      ownerId: "kabir",
      distance: 2.7,
      rating: 4.6,
      reviews: 13,
      accessories: ["Lock", "Helmet"],
      area: "SDA",
      x: 64,
      y: 70,
    },
  ] as Item[];
}

export type State = {
  user: User;
  onboarding: OnboardingProgress;
  items: Item[];
  bookings: Booking[];
  threads: Record<string, Msg[]>;
  requests: LookReq[];
  notifs: Notif[];
  wishlist: string[];
  recent: string[];
};

const code = () => String(Math.floor(1000 + Math.random() * 9000));
const id = (p: string) => `${p}_${Math.random().toString(36).slice(2, 8)}`;

function freshUser(): User {
  return {
    id: ME,
    name: "",
    username: "",
    avatar: "",
    phone: "",
    phoneVerified: false,
    rating: 0,
    reviews: 0,
    verified: false,
    area: DEFAULT_NEIGHBOURHOOD,
    joinedAt: Date.now(),
  };
}

export function createFreshState(): State {
  return {
    user: freshUser(),
    onboarding: { completed: false, step: "intro", slide: 0 },
    items: seedNeighbourItems(),
    bookings: [],
    threads: {},
    requests: [
      {
        id: "r2",
        userId: "neha",
        title: "Board games for a party",
        category: "Events",
        start: addDays(T, 3),
        end: addDays(T, 4),
        area: "Hauz Khas",
        maxKm: 2,
        pref: "Free",
        status: "open",
        createdAt: Date.now() - 864e5,
        offers: [],
      },
      {
        id: "r3",
        userId: "arjun",
        title: "Tripod for a shoot",
        category: "Electronics",
        start: addDays(T, 5),
        end: addDays(T, 5),
        area: "Saket",
        maxKm: 5,
        pref: "Paid",
        budget: 200,
        status: "open",
        createdAt: Date.now() - 3e6,
        offers: [],
      },
    ],
    notifs: [],
    wishlist: [],
    recent: [],
  };
}

/** Seeded booking-journey fixture (used by tests and demo booking flows). */
function seed(): State {
  const items: Item[] = [
    ...seedNeighbourItems(),
    {
      id: "sewing",
      title: "Sewing Machine",
      category: "Hobbies",
      image: u("1597484661643-2f5fef640dd1"),
      description: "Electric sewing machine, 12 stitch patterns. Ideal for beginners.",
      condition: "Very good",
      price: 200,
      deposit: 1500,
      ownerId: "me",
      distance: 0,
      rating: 4.9,
      reviews: 5,
      accessories: ["Foot pedal", "Bobbins", "Needle pack"],
      area: "Green Park",
      x: 50,
      y: 50,
      blocked: [],
      pickup: "Pickup near owner's area. Exact spot shared after approval.",
      minDays: 1,
      maxDays: 14,
    },
  ];
  const canon = items[0]!;
  const b1Start = addDays(T, 4),
    b1End = addDays(T, 7);
  return {
    user: {
      id: ME,
      name: "Demo Member",
      username: "demo_member",
      avatar: "",
      phone: "+91 9876543210",
      phoneVerified: true,
      rating: 4.9,
      reviews: 12,
      verified: true,
      area: DEFAULT_NEIGHBOURHOOD,
      joinedAt: Date.now(),
      upiId: "demo@upi",
    },
    onboarding: { completed: true, step: "verify", slide: 2 },
    items,
    bookings: [
      {
        id: "b1",
        itemId: "canon",
        borrowerId: "me",
        start: b1Start,
        end: b1End,
        pickupTime: "10:00",
        returnTime: "10:00",
        status: "confirmed",
        total: priceBreakdown(canon.price, canon.deposit, b1Start, b1End).total,
        createdAt: Date.now() - 864e5,
        code: "4872",
        meetPoint: "Green Park Metro Station, Gate 1",
      },
      {
        id: "b2",
        itemId: "sewing",
        borrowerId: "priya",
        start: addDays(T, 2),
        end: addDays(T, 5),
        pickupTime: "11:00",
        returnTime: "18:00",
        status: "pending",
        total: priceBreakdown(200, 1500, addDays(T, 2), addDays(T, 5)).total,
        createdAt: Date.now() - 36e5,
        code: "2219",
      },
      {
        id: "b3",
        itemId: "drill",
        borrowerId: "me",
        start: addDays(T, -12),
        end: addDays(T, -10),
        pickupTime: "09:00",
        returnTime: "09:00",
        status: "completed",
        total: 1315,
        createdAt: Date.now() - 20 * 864e5,
        code: "9031",
        review: { rating: 5, text: "Worked perfectly, thanks Kabir!" },
      },
    ],
    threads: {
      b1: [
        {
          id: "m1",
          from: "rohan",
          text: "Hi! Thanks for the request. Looking forward to lending you the camera.",
          at: Date.now() - 5e6,
        },
        {
          id: "m2",
          from: "me",
          text: "Thanks Rohan! Is the Green Park metro gate okay for pickup?",
          at: Date.now() - 4.8e6,
        },
        {
          id: "m3",
          from: "rohan",
          text: "Yes, Gate 1 works best. I'll be there at 10 AM. Look for the blue backpack.",
          at: Date.now() - 4.6e6,
        },
      ],
      b2: [
        {
          id: "m4",
          from: "priya",
          text: "Hi, I need the sewing machine for a costume project. Is it available?",
          at: Date.now() - 36e5,
        },
      ],
    },
    requests: [
      {
        id: "r1",
        userId: "me",
        title: "Pressure washer for balcony",
        category: "Tools",
        start: addDays(T, 6),
        end: addDays(T, 7),
        area: "Green Park",
        maxKm: 3,
        pref: "Either",
        budget: 300,
        status: "offers",
        createdAt: Date.now() - 2 * 864e5,
        offers: [
          {
            id: "o1",
            itemId: "drill",
            ownerId: "kabir",
            note: "No pressure washer, but my drill kit has a brush attachment!",
          },
        ],
      },
      {
        id: "r2",
        userId: "neha",
        title: "Board games for a party",
        category: "Events",
        start: addDays(T, 3),
        end: addDays(T, 4),
        area: "Hauz Khas",
        maxKm: 2,
        pref: "Free",
        status: "open",
        createdAt: Date.now() - 864e5,
        offers: [],
      },
      {
        id: "r3",
        userId: "arjun",
        title: "Tripod for a shoot",
        category: "Electronics",
        start: addDays(T, 5),
        end: addDays(T, 5),
        area: "Saket",
        maxKm: 5,
        pref: "Paid",
        budget: 200,
        status: "open",
        createdAt: Date.now() - 3e6,
        offers: [],
      },
    ],
    notifs: [
      {
        id: "n1",
        text: "Priya R. requested your Sewing Machine",
        to: "/booking/b2",
        at: Date.now() - 36e5,
        read: false,
      },
      {
        id: "n2",
        text: "Rohan S. accepted your Canon EOS 200D request",
        to: "/booking/b1",
        at: Date.now() - 864e5,
        read: false,
      },
      {
        id: "n3",
        text: "Kabir D. made an offer on your “Pressure washer” request",
        to: "/requests/r1",
        at: Date.now() - 2e7,
        read: true,
      },
    ],
    wishlist: ["projector"],
    recent: ["drill", "suitcase", "tent"],
  };
}

const KEY = "loopin-state-v1";
const INITIAL = createFreshState();
let state: State = INITIAL;
let hydrated = false;
const listeners = new Set<() => void>();

function persist(next: State) {
  try {
    if (typeof window !== "undefined" && typeof window.localStorage?.setItem === "function") {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    }
  } catch {
    /* ignore storage unavailable / quota errors */
  }
}

const emit = () => {
  persist(state);
  listeners.forEach((l) => l());
};
const set = (fn: (s: State) => State) => {
  state = fn(state);
  emit();
};
const notify = (text: string, to: string) =>
  set((s) => ({
    ...s,
    notifs: [{ id: id("n"), text, to, at: Date.now(), read: false }, ...s.notifs],
  }));

function readPersistedState(): State | null {
  try {
    if (typeof window === "undefined" || typeof window.localStorage?.getItem !== "function") {
      return null;
    }
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<State>;
    const base = createFreshState();
    return {
      ...base,
      ...parsed,
      user: { ...base.user, ...(parsed.user ?? {}) },
      onboarding: { ...base.onboarding, ...(parsed.onboarding ?? {}) },
      items: Array.isArray(parsed.items) ? parsed.items : base.items,
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : base.bookings,
      threads: parsed.threads && typeof parsed.threads === "object" ? parsed.threads : base.threads,
      requests: Array.isArray(parsed.requests) ? parsed.requests : base.requests,
      notifs: Array.isArray(parsed.notifs) ? parsed.notifs : base.notifs,
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : base.wishlist,
      recent: Array.isArray(parsed.recent) ? parsed.recent : base.recent,
    };
  } catch {
    return null;
  }
}

export function useStore() {
  useEffect(() => {
    if (hydrated) return;
    hydrated = true;
    const saved = readPersistedState();
    if (saved) {
      state = saved;
    }
    listeners.forEach((l) => l());
  }, []);
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => INITIAL,
  );
}

export function useStoreHydrated() {
  const [ready, setReady] = useState(hydrated);
  useEffect(() => {
    setReady(true);
  }, []);
  return ready;
}

export const unavailableFor = (s: State, itemId: string, exceptBooking?: string) => {
  const item = s.items.find((i) => i.id === itemId);
  const set = new Set(item?.blocked ?? []);
  s.bookings
    .filter(
      (b) =>
        b.itemId === itemId &&
        b.id !== exceptBooking &&
        (RESERVING as readonly string[]).includes(b.status),
    )
    .forEach((b) =>
      rangeDates(b.start, b.extension?.status === "approved" ? b.extension.end : b.end).forEach(
        (d) => set.add(d),
      ),
    );
  return set;
};
export const pendingFor = (s: State, itemId: string) => {
  const set = new Set<string>();
  s.bookings
    .filter((b) => b.itemId === itemId && b.status === "pending")
    .forEach((b) => rangeDates(b.start, b.end).forEach((d) => set.add(d)));
  return set;
};

const getB = (bid: string) => state.bookings.find((b) => b.id === bid)!;
const getI = (iid: string) => state.items.find((i) => i.id === iid)!;
const patchB = (bid: string, p: Partial<Booking>) =>
  set((s) => ({ ...s, bookings: s.bookings.map((b) => (b.id === bid ? { ...b, ...p } : b)) }));

export const actions = {
  setOnboardingSlide(slide: number) {
    set((s) => ({ ...s, onboarding: { ...s.onboarding, slide } }));
  },
  setOnboardingStep(step: OnboardingStep) {
    set((s) => ({ ...s, onboarding: { ...s.onboarding, step } }));
  },
  completePhoneAuth(phone: string) {
    set((s) => ({
      ...s,
      user: { ...s.user, phone, phoneVerified: true },
      onboarding: { ...s.onboarding, step: "profile" },
    }));
  },
  saveOnboardingProfile(profile: { name: string; username: string; area: string; avatar: string }) {
    set((s) => ({
      ...s,
      user: {
        ...s.user,
        name: profile.name.trim(),
        username: profile.username.trim(),
        area: profile.area.trim() || DEFAULT_NEIGHBOURHOOD,
        avatar: profile.avatar,
        joinedAt: s.user.joinedAt ?? Date.now(),
      },
      onboarding: { ...s.onboarding, step: "verify" },
    }));
  },
  completeOnboarding(verified: boolean) {
    set((s) => ({
      ...s,
      user: { ...s.user, verified },
      onboarding: { ...s.onboarding, completed: true, step: "verify" },
    }));
  },
  updateProfile(patch: Partial<Pick<User, "name" | "username" | "area" | "avatar" | "upiId">>) {
    set((s) => ({
      ...s,
      user: {
        ...s.user,
        ...patch,
      },
    }));
  },
  verifyId() {
    set((s) => ({ ...s, user: { ...s.user, verified: true } }));
  },
  saveUpiId(upiId: string) {
    set((s) => ({ ...s, user: { ...s.user, upiId: upiId.trim() } }));
  },
  resetDemo() {
    try {
      if (typeof window !== "undefined" && typeof window.localStorage?.removeItem === "function") {
        window.localStorage.removeItem(KEY);
      }
    } catch {
      /* ignore */
    }
    state = createFreshState();
    emit();
  },
  journeyEvent(bid: string, event: JourneyEvent) {
    const booking = state.bookings.find((b) => b.id === bid);
    if (!booking) return { error: "Booking not found." };
    if (event.type === "pickup" && booking.status !== "confirmed")
      return { error: "Owner approval is required before pickup." };
    if (event.type === "return" && !["in_use", "returned"].includes(booking.status))
      return { error: "Pick up the item before returning it." };
    const result = transitionJourney(booking.journey ?? emptyJourney(), event);
    if (result.error) return { error: result.error };
    const status =
      event.type === "pickup"
        ? "in_use"
        : event.type === "return" && bothReturned(result.journey)
          ? "returned"
          : event.type === "refund"
            ? "completed"
            : event.type === "report" && booking.status === "completed"
              ? "returned"
              : booking.status;
    patchB(bid, { journey: result.journey, status });
    return {};
  },
  jumpDemo(bid: string, panel: JourneyPanel) {
    if (bid !== "b1") return { error: "These controls are for the demo booking." };
    const booking = state.bookings.find((b) => b.id === bid);
    if (!booking) return { error: "Booking not found." };
    const old = booking.journey ?? emptyJourney();
    if ((panel === "refund" || panel === "rating") && depositOnHold(old))
      return { error: "Deposit is on hold until this is resolved." };
    if (panel === "problem") return {};
    const journey = { ...emptyJourney(), problem: old.problem };
    if (panel === "refund" || panel === "rating") {
      journey.returns = {
        borrower: { confirmed: true, photos: old.returns.borrower.photos },
        owner: { confirmed: true, photos: old.returns.owner.photos },
      };
      journey.refundedAt = todayISO();
    }
    patchB(bid, {
      journey,
      code: "4872",
      status: panel === "pickup" ? "confirmed" : panel === "return" ? "in_use" : "completed",
    });
    return {};
  },
  reset() {
    state = seed();
    emit();
  },
  toggleWish(iid: string) {
    set((s) => ({
      ...s,
      wishlist: s.wishlist.includes(iid)
        ? s.wishlist.filter((x) => x !== iid)
        : [...s.wishlist, iid],
    }));
  },
  viewItem(iid: string) {
    if (state.recent[0] === iid) return;
    set((s) => ({ ...s, recent: [iid, ...s.recent.filter((x) => x !== iid)].slice(0, 8) }));
  },
  addItem(
    item: Omit<Item, "id" | "ownerId" | "distance" | "rating" | "reviews" | "x" | "y" | "blocked">,
  ) {
    const nid = id("i");
    set((s) => ({
      ...s,
      items: [
        {
          ...item,
          id: nid,
          ownerId: ME,
          distance: 0,
          rating: 0,
          reviews: 0,
          x: 30 + Math.random() * 40,
          y: 30 + Math.random() * 40,
          blocked: [],
        },
        ...s.items,
      ],
    }));
    return nid;
  },
  updateItem(iid: string, p: Partial<Item>) {
    set((s) => ({ ...s, items: s.items.map((i) => (i.id === iid ? { ...i, ...p } : i)) }));
  },
  toggleBlock(iid: string, d: string) {
    const i = getI(iid);
    actions.updateItem(iid, {
      blocked: i.blocked.includes(d) ? i.blocked.filter((x) => x !== d) : [...i.blocked, d],
    });
  },
  requestBooking(p: {
    itemId: string;
    start: string;
    end: string;
    pickupTime: string;
    returnTime: string;
  }) {
    const item = getI(p.itemId);
    if (!rangeIsFree(p.start, p.end, unavailableFor(state, p.itemId)))
      return { error: "Those dates are no longer available." };
    const bid = id("b");
    const total = priceBreakdown(item.price, item.deposit, p.start, p.end).total;
    set((s) => ({
      ...s,
      bookings: [
        {
          ...p,
          id: bid,
          borrowerId: ME,
          status: "pending",
          total,
          createdAt: Date.now(),
          code: code(),
        },
        ...s.bookings,
      ],
      threads: { ...s.threads, [bid]: [] },
    }));
    notify(
      `Request sent to ${userOf(item.ownerId).name ?? "owner"} for ${item.title}`,
      `/booking/${bid}`,
    );
    return { id: bid };
  },
  decide(bid: string, accept: boolean) {
    const b = getB(bid);
    const item = getI(b.itemId);
    if (accept) {
      const clash =
        state.bookings.some(
          (o) =>
            o.id !== bid &&
            o.itemId === b.itemId &&
            (RESERVING as readonly string[]).includes(o.status) &&
            rangesOverlap(b.start, b.end, o.start, o.end),
        ) || rangeDates(b.start, b.end).some((d) => item.blocked.includes(d));
      if (clash) return { error: "These dates now overlap another booking or blocked dates." };
      patchB(bid, {
        status: "confirmed",
        meetPoint: b.meetPoint ?? `${item.area} Metro Station, Gate 1`,
      });
      notify(`Booking confirmed: ${item.title}`, `/booking/${bid}`);
    } else {
      patchB(bid, { status: "declined" });
      notify(`Request declined: ${item.title}`, `/booking/${bid}`);
    }
    return {};
  },
  cancel(bid: string) {
    patchB(bid, { status: "cancelled" });
    notify(`Booking cancelled: ${getI(getB(bid).itemId).title}`, `/booking/${bid}`);
  },
  collect(bid: string) {
    patchB(bid, { status: "in_use" });
    notify(`Collected: ${getI(getB(bid).itemId).title}. Enjoy!`, `/booking/${bid}`);
  },
  requestExtension(bid: string, end: string) {
    const b = getB(bid);
    if (!rangeIsFree(addDays(b.end, 1), end, unavailableFor(state, b.itemId, bid)))
      return { error: "The item is booked on those dates." };
    patchB(bid, { extension: { end, status: "pending" } });
    return {};
  },
  decideExtension(bid: string, accept: boolean) {
    const b = getB(bid);
    if (!b.extension) return {};
    if (
      accept &&
      !rangeIsFree(addDays(b.end, 1), b.extension.end, unavailableFor(state, b.itemId, bid))
    )
      return { error: "No longer available." };
    const item = getI(b.itemId);
    if (accept)
      patchB(bid, {
        end: b.extension.end,
        extension: { ...b.extension, status: "approved" },
        total: priceBreakdown(item.price, item.deposit, b.start, b.extension.end).total,
      });
    else patchB(bid, { extension: { ...b.extension, status: "declined" } });
    notify(`Extension ${accept ? "approved" : "declined"} for ${item.title}`, `/booking/${bid}`);
    return {};
  },
  markReturned(bid: string) {
    patchB(bid, { status: "returned" });
    notify(
      `Return confirmed: ${getI(getB(bid).itemId).title}. Deposit refund started.`,
      `/booking/${bid}`,
    );
  },
  review(bid: string, rating: number, text: string) {
    patchB(bid, { status: "completed", review: { rating, text } });
  },
  send(tid: string, text: string, from = ME) {
    set((s) => ({
      ...s,
      threads: {
        ...s.threads,
        [tid]: [...(s.threads[tid] ?? []), { id: id("m"), from, text, at: Date.now() }],
      },
    }));
  },
  addRequest(r: Omit<LookReq, "id" | "userId" | "status" | "offers" | "createdAt">) {
    const rid = id("r");
    set((s) => ({
      ...s,
      requests: [
        { ...r, id: rid, userId: ME, status: "open", offers: [], createdAt: Date.now() },
        ...s.requests,
      ],
    }));
    return rid;
  },
  updateRequest(rid: string, p: Partial<LookReq>) {
    set((s) => ({
      ...s,
      requests: s.requests.map((r) => (r.id === rid ? { ...r, ...p } : r)),
    }));
  },
  offer(rid: string, itemId: string, note: string) {
    const r = state.requests.find((x) => x.id === rid)!;
    actions.updateRequest(rid, {
      status: "offers",
      offers: [...r.offers, { id: id("o"), itemId, ownerId: ME, note }],
    });
  },
  readAll() {
    set((s) => ({ ...s, notifs: s.notifs.map((n) => ({ ...n, read: true })) }));
  },
};

export const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: "Pending approval",
  confirmed: "Confirmed",
  declined: "Declined",
  cancelled: "Cancelled",
  in_use: "In use",
  returned: "Returned",
  completed: "Completed",
};

const UNKNOWN: User = {
  id: "unknown",
  name: "Neighbour",
  avatar: "",
  rating: 0,
  reviews: 0,
  verified: false,
  area: "",
};
export const userOf = (uid: string): User => {
  if (uid === ME) return state.user;
  return NEIGHBOURS[uid] ?? UNKNOWN;
};
