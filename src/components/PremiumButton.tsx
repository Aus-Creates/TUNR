import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

type Props = { children: ReactNode; variant?: "primary" | "secondary" | "danger" | "ghost"; href?: string; className?: string } & ComponentProps<"button">;

export function PremiumButton({ children, variant = "primary", href, className, ...props }: Props) {
  const classes = cn("inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#51B655]", variant === "primary" && "border border-[#51B655]/45 bg-[#1A427F] text-white hover:bg-[#246B81]", variant === "secondary" && "border border-[#263241] bg-[#16202B] text-[#F4F7FA] hover:border-[#51B655]/60", variant === "danger" && "border border-[#FF4D4F]/40 bg-[#35171b] text-[#ffd7d8]", variant === "ghost" && "border border-transparent bg-transparent text-[#9BA8B5] hover:bg-[#16202B]", className);
  if (href) return <Link href={href} className={classes}>{children}</Link>;
  return <button className={classes} {...props}>{children}</button>;
}
