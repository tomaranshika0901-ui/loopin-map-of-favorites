import { z } from "zod";

const photoSchema = z
  .string()
  .regex(/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/, "Use an uploaded image file");

export const listingBase = z.object({
  photos: z.array(photoSchema).min(1, "Add at least 1 photo").max(5, "Add up to 5 photos"),
  title: z
    .string()
    .trim()
    .min(3, "Use at least 3 characters")
    .max(80, "Keep the title under 80 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Use at least 10 characters")
    .max(500, "Keep the description under 500 characters"),
  category: z.enum(
    ["Tools", "Electronics", "Outdoor", "Home", "Travel", "Sports", "Hobbies", "Events"],
    {
      message: "Choose a category",
    },
  ),
  condition: z.enum(["New", "Like new", "Good", "Fair"], { message: "Choose a condition" }),
  free: z.boolean(),
  price: z.number().int().min(0, "Price cannot be negative").max(100000, "Price is too high"),
  deposit: z
    .number()
    .int()
    .min(0, "Deposit cannot be negative")
    .max(1000000, "Deposit is too high"),
  minDays: z.number().int().min(1, "Minimum is 1 day").max(30, "Maximum is 30 days"),
  maxDays: z.number().int().min(1, "Minimum is 1 day").max(30, "Maximum is 30 days"),
  accessories: z.array(z.string().trim().min(1).max(40)).max(12, "Add up to 12 accessories"),
  pickup: z.string().trim().min(3, "Choose a pickup point").max(120),
});

const validatePricing = (
  values: { free: boolean; price: number; minDays: number; maxDays: number },
  context: z.RefinementCtx,
) => {
  if (!values.free && values.price < 1) {
    context.addIssue({ code: "custom", path: ["price"], message: "Set a price of at least ₹1" });
  }
  if (values.minDays > values.maxDays) {
    context.addIssue({
      code: "custom",
      path: ["maxDays"],
      message: "Max days must be at least min days",
    });
  }
};

export const detailsSchema = listingBase.pick({
  photos: true,
  title: true,
  description: true,
  category: true,
  condition: true,
});
export const pricingSchema = listingBase
  .pick({ free: true, price: true, deposit: true, minDays: true, maxDays: true })
  .superRefine(validatePricing);
export const pickupSchema = listingBase.pick({ accessories: true, pickup: true });
export const listingSchema = listingBase.superRefine(validatePricing);

export type ListingFormValues = z.infer<typeof listingBase>;
