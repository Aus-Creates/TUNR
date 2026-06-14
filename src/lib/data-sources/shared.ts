import { XMLParser } from "fast-xml-parser";

export class DataSourceError extends Error {
  constructor(message: string, public readonly source: string, public readonly status?: number) {
    super(message);
  }
}

export async function fetchJson<T>(url: string, source: string, init?: RequestInit & { timeoutMs?: number }): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), init?.timeoutMs ?? 8000);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal, headers: { Accept: "application/json", "User-Agent": "GraphiteGaragePrototype/0.1", ...init?.headers } });
    if (!response.ok) throw new DataSourceError(`${source} returned ${response.status}`, source, response.status);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchXml<T>(url: string, source: string): Promise<T> {
  const response = await fetch(url, { headers: { Accept: "application/json, application/xml, text/xml", "User-Agent": "GraphiteGaragePrototype/0.1" } });
  if (!response.ok) throw new DataSourceError(`${source} returned ${response.status}`, source, response.status);
  return new XMLParser({ ignoreAttributes: false }).parse(await response.text()) as T;
}

export function safeArray<T>(value: T | T[] | undefined | null): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}
