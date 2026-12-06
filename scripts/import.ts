import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { parseCsvRecords, splitPipeArray } from "../src/lib/csv";

/**
 * Load .env.local when running via CLI without overwriting already-exported env vars.
 */
function loadLocalEnv(): void {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function buildPatternEmailGuess(
  founderName: string,
  domain: string
): { email_guess: string; email_status: "pattern_only" | "unverified" } {
  const cleanDomain = domain.trim().toLowerCase();
  const firstToken = founderName
    .trim()
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .split(/\s+/)[0];

  if (!firstToken || !cleanDomain) {
    return { email_guess: "", email_status: "unverified" };
  }

  return {
    email_guess: `${firstToken}@${cleanDomain}`,
    email_status: "pattern_only",
  };
}

async function main(): Promise<void> {
  loadLocalEnv();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Copy .env.example to .env.local and fill in your Supabase credentials."
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const startupsCsvPath = path.resolve(process.cwd(), "data/startups.csv");
  const foundersCsvPath = path.resolve(process.cwd(), "data/founders.csv");

  const startupRows = parseCsvRecords(fs.readFileSync(startupsCsvPath, "utf8"));
  const founderRows = parseCsvRecords(fs.readFileSync(foundersCsvPath, "utf8"));

  if (startupRows.length === 0) {
    throw new Error("data/startups.csv contains no data rows.");
  }

  const startupPayloads = startupRows.map((row) => ({
    name: row.name,
    domain: row.domain,
    sector: row.sector,
    stage: row.stage,
    city: row.city,
    description: row.description,
    website: row.website,
    why_work_here: row.why_work_here,
    source_url: row.source_url,
  }));

  const { data: upsertedStartups, error: startupsError } = await supabase
    .from("startups")
    .upsert(startupPayloads, { onConflict: "name" })
    .select("id, name, domain");

  if (startupsError) {
    throw new Error(`Failed to upsert startups: ${startupsError.message}`);
  }

  const startupByName = new Map<string, { id: string; domain: string }>();
  for (const row of upsertedStartups ?? []) {
    startupByName.set(row.name, { id: row.id, domain: row.domain });
  }

  const founderPayloads = founderRows.map((row) => {
    const startup = startupByName.get(row.startup_name);
    if (!startup) {
      throw new Error(
        `Founder "${row.founder_name}" references unknown startup_name "${row.startup_name}"`
      );
    }

    const { email_guess, email_status } = buildPatternEmailGuess(
      row.founder_name,
      startup.domain
    );

    return {
      startup_id: startup.id,
      name: row.founder_name,
      role: row.role,
      education: row.education,
      past_companies: splitPipeArray(row.past_companies),
      interests: splitPipeArray(row.interests),
      public_profile_url: row.public_profile_url,
      email_guess,
      email_status,
      source_url: row.source_url,
    };
  });

  const { data: upsertedFounders, error: foundersError } = await supabase
    .from("founders")
    .upsert(founderPayloads, { onConflict: "startup_id,name" })
    .select("id");

  if (foundersError) {
    throw new Error(`Failed to upsert founders: ${foundersError.message}`);
  }

  console.log(
    `Imported ${upsertedStartups?.length ?? 0} startups and ${
      upsertedFounders?.length ?? 0
    } founders into Supabase.`
  );
}

main().catch((err) => {
  console.error("Import failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
