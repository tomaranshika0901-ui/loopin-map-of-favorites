import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Field, Shell, TopBar, inputCls } from "@/components/loopin";
import { Button } from "@/components/ui/button";
import { actions, CATEGORIES, type Category } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/list-item")({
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

function ListItem() {
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [err, setErr] = useState("");
  const [f, setF] = useState({ title: "", category: "Tools" as Category, description: "", condition: "Good", image: "", free: false, price: 100, deposit: 500, minDays: 1, maxDays: 7, accessories: "", pickup: "Green Park Metro Station" });
  const up = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const next = () => {
    setErr("");
    if (step === 0 && (f.title.trim().length < 3 || f.description.trim().length < 10)) return setErr("Add a title (3+ chars) and a short description (10+ chars).");
    if (step === 1 && (!f.free && f.price <= 0)) return setErr("Set a daily price or mark the item as free.");
    if (step === 1 && f.minDays > f.maxDays) return setErr("Minimum days can't exceed maximum days.");
    if (step < 2) return setStep(step + 1);
    const id = actions.addItem({ title: f.title.trim(), category: f.category, description: f.description, condition: f.condition, image: f.image || "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=70", price: f.free ? 0 : f.price, deposit: f.deposit, accessories: f.accessories.split(",").map((a) => a.trim()).filter(Boolean), area: "Green Park", pickup: `Near ${f.pickup}. Exact spot shared after approval.`, minDays: f.minDays, maxDays: f.maxDays });
    toast.success("Your item is live on Explore and the map");
    nav({ to: "/item/$id", params: { id } });
  };
  const onFile = (file?: File) => { if (!file) return; const r = new FileReader(); r.onload = () => up({ image: String(r.result) }); r.readAsDataURL(file); };

  return (
    <Shell nav={false}>
      <TopBar title="List an item" />
      <div className="flex gap-1 px-4">{[0, 1, 2].map((i) => <div key={i} className={cn("h-1.5 flex-1 rounded-full", i <= step ? "bg-primary" : "bg-border")} />)}</div>
      <div className="space-y-4 p-4">
        {step === 0 && (
          <>
            <p className="text-lg font-bold">What are you sharing?</p>
            <label className="grid aspect-video cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 border-dashed glass text-sm text-muted-foreground">
              {f.image ? <img src={f.image} alt="" className="size-full object-cover" /> : "Tap to add a photo"}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
            </label>
            <Field label="Title"><input className={inputCls} value={f.title} onChange={(e) => up({ title: e.target.value })} placeholder="e.g. Carpet cleaner" /></Field>
            <Field label="Category"><select className={inputCls} value={f.category} onChange={(e) => up({ category: e.target.value as Category })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Condition"><select className={inputCls} value={f.condition} onChange={(e) => up({ condition: e.target.value })}>{["Like new", "Very good", "Good", "Fair"].map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Description"><textarea className={cn(inputCls, "min-h-24")} value={f.description} onChange={(e) => up({ description: e.target.value })} placeholder="What's it good for? Any quirks?" /></Field>
          </>
        )}
        {step === 1 && (
          <>
            <p className="text-lg font-bold">Pricing & duration</p>
            <div className="grid grid-cols-2 gap-2">{[false, true].map((v) => <button key={String(v)} onClick={() => up({ free: v })} className={cn("rounded-2xl border p-4 text-left", f.free === v && "border-primary bg-secondary")}><p className="font-semibold">{v ? "Free to borrow" : "Paid rental"}</p><p className="text-xs text-muted-foreground">{v ? "Share with neighbours" : "Earn per day"}</p></button>)}</div>
            {!f.free && <Field label="Price per day (₹)"><input type="number" min={0} className={inputCls} value={f.price} onChange={(e) => up({ price: +e.target.value })} /></Field>}
            <Field label="Refundable deposit (₹)"><input type="number" min={0} className={inputCls} value={f.deposit} onChange={(e) => up({ deposit: +e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Min days"><input type="number" min={1} className={inputCls} value={f.minDays} onChange={(e) => up({ minDays: +e.target.value })} /></Field>
              <Field label="Max days"><input type="number" min={1} className={inputCls} value={f.maxDays} onChange={(e) => up({ maxDays: +e.target.value })} /></Field>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <p className="text-lg font-bold">Pickup & extras</p>
            <Field label="Included accessories (comma separated)"><input className={inputCls} value={f.accessories} onChange={(e) => up({ accessories: e.target.value })} placeholder="Charger, case" /></Field>
            <Field label="Preferred public pickup point"><input className={inputCls} value={f.pickup} onChange={(e) => up({ pickup: e.target.value })} /></Field>
            <p className="rounded-xl bg-secondary p-3 text-xs text-secondary-foreground">Your exact address is never shown. You can block dates after publishing.</p>
          </>
        )}
        {err && <p className="rounded-xl bg-danger-soft p-3 text-sm text-destructive">{err}</p>}
        <div className="flex gap-2">
          {step > 0 && <Button variant="outline" size="lg" onClick={() => setStep(step - 1)}>Back</Button>}
          <Button size="lg" className="flex-1" onClick={next}>{step < 2 ? "Continue" : "Publish listing"}</Button>
        </div>
      </div>
    </Shell>
  );
}
