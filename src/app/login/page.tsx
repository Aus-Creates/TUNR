import { Suspense } from "react";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { SectionHeader } from "@/components/SectionHeader";

export default function LoginPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Beta access"
        title="Sign In"
        description="Use an account to save builds, reopen plans, manage share links, and review uploaded evidence."
      />
      <Suspense fallback={<div className="rounded-lg border border-[#263241] bg-[#111821] p-5 text-sm text-[#9BA8B5]">Loading sign-in...</div>}>
        <AuthPanel />
      </Suspense>
    </div>
  );
}
