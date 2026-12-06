import { describe, expect, it } from "vitest";
import { detailsSchema, listingSchema, pricingSchema } from "@/lib/listing";

const photo = "data:image/png;base64,iVBORw0KGgo=";
const details = {
  photos: [photo],
  title: "Carpet cleaner",
  description: "Easy to use and includes a cleaning brush.",
  category: "Home",
  condition: "Good",
};

describe("listing validation", () => {
  it("requires at least one real uploaded photo", () => {
    expect(detailsSchema.safeParse({ ...details, photos: [] }).success).toBe(false);
    expect(
      detailsSchema.safeParse({ ...details, photos: ["https://example.com/stock.jpg"] }).success,
    ).toBe(false);
    expect(detailsSchema.safeParse(details).success).toBe(true);
  });

  it("requires a 3-character title and 10-character description", () => {
    expect(detailsSchema.safeParse({ ...details, title: "Ab" }).success).toBe(false);
    expect(detailsSchema.safeParse({ ...details, description: "Too short" }).success).toBe(false);
  });

  it("requires a positive daily price only for paid rentals", () => {
    const pricing = { free: false, price: 0, deposit: 500, minDays: 1, maxDays: 7 };
    expect(pricingSchema.safeParse(pricing).success).toBe(false);
    expect(pricingSchema.safeParse({ ...pricing, free: true }).success).toBe(true);
  });

  it("does not allow maximum days below minimum days", () => {
    const values = {
      ...details,
      free: false,
      price: 300,
      deposit: 1000,
      minDays: 5,
      maxDays: 2,
      accessories: ["Brush"],
      pickup: "Green Park Metro Station, Gate 1",
    };
    expect(listingSchema.safeParse(values).success).toBe(false);
    expect(listingSchema.safeParse({ ...values, maxDays: 5 }).success).toBe(true);
  });
});
