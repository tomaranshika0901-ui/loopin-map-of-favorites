import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { DistanceChips, Field, Shell, TopBar, inputCls } from "@/components/loopin";
import { Button } from "@/components/ui/button";
import { addDays, todayISO } from "@/lib/logic";
import { actions, CATEGORIES, useStore, type Category } from "@/lib/store";

export const Route = createFileRoute("/post-request")({
  head: () => ({
    meta: [
      { title: "Post what you need — Loopin" },
      { name: "description", content: "Tell neighbours what you're looking for and get offers." },
      { property: "og:title", content: "Post what you need — Loopin" },
      {
        property: "og:description",
        content: "Tell neighbours what you're looking for and get offers.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PostRequest,
});

function PostRequest() {
  const nav = useNavigate();
  const s = useStore();
  const t = todayISO();
  const [f, setF] = useState({
    title: "",
    category: "Tools" as Category,
    start: addDays(t, 1),
    end: addDays(t, 2),
    area: s.user.area || "Green Park, Delhi",
    maxKm: 3,
    pref: "Either" as "Free" | "Paid" | "Either",
    budget: "",
  });
  const [err, setErr] = useState("");
  const up = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const submit = () => {
    if (f.title.trim().length < 3) return setErr("Describe what you need (3+ characters).");
    if (f.start < t || f.end < f.start) return setErr("Pick a valid future date range.");
    const id = actions.addRequest({
      ...f,
      title: f.title.trim(),
      budget: f.budget ? +f.budget : undefined,
    });
    toast.success("Request posted to the community board");
    nav({ to: "/requests/$id", params: { id } });
  };
  return (
    <Shell nav={false}>
      <TopBar title="Post what you need" />
      <div className="space-y-4 p-4">
        <Field label="What do you need?">
          <input
            className={inputCls}
            value={f.title}
            onChange={(e) => up({ title: e.target.value })}
            placeholder="e.g. Carpet cleaner for a weekend"
          />
        </Field>
        <Field label="Category">
          <select
            className={inputCls}
            value={f.category}
            onChange={(e) => up({ category: e.target.value as Category })}
          >
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="From">
            <input
              type="date"
              min={t}
              className={inputCls}
              value={f.start}
              onChange={(e) => up({ start: e.target.value })}
            />
          </Field>
          <Field label="To">
            <input
              type="date"
              min={f.start}
              className={inputCls}
              value={f.end}
              onChange={(e) => up({ end: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Neighbourhood">
          <input
            className={inputCls}
            value={f.area}
            onChange={(e) => up({ area: e.target.value })}
          />
        </Field>
        <Field label="Max distance">
          <DistanceChips value={f.maxKm} onChange={(maxKm) => up({ maxKm })} />
        </Field>
        <Field label="Preference">
          <select
            className={inputCls}
            value={f.pref}
            onChange={(e) => up({ pref: e.target.value as typeof f.pref })}
          >
            <option>Either</option>
            <option>Free</option>
            <option>Paid</option>
          </select>
        </Field>
        {f.pref !== "Free" && (
          <Field label="Budget per day (₹, optional)">
            <input
              type="number"
              className={inputCls}
              value={f.budget}
              onChange={(e) => up({ budget: e.target.value })}
            />
          </Field>
        )}
        {err && <p className="rounded-xl bg-danger-soft p-3 text-sm text-destructive">{err}</p>}
        <Button size="lg" className="w-full" onClick={submit}>
          Post what you need
        </Button>
      </div>
    </Shell>
  );
}
