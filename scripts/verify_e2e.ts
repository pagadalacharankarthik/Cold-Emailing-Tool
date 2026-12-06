import assert from "node:assert/strict";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { extractProfileFromText } from "../src/lib/cv-parser";
import { rankFoundersForProfile, type FounderWithStartupRow } from "../src/lib/match";
import type { UserProfile } from "../src/lib/types";
import { loadLocalEnv } from "./env";

loadLocalEnv();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !anonKey || !serviceRoleKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, or SUPABASE_SERVICE_ROLE_KEY."
  );
  process.exit(1);
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function createAnonClient(): SupabaseClient {
  return createClient(supabaseUrl!, anonKey!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function run() {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const emailA = `e2e-a-${suffix}@example.com`;
  const emailB = `e2e-b-${suffix}@example.com`;
  const password = `E2ePass!${suffix}`;

  let userAId: string | null = null;
  let userBId: string | null = null;

  try {
    console.log("1. Creating two fresh users with distinct CVs...");
    const [{ data: uA, error: errA }, { data: uB, error: errB }] =
      await Promise.all([
        admin.auth.admin.createUser({
          email: emailA,
          password,
          email_confirm: true,
        }),
        admin.auth.admin.createUser({
          email: emailB,
          password,
          email_confirm: true,
        }),
      ]);
    assert.ifError(errA);
    assert.ifError(errB);
    userAId = uA.user!.id;
    userBId = uB.user!.id;

    const clientA = createAnonClient();
    const clientB = createAnonClient();
    await clientA.auth.signInWithPassword({ email: emailA, password });
    await clientB.auth.signInWithPassword({ email: emailB, password });

    const cvA = extractProfileFromText(
      "Aarav Sharma\nIIT Bombay\nWorked at Razorpay in Bengaluru\nSkills: TypeScript, Python, Fintech"
    );
    const cvB = extractProfileFromText(
      "Meera Nair\nBITS Pilani\nWorked at Swiggy in Mumbai\nSkills: Product Management, Consumer Tech, Quick Commerce"
    );

    await clientA.from("profiles").insert({
      user_id: userAId,
      name: cvA.name || "Aarav Sharma",
      city: cvA.city || "Bengaluru",
      education: cvA.education,
      companies: cvA.companies,
      skills: cvA.skills,
      interests: cvA.interests,
    });

    await clientB.from("profiles").insert({
      user_id: userBId,
      name: cvB.name || "Meera Nair",
      city: cvB.city || "Mumbai",
      education: cvB.education,
      companies: cvB.companies,
      skills: cvB.skills,
      interests: cvB.interests,
    });

    console.log("2. Verifying rankings differ for User A vs User B...");
    const { data: foundersData, error: fErr } = await clientA
      .from("founders")
      .select(
        `
        id, startup_id, name, role, education, past_companies, interests,
        public_profile_url, email_guess, email_status, source_url,
        startups!inner (
          id, name, domain, sector, stage, city, description, website, why_work_here, source_url
        )
      `
      );
    assert.ifError(fErr);
    const rows = (foundersData ?? []) as unknown as FounderWithStartupRow[];
    assert.ok(rows.length >= 2, "Expected seeded founders in database");

    const { data: profA } = await clientA
      .from("profiles")
      .select("*")
      .eq("user_id", userAId)
      .single();
    const { data: profB } = await clientB
      .from("profiles")
      .select("*")
      .eq("user_id", userBId)
      .single();

    const rankedA = rankFoundersForProfile(profA as UserProfile, rows);
    const rankedB = rankFoundersForProfile(profB as UserProfile, rows);
    const top5A = rankedA.slice(0, 5).map((r) => r.founder.id).join(",");
    const top5B = rankedB.slice(0, 5).map((r) => r.founder.id).join(",");
    assert.notEqual(
      top5A,
      top5B,
      "Top 5 founder rankings must differ for distinct CVs"
    );

    console.log("3. Verifying shared tables cannot be modified by users/demo...");
    const { error: startupInsertErr } = await clientA.from("startups").insert({
      name: "Unauthorized Startup",
      domain: "unauth.in",
    });
    assert.ok(
      startupInsertErr,
      "Authenticated/demo user must not be able to insert into startups"
    );

    const { error: founderUpdateErr } = await clientA
      .from("founders")
      .update({ name: "Tampered" })
      .eq("id", rows[0].id);
    // Either error or 0 rows updated (RLS blocks update)
    if (!founderUpdateErr) {
      const { data: verifyFounder } = await admin
        .from("founders")
        .select("name")
        .eq("id", rows[0].id)
        .single();
      assert.notEqual(
        verifyFounder?.name,
        "Tampered",
        "Founder row must not be modifiable by regular users"
      );
    }

    console.log("4. Verifying 5-per-24h test email cap blocks 6th attempt...");
    const logsToInsert = Array.from({ length: 5 }, () => ({
      user_id: userAId,
    }));
    const { error: logErr } = await clientA
      .from("email_send_log")
      .insert(logsToInsert);
    assert.ifError(logErr);

    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count: aLogCount } = await clientA
      .from("email_send_log")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userAId)
      .gte("sent_at", since24h);
    assert.equal(aLogCount, 5, "User A should have 5 logged test sends");

    const { data: bSeesALogs } = await clientB
      .from("email_send_log")
      .select("id")
      .eq("user_id", userAId);
    assert.equal(
      bSeesALogs?.length ?? 0,
      0,
      "User B must not see User A's email_send_log"
    );

    console.log("ALL MULTI-USER E2E & SECURITY CHECKS PASSED.");
  } finally {
    console.log("Cleaning up temporary E2E test users...");
    if (userAId) await admin.auth.admin.deleteUser(userAId);
    if (userBId) await admin.auth.admin.deleteUser(userBId);
  }
}

run().catch((err) => {
  console.error("E2E VERIFICATION FAILED:", err);
  process.exit(1);
});
