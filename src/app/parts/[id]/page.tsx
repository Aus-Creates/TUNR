import { notFound } from "next/navigation";
import { PartDetail } from "@/components/parts/PartDetail";
import { parts } from "@/data/mock/parts";

export function generateStaticParams() {
  return parts.map((part) => ({ id: part.id }));
}

export default async function PartDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const part = parts.find((item) => item.id === id);
  if (!part) notFound();
  return <PartDetail part={part} />;
}
