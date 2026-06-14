import { fetchJson } from "./shared";
export async function getComplaintsByVehicle(make: string, model: string, modelYear: number) { const params = new URLSearchParams({ make, model, modelYear: String(modelYear) }); return fetchJson<Record<string, unknown>>(`https://api.nhtsa.gov/complaints/complaintsByVehicle?${params}`, "NHTSA Complaints"); }
export async function importComplaintSummaries() { return { status: "placeholder", message: "Consumer complaint data is optional risk-research context." }; }
