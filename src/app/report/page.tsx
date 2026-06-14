import { BuildReport } from "@/components/BuildReport";
import { parts } from "@/data/mock/parts";
import { defaultVehicle } from "@/data/mock/vehicles";

export default function ReportPage() {
  const selectedParts = parts.filter((part) =>
    ["part-ls-53", "part-4l80e", "part-ls-mounts-c10", "part-standalone-ecu", "part-ls-harness"].includes(part.id),
  );

  return <BuildReport vehicle={defaultVehicle} goal="Engine swap" selectedParts={selectedParts} />;
}
