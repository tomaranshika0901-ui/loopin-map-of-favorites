import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const SIZE_CLASSES = {
  small: "h-6 w-auto",
  medium: "h-8 w-auto",
  large: "h-auto w-[70%] max-w-[280px]",
} as const;

export type LogoSize = keyof typeof SIZE_CLASSES;

export function Logo({ size = "medium", className }: { size?: LogoSize; className?: string }) {
  const { resolvedTheme } = useTheme();
  const src = resolvedTheme === "light" ? "/loopin-logo-light.png" : "/loopin-logo.png";

  return (
    <img
      src={src}
      alt="Loopin"
      width={903}
      height={268}
      decoding="async"
      draggable={false}
      className={cn("block shrink-0 select-none object-contain", SIZE_CLASSES[size], className)}
    />
  );
}
