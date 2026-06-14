"use client";
import { Html } from "@react-three/drei";
export function FitmentCallout({ position, tone, label, onClick }: { position: [number, number, number]; tone: "verified" | "warning" | "conflict" | "unknown" | "mount"; label: string; onClick?: () => void }) {
  const colors = { verified: "border-[#32D583]/50 bg-[#10261d] text-[#77e7b2]", warning: "border-[#F4B740]/50 bg-[#2a2112] text-[#ffd77a]", conflict: "border-[#FF4D4F]/50 bg-[#35171b] text-[#ffb6b7]", unknown: "border-[#788394]/50 bg-[#1d242d] text-[#c4ccd6]", mount: "border-[#35D3FF]/50 bg-[#10233a] text-[#8de8ff]" };
  const className = `whitespace-nowrap rounded-md border px-2 py-1 text-[11px] font-semibold shadow-lg ${colors[tone]}`;
  return (
    <Html position={position} center>
      {onClick ? (
        <button type="button" onClick={onClick} className={`${className} cursor-pointer hover:border-white/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F8CFF]`}>
          {label}
        </button>
      ) : (
        <div className={className}>{label}</div>
      )}
    </Html>
  );
}
