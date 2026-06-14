import { Search } from "lucide-react";
import type { ChangeEventHandler, ReactNode } from "react";
export function SearchAndFilterBar({ value, onChange, placeholder, filters }: { value: string; onChange: ChangeEventHandler<HTMLInputElement>; placeholder: string; filters?: ReactNode }) {
  return <div className="flex flex-col gap-3 rounded-lg border border-[#263241] bg-[#111821] p-3 md:flex-row md:items-center"><label className="relative flex-1"><span className="sr-only">Search</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#66717F]" aria-hidden="true" /><input value={value} onChange={onChange} placeholder={placeholder} className="h-11 w-full rounded-md border border-[#263241] bg-[#0B0F14] pl-10 pr-3 text-sm text-[#F4F7FA] outline-none placeholder:text-[#66717F] focus:border-[#2F8CFF]" /></label>{filters}</div>;
}
