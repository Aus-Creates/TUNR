import { AdminReviewQueue } from "@/components/admin/AdminReviewQueue";
import { SectionHeader } from "@/components/SectionHeader";

export default function AdminReviewPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Data trust operations"
        title="Admin Review"
        description="Review uploads and submitted evidence before it can affect confidence or be treated as trusted source metadata."
      />
      <AdminReviewQueue />
    </div>
  );
}
