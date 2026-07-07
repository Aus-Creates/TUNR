import Image from "next/image";
import { cn } from "@/lib/utils/cn";

type BrandLogoVariant = "full" | "icon" | "monochrome" | "dark-background";
type BrandLogoSize = "sm" | "md" | "lg";

type BrandLogoProps = {
  variant?: BrandLogoVariant;
  size?: BrandLogoSize;
  className?: string;
};

const logoSourceByVariant: Record<BrandLogoVariant, string> = {
  full: "/brand/tunr-logo-full.svg",
  icon: "/brand/tunr-logo-icon.svg",
  monochrome: "/brand/tunr-logo-monochrome.svg",
  "dark-background": "/brand/tunr-logo-full.svg",
};

const logoDimensionsByVariant: Record<BrandLogoVariant, { width: number; height: number }> = {
  full: { width: 760, height: 180 },
  icon: { width: 180, height: 180 },
  monochrome: { width: 760, height: 180 },
  "dark-background": { width: 760, height: 180 },
};

const sizeClassByVariant: Record<BrandLogoVariant, Record<BrandLogoSize, string>> = {
  full: {
    sm: "h-8 w-auto",
    md: "h-10 w-auto",
    lg: "h-14 w-auto",
  },
  icon: {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-14 w-14",
  },
  monochrome: {
    sm: "h-8 w-auto",
    md: "h-10 w-auto",
    lg: "h-14 w-auto",
  },
  "dark-background": {
    sm: "h-8 w-auto",
    md: "h-10 w-auto",
    lg: "h-14 w-auto",
  },
};

export function BrandLogo({ variant = "full", size = "md", className }: BrandLogoProps) {
  return (
    <Image
      src={logoSourceByVariant[variant]}
      alt="TUNR logo"
      width={logoDimensionsByVariant[variant].width}
      height={logoDimensionsByVariant[variant].height}
      unoptimized
      className={cn("block shrink-0 object-contain", sizeClassByVariant[variant][size], className)}
    />
  );
}
