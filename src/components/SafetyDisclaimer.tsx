import { ShieldAlert } from "lucide-react";

export function SafetyDisclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <section className={`rounded-lg border border-[#FF4D4F]/30 bg-[#241417] ${compact ? "p-3" : "p-5"}`}>
      <h2 className="flex items-center gap-2 text-sm font-semibold text-[#ffd7d8]">
        <ShieldAlert className="h-4 w-4" />
        Safety and Legal Notice
      </h2>
      <p className="mt-3 text-sm leading-6 text-[#ffb6b7]">
        This tool provides planning assistance only. It is not engineering certification. Safety-critical modifications require professional verification. Emissions legality varies by location. Fitment can vary by trim, engine, transmission, manufacturing changes, and previous modifications.
      </p>
    </section>
  );
}
