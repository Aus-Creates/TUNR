import type { Recall } from "@/types/domain";
export interface NhtsaRecallRecord { NHTSACampaignNumber?: string; CampaignNumber?: string; Manufacturer?: string; Make?: string; Model?: string; ModelYear?: string | number; Component?: string; Summary?: string; Consequence?: string; Remedy?: string; }
export function normalizeRecall(record: NhtsaRecallRecord): Recall {
  const campaign = record.NHTSACampaignNumber || record.CampaignNumber || "unknown-campaign";
  return { id: `recall-${campaign}`.toLowerCase(), campaignNumber: campaign, make: record.Make || record.Manufacturer || "Unknown", model: record.Model || "Unknown", modelYear: Number(record.ModelYear || 0), component: record.Component || "Unknown component", summary: record.Summary || "Summary unavailable from source response.", consequence: record.Consequence, remedy: record.Remedy, source: { source: "NHTSA_RECALLS", label: "NHTSA Recalls", confidence: 92, lastUpdated: new Date().toISOString().slice(0, 10), evidenceCount: 1, url: "https://api.nhtsa.gov/recalls" } };
}
