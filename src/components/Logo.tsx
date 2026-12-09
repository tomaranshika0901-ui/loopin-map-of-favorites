import { cn } from "@/lib/utils";

const SIZE_CLASSES = {
  small: "h-6 w-auto",
  medium: "h-8 w-auto",
  large: "h-auto w-[70%] max-w-[280px]",
} as const;

export type LogoSize = keyof typeof SIZE_CLASSES;

export function Logo({ size = "medium", className }: { size?: LogoSize; className?: string }) {
  return (
    <img
      src="/loopin-logo.png"
      alt="Loopin"
      width={903}
      height={268}
      decoding="async"
      draggable={false}
      className={cn("block shrink-0 select-none object-contain", SIZE_CLASSES[size], className)}
    />
  );
}
