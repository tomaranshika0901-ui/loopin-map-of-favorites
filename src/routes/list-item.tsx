import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Check, ImagePlus, Info, MapPin, Minus, Plus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { ZodType } from "zod";
import { ListingPreview } from "@/components/ListingPreview";
import { Field, Img, Shell, TopBar, inputCls } from "@/components/loopin";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { inr } from "@/lib/logic";
import {
  detailsSchema,
  listingBase,
  listingSchema,
  pickupSchema,
  pricingSchema,
  type ListingFormValues,
} from "@/lib/listing";
import { actions, CATEGORIES, useStore, type Category, type Item } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/list-item")({
  validateSearch: (search: Record<string, unknown>): { edit?: string } =>
    typeof search["edit"] === "string" ? { edit: search["edit"] } : {},
  head: () => ({
    meta: [
      { title: "List an item — Loopin" },
      { name: "description", content: "Lend or rent out something you own to neighbours." },
      { property: "og:title", content: "List an item — Loopin" },
      { property: "og:description", content: "Lend or rent out something you own to neighbours." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ListItem,
});

const STEPS = ["Photos & details", "Price & availability", "Pickup"];
const CONDITIONS = ["New", "Like new", "Good", "Fair"];
const PICKUP_PLACES = [
  { name: "Green Park Metro Station, Gate 1", detail: "Metro gate · 350 m", x: "18%", y: "22%" },
  { name: "Hauz Khas Metro Station, Gate 3", detail: "Metro gate · 1.2 km", x: "67%", y: "18%" },
  { name: "Third Wave Coffee, Green Park", detail: "Café · 500 m", x: "28%", y: "67%" },
  { name: "Green Park Society Gate 2", detail: "Society gate · 700 m", x: "72%", y: "65%" },
];

type FormState = Omit<ListingFormValues, "category" | "condition"> & {
  category: Category | "";
  condition: string;
};

const EMPTY_FORM: FormState = {
  photos: [],
  title: "",
  description: "",
  category: "",
  condition: "",
  free: false,
  price: 300,
  deposit: 1000,
  minDays: 1,
  maxDays: 7,
  accessories: [],
  pickup: "",
};

function ListItem() {
  const nav = useNavigate();
  const s = useStore();
  const { edit } = Route.useSearch();
  const editItem = edit
    ? s.items.find((item) => item.id === edit && item.ownerId === "me")
    : undefined;
  const [loadedEdit, setLoadedEdit] = useState<string>();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [touched, setTouched] = useState<Partial<Record<keyof FormState, boolean>>>({});
  const [photoError, setPhotoError] = useState("");
  const [accessory, setAccessory] = useState("");
  const [accessoryError, setAccessoryError] = useState("");
  const [pickupView, setPickupView] = useState<"list" | "map">("list");

  useEffect(() => {
    if (!editItem || loadedEdit === editItem.id) return;
    setForm({
      photos: [editItem.image, ...(editItem.images ?? [])],
      title: editItem.title,
      description: editItem.description,
      category: editItem.category,
      condition: CONDITIONS.includes(editItem.condition) ? editItem.condition : "",
      free: editItem.price === 0,
      price: editItem.price,
      deposit: editItem.deposit,
      minDays: editItem.minDays,
      maxDays: editItem.maxDays,
      accessories: editItem.accessories,
      pickup:
        PICKUP_PLACES.find((place) => editItem.pickup.includes(place.name))?.name ??
        editItem.pickup,
    });
    setLoadedEdit(editItem.id);
  }, [editItem, loadedEdit]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setTouched((current) => ({ ...current, [key]: true }));
  };
  const detailsValid = detailsSchema.safeParse(form).success;
  const pricingValid = pricingSchema.safeParse(form).success;
  const pickupValid = pickupSchema.safeParse(form).success;
  const parsed = listingSchema.safeParse(form);
  const stepValid = [detailsValid, pricingValid, pickupValid][step] ?? true;

  const similarPrices = s.items
    .filter((item) => item.price > 0 && (!form.category || item.category === form.category))
    .map((item) => item.price);
  const minPrice = similarPrices.length ? Math.min(...similarPrices) : 250;
  const maxPrice = similarPrices.length ? Math.max(...similarPrices) : 350;
  const priceSuggestion =
    minPrice === maxPrice
      ? `Similar items nearby: ${inr(minPrice)}/day`
      : `Similar items nearby: ${inr(minPrice)}–${maxPrice}/day`;

  const addFiles = async (files: FileList | null) => {
    const selected = Array.from(files ?? []);
    if (!selected.length) return;
    const room = 5 - form.photos.length;
    const allowed = selected.slice(0, room);
    const valid = allowed.filter(
      (file) =>
        ["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type) &&
        file.size <= 2 * 1024 * 1024,
    );
    if (selected.length > room) setPhotoError("You can add up to 5 photos.");
    else if (valid.length !== allowed.length)
      setPhotoError("Use JPG, PNG, WEBP or GIF images under 2 MB.");
    else setPhotoError("");
    if (!valid.length) return;
    try {
      const photos = await Promise.all(valid.map(readImage));
      setForm((current) => ({ ...current, photos: [...current.photos, ...photos].slice(0, 5) }));
      setTouched((current) => ({ ...current, photos: true }));
    } catch {
      setPhotoError("This photo could not be opened. Choose another image.");
    }
  };

  const addAccessory = () => {
    const value = accessory.trim();
    if (!value) return;
    if (value.length > 40) return setAccessoryError("Keep each accessory under 40 characters.");
    if (form.accessories.some((item) => item.toLowerCase() === value.toLowerCase()))
      return setAccessoryError("That accessory is already added.");
    if (form.accessories.length >= 12) return setAccessoryError("Add up to 12 accessories.");
    update("accessories", [...form.accessories, value]);
    setAccessory("");
    setAccessoryError("");
  };

  const publish = () => {
    const result = listingSchema.safeParse(form);
    if (!result.success) {
      toast.error("Check the required fields before publishing.");
      return;
    }
    const data = result.data;
    const cover = data.photos[0];
    if (!cover) return;
    const values = {
      title: data.title,
      category: data.category,
      description: data.description,
      condition: data.condition,
      image: cover,
      images: data.photos.slice(1),
      price: data.free ? 0 : data.price,
      deposit: data.deposit,
      accessories: data.accessories,
      area: s.user.area || "Green Park, Delhi",
      pickup: `${data.pickup}. Exact spot shared after approval.`,
      minDays: data.minDays,
      maxDays: data.maxDays,
    };
    if (editItem) {
      actions.updateItem(editItem.id, values);
      toast.success("Listing updated");
      nav({ to: "/item/$id", params: { id: editItem.id } });
      return;
    }
    const id = actions.addItem(values);
    toast.success("Your item is live on Explore and the map");
    nav({ to: "/item/$id", params: { id } });
  };

  const previewItem: Item | null =
    parsed.success && parsed.data.photos[0]
      ? {
          id: "preview",
          ownerId: "me",
          title: parsed.data.title,
          category: parsed.data.category,
          description: parsed.data.description,
          condition: parsed.data.condition,
          image: parsed.data.photos[0],
          images: parsed.data.photos.slice(1),
          price: parsed.data.free ? 0 : parsed.data.price,
          deposit: parsed.data.deposit,
          accessories: parsed.data.accessories,
          area: s.user.area || "Green Park, Delhi",
          pickup: `${parsed.data.pickup}. Exact spot shared after approval.`,
          minDays: parsed.data.minDays,
          maxDays: parsed.data.maxDays,
          distance: 0,
          rating: 0,
          reviews: 0,
          x: 50,
          y: 50,
          blocked: [],
        }
      : null;

  return (
    <Shell nav={false}>
      <TopBar title={editItem ? "Edit listing" : "List an item"} />
      <div className="px-4 pt-4">
        <Progress
          value={step === 3 ? 100 : ((step + 1) / 3) * 100}
          aria-label="Listing progress"
          aria-valuetext={step === 3 ? "Preview" : `Step ${step + 1} of 3: ${STEPS[step]}`}
        />
        <ol className="mt-3 grid grid-cols-3 gap-2" aria-label="Listing steps">
          {STEPS.map((label, index) => (
            <li
              key={label}
              aria-current={index === step ? "step" : undefined}
              className={cn(
                "flex min-w-0 items-start gap-1.5 text-[11px] font-semibold leading-tight text-muted-foreground",
                (index === step || index < step) && "text-primary",
              )}
            >
              <span
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-full border text-[10px]",
                  (index === step || index < step) && "border-primary",
                )}
              >
                {index < step || step === 3 ? <Check className="size-3" /> : index + 1}
              </span>
              <span>{label}</span>
            </li>
          ))}
        </ol>
      </div>

      {step === 0 && (
        <div className="space-y-5 p-4">
          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-bold">Photos</h2>
              <p className="text-xs text-muted-foreground">
                Up to 5 photos. The first photo is the cover.
              </p>
            </div>
            {form.photos[0] && (
              <div className="relative overflow-hidden rounded-2xl border glass">
                <Img src={form.photos[0]} alt="Uploaded cover" className="aspect-[4/3] w-full" />
                <span className="absolute bottom-3 left-3 rounded-full bg-card/90 px-3 py-1 text-xs font-semibold">
                  Cover photo
                </span>
                <RemovePhoto
                  index={0}
                  onRemove={(index) =>
                    update(
                      "photos",
                      form.photos.filter((_, i) => i !== index),
                    )
                  }
                />
              </div>
            )}
            <div className="grid grid-cols-4 gap-2">
              {form.photos.slice(1).map((photo, index) => (
                <div
                  key={`${photo.slice(0, 50)}-${index}`}
                  className="relative aspect-square overflow-hidden rounded-xl border glass"
                >
                  <Img src={photo} alt={`Uploaded photo ${index + 2}`} className="size-full" />
                  <RemovePhoto
                    index={index + 1}
                    onRemove={(photoIndex) =>
                      update(
                        "photos",
                        form.photos.filter((_, i) => i !== photoIndex),
                      )
                    }
                  />
                </div>
              ))}
              {form.photos.length < 5 && (
                <label className="flex aspect-square min-h-11 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed bg-secondary text-xs font-medium text-muted-foreground">
                  <ImagePlus className="size-5 text-primary" />
                  {form.photos.length ? "Add" : "Add photos"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    multiple
                    className="hidden"
                    aria-label="Upload listing photos"
                    onChange={(event) => {
                      void addFiles(event.target.files);
                      event.currentTarget.value = "";
                    }}
                  />
                </label>
              )}
            </div>
            <p
              className={cn(
                "text-xs",
                !form.photos.length || photoError ? "text-warning" : "text-muted-foreground",
              )}
            >
              {photoError ||
                (!form.photos.length
                  ? "Add at least 1 photo"
                  : `${form.photos.length}/5 photos added`)}
            </p>
          </section>

          <Field label="Title">
            <input
              className={inputCls}
              value={form.title}
              maxLength={80}
              onChange={(event) => update("title", event.target.value)}
              placeholder="e.g. Carpet cleaner"
              aria-label="Title"
              aria-describedby="title-hint"
            />
          </Field>
          <FieldHint
            id="title-hint"
            error={touched.title ? errorFor(listingBase.shape.title, form.title) : undefined}
            neutral={`${form.title.trim().length}/80 · Minimum 3 characters`}
          />

          <Field label="Description">
            <textarea
              className={cn(inputCls, "min-h-28")}
              value={form.description}
              maxLength={500}
              onChange={(event) => update("description", event.target.value)}
              placeholder="What's it good for? Any quirks?"
              aria-label="Description"
              aria-describedby="description-hint"
            />
          </Field>
          <FieldHint
            id="description-hint"
            error={
              touched.description
                ? errorFor(listingBase.shape.description, form.description)
                : undefined
            }
            neutral={`${form.description.trim().length}/500 · Minimum 10 characters`}
          />

          <ChipField label="Category" hint={form.category ? undefined : "Choose a category"}>
            {CATEGORIES.map((category) => (
              <Chip
                key={category}
                selected={form.category === category}
                onClick={() => update("category", category)}
              >
                {category}
              </Chip>
            ))}
          </ChipField>
          <ChipField label="Condition" hint={form.condition ? undefined : "Choose a condition"}>
            {CONDITIONS.map((condition) => (
              <Chip
                key={condition}
                selected={form.condition === condition}
                onClick={() => update("condition", condition)}
              >
                {condition}
              </Chip>
            ))}
          </ChipField>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-5 p-4">
          <div className="grid grid-cols-2 gap-3">
            <OptionCard
              selected={!form.free}
              title="Paid rental"
              text="Earn per day"
              onClick={() => update("free", false)}
            />
            <OptionCard
              selected={form.free}
              title="Free to borrow"
              text="Share with neighbours"
              onClick={() => update("free", true)}
            />
          </div>
          {!form.free && (
            <div>
              <Field label="Price per day (₹)">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={100000}
                  className={inputCls}
                  value={form.price}
                  onChange={(event) => update("price", Number(event.target.value))}
                  aria-label="Price per day (₹)"
                  aria-describedby="price-hint"
                />
              </Field>
              <FieldHint
                id="price-hint"
                error={
                  touched.price
                    ? !form.free && form.price < 1
                      ? "Set a price of at least ₹1"
                      : errorFor(listingBase.shape.price, form.price)
                    : undefined
                }
                neutral={priceSuggestion}
              />
            </div>
          )}
          <div>
            <Field label="Refundable deposit (₹)">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={1000000}
                className={inputCls}
                value={form.deposit}
                onChange={(event) => update("deposit", Number(event.target.value))}
                aria-label="Refundable deposit (₹)"
                aria-describedby="deposit-hint"
              />
            </Field>
            <FieldHint
              id="deposit-hint"
              error={
                touched.deposit ? errorFor(listingBase.shape.deposit, form.deposit) : undefined
              }
              neutral="Suggested: ₹500–2,000 for similar items"
            />
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Info className="size-3.5 text-primary" aria-label="Deposit information" /> Returned
              after a safe return
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <DayStepper
              label="Min days"
              value={form.minDays}
              onChange={(value) => update("minDays", value)}
            />
            <DayStepper
              label="Max days"
              value={form.maxDays}
              onChange={(value) => update("maxDays", value)}
            />
          </div>
          {(touched.maxDays || touched.minDays) && form.minDays > form.maxDays && (
            <p className="text-xs text-destructive">Max days must be at least min days.</p>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-5 p-4">
          <section className="space-y-3">
            <div>
              <h2 className="font-semibold">Included accessories</h2>
              <p className="text-xs text-muted-foreground">Add each item borrowers will receive.</p>
            </div>
            {form.accessories.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {form.accessories.map((item) => (
                  <span
                    key={item}
                    className="glass inline-flex min-h-11 items-center gap-1 rounded-full border pl-4 text-sm"
                  >
                    {item}
                    <button
                      type="button"
                      className="grid size-11 place-items-center rounded-full"
                      aria-label={`Remove ${item}`}
                      onClick={() =>
                        update(
                          "accessories",
                          form.accessories.filter((value) => value !== item),
                        )
                      }
                    >
                      <X className="size-4" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input
                className={inputCls}
                value={accessory}
                maxLength={41}
                placeholder="e.g. Charger"
                aria-label="Accessory name"
                onChange={(event) => {
                  setAccessory(event.target.value);
                  setAccessoryError("");
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addAccessory();
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                disabled={!accessory.trim()}
                onClick={addAccessory}
              >
                <Plus /> Add
              </Button>
            </div>
            {accessoryError && <p className="text-xs text-destructive">{accessoryError}</p>}
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">Public pickup point</h2>
                <p className="text-xs text-muted-foreground">Choose a nearby public place.</p>
              </div>
              <div className="flex rounded-full bg-secondary p-1">
                <button
                  type="button"
                  aria-pressed={pickupView === "list"}
                  onClick={() => setPickupView("list")}
                  className={cn(
                    "rounded-full px-3 text-xs font-medium",
                    pickupView === "list" && "bg-primary text-primary-foreground",
                  )}
                >
                  List
                </button>
                <button
                  type="button"
                  aria-pressed={pickupView === "map"}
                  onClick={() => setPickupView("map")}
                  className={cn(
                    "rounded-full px-3 text-xs font-medium",
                    pickupView === "map" && "bg-primary text-primary-foreground",
                  )}
                >
                  Map
                </button>
              </div>
            </div>
            {pickupView === "list" ? (
              <div className="space-y-2">
                {PICKUP_PLACES.map((place) => (
                  <button
                    key={place.name}
                    type="button"
                    aria-pressed={form.pickup === place.name}
                    onClick={() => update("pickup", place.name)}
                    className={cn(
                      "glass flex w-full items-center gap-3 rounded-2xl border p-3 text-left",
                      form.pickup === place.name && "border-primary bg-primary/10",
                    )}
                  >
                    <MapPin className="size-5 shrink-0 text-primary" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{place.name}</span>
                      <span className="block text-xs text-muted-foreground">{place.detail}</span>
                    </span>
                    {form.pickup === place.name && <Check className="size-5 text-primary" />}
                  </button>
                ))}
              </div>
            ) : (
              <div
                className="map-grid relative h-72 overflow-hidden rounded-3xl border"
                aria-label="Pickup point map"
              >
                {PICKUP_PLACES.map((place) => (
                  <button
                    key={place.name}
                    type="button"
                    aria-label={`Choose ${place.name} on map`}
                    aria-pressed={form.pickup === place.name}
                    onClick={() => update("pickup", place.name)}
                    style={{ left: place.x, top: place.y }}
                    className={cn(
                      "glass absolute flex max-w-32 -translate-x-1/2 items-center gap-1 rounded-full border px-2 text-[10px] font-semibold",
                      form.pickup === place.name &&
                        "border-primary bg-primary text-primary-foreground",
                    )}
                  >
                    <MapPin className="size-4 shrink-0" />
                    <span className="leading-tight">
                      {place.name === "Green Park Metro Station, Gate 1"
                        ? "Green Park Gate 1"
                        : place.name === "Hauz Khas Metro Station, Gate 3"
                          ? "Hauz Khas Gate 3"
                          : place.name === "Green Park Society Gate 2"
                            ? "Society Gate 2"
                            : "Third Wave Coffee"}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {form.pickup && pickupView === "map" && (
              <p className="flex items-center gap-2 text-sm font-medium">
                <MapPin className="size-4 shrink-0 text-primary" />
                {form.pickup}
              </p>
            )}
            {!form.pickup && (
              <p className="text-xs text-warning">Choose a pickup point to continue.</p>
            )}
            <p className="rounded-xl bg-secondary p-3 text-xs text-secondary-foreground">
              Your exact address is never shown.
            </p>
          </section>
        </div>
      )}

      {step === 3 && previewItem && (
        <div>
          <div className="px-4 pb-1 pt-4">
            <h2 className="text-xl font-bold">Preview</h2>
            <p className="text-sm text-muted-foreground">
              Check everything before your listing goes live.
            </p>
          </div>
          <ListingPreview item={previewItem} preview />
        </div>
      )}

      <div className="sticky bottom-0 z-20 flex gap-2 border-t glass p-4">
        {step > 0 && step < 3 && (
          <Button variant="outline" size="lg" onClick={() => setStep((current) => current - 1)}>
            Back
          </Button>
        )}
        {step === 3 ? (
          <>
            <Button variant="outline" size="lg" className="flex-1" onClick={() => setStep(0)}>
              Edit
            </Button>
            <Button size="lg" className="flex-1" onClick={publish}>
              {editItem ? "Save changes" : "Publish listing"}
            </Button>
          </>
        ) : (
          <Button
            size="lg"
            className="flex-1"
            disabled={!stepValid}
            onClick={() => setStep((current) => current + 1)}
          >
            {step === 2 ? "Preview listing" : "Continue"}
          </Button>
        )}
      </div>
    </Shell>
  );
}

function readImage(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const scale = Math.min(1, 1024 / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Could not read image"));
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/webp", 0.8));
      };
      image.onerror = () => reject(new Error("Could not read image"));
      image.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.readAsDataURL(file);
  });
}

function errorFor(schema: ZodType, value: unknown) {
  const result = schema.safeParse(value);
  return result.success ? undefined : result.error.issues[0]?.message;
}

function FieldHint({
  id,
  error,
  neutral,
}: {
  id: string;
  error?: string | undefined;
  neutral: string;
}) {
  return (
    <p id={id} className={cn("mt-2 text-xs", error ? "text-destructive" : "text-muted-foreground")}>
      {neutral}
      {error && <span className="block">{error}</span>}
    </p>
  );
}

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "glass min-h-11 rounded-full border px-4 text-sm font-medium",
        selected && "border-primary bg-primary text-primary-foreground",
      )}
    >
      {children}
    </button>
  );
}

function ChipField({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
      {hint && <p className="mt-2 text-xs text-muted-foreground">{hint}</p>}
    </fieldset>
  );
}

function OptionCard({
  selected,
  title,
  text,
  onClick,
}: {
  selected: boolean;
  title: string;
  text: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "glass min-h-28 rounded-2xl border p-4 text-left",
        selected && "border-primary bg-primary/10 ring-1 ring-primary",
      )}
    >
      <span className="block font-semibold">{title}</span>
      <span className="mt-1 block text-xs text-muted-foreground">{text}</span>
    </button>
  );
}

function DayStepper({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="glass rounded-2xl border p-3">
      <p className="text-sm font-medium">{label}</p>
      <div className="mt-2 flex items-center justify-between">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Decrease ${label.toLowerCase()}`}
          disabled={value <= 1}
          onClick={() => onChange(value - 1)}
        >
          <Minus />
        </Button>
        <span className="text-xl font-bold" aria-live="polite">
          {value}
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Increase ${label.toLowerCase()}`}
          disabled={value >= 30}
          onClick={() => onChange(value + 1)}
        >
          <Plus />
        </Button>
      </div>
    </div>
  );
}

function RemovePhoto({ index, onRemove }: { index: number; onRemove: (index: number) => void }) {
  return (
    <button
      type="button"
      aria-label={`Remove photo ${index + 1}`}
      onClick={() => onRemove(index)}
      className="absolute right-1 top-1 grid size-11 place-items-center rounded-full bg-card/90 shadow-card"
    >
      <X className="size-4" />
    </button>
  );
}
