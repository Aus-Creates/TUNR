import type { ReactNode } from "react";
export function SectionHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="flex flex-col gap-4 border-b border-[#263241] pb-5 md:flex-row md:items-end md:justify-between"><div className="max-w-3xl">{eyebrow ? <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#35D3FF]">{eyebrow}</p> : null}<h1 className="text-3xl font-semibold tracking-normal text-[#F4F7FA] md:text-4xl">{title}</h1>{description ? <p className="mt-3 text-sm leading-6 text-[#9BA8B5] md:text-base">{description}</p> : null}</div>{action}</div>;
}
