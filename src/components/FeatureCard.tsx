import type { LucideIcon } from "lucide-react";
export function FeatureCard({ title, description, icon: Icon }: { title: string; description: string; icon: LucideIcon }) {
  return <div className="rounded-lg border border-[#263241] bg-[#111821]/85 p-5 shadow-[0_16px_40px_rgba(0,0,0,0.22)]"><div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#2F8CFF]/30 bg-[#10233a] text-[#35D3FF]"><Icon className="h-5 w-5" aria-hidden="true" /></div><h3 className="text-base font-semibold text-[#F4F7FA]">{title}</h3><p className="mt-2 text-sm leading-6 text-[#9BA8B5]">{description}</p></div>;
}
