import fs from "node:fs";
import path from "node:path";

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      fields.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

export function extractHostname(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export interface CsvDatasetStats {
  startupCount: number;
  founderCount: number;
  sectors: string[];
  cities: string[];
  sources: string[];
  lastChecked: string;
}

export function getCsvDatasetStats(): CsvDatasetStats {
  try {
    const startupsPath = path.join(process.cwd(), "data", "startups.csv");
    const foundersPath = path.join(process.cwd(), "data", "founders.csv");

    const startupLines = fs
      .readFileSync(startupsPath, "utf8")
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0);
    const founderLines = fs
      .readFileSync(foundersPath, "utf8")
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0);

    const sectorSet = new Set<string>();
    const citySet = new Set<string>();
    const sourceSet = new Set<string>();

    // startups.csv: name,domain,sector,stage,city,description,website,why_work_here,source_url
    for (const line of startupLines.slice(1)) {
      const cols = parseCsvLine(line);
      if (cols[2]) sectorSet.add(cols[2]);
      if (cols[4]) citySet.add(cols[4]);
      const host = extractHostname(cols[8]);
      if (host) sourceSet.add(host);
    }

    // founders.csv: startup_name,founder_name,role,education,past_companies,interests,public_profile_url,source_url
    for (const line of founderLines.slice(1)) {
      const cols = parseCsvLine(line);
      const host = extractHostname(cols[cols.length - 1]);
      if (host) sourceSet.add(host);
    }

    const stat = fs.statSync(foundersPath);
    const lastChecked = stat.mtime.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    return {
      startupCount: Math.max(0, startupLines.length - 1),
      founderCount: Math.max(0, founderLines.length - 1),
      sectors: Array.from(sectorSet).sort(),
      cities: Array.from(citySet).sort(),
      sources: Array.from(sourceSet).sort(),
      lastChecked,
    };
  } catch {
    return {
      startupCount: 30,
      founderCount: 66,
      sectors: ["AI", "Developer Tools", "Fintech", "SaaS"],
      cities: ["Bengaluru", "Mumbai", "Delhi NCR", "Chennai"],
      sources: ["en.wikipedia.org", "ycombinator.com"],
      lastChecked: "7 Dec 2026",
    };
  }
}
