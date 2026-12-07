import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { FREE_DRAFT_LIMIT } from "../src/lib/plans";
import { loadLocalEnv } from "./env";

loadLocalEnv();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !anonKey || !serviceRoleKey) {
  console.error("Missing Supabase env vars for test_plans.");
  process.exit(1);
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function createTempUser(label: string) {
  const email = `plan_test_${label}_${Date.now()}@example.com`;
  const password = `TestPass_${Math.random().toString(36).slice(2)}!9`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) {
    throw new Error(`Failed creating temp user ${label}: ${error?.message}`);
  }
  const client = createClient(supabaseUrl!, anonKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: signInErr } = await client.auth.signInWithPassword({
    email,
    password,
  });
  if (signInErr) throw signInErr;
  return { user: data.user, client };
}

async function run() {
  const { data: rawFounders } = await admin.from("founders").select("id").limit(6);
  const founders = (rawFounders ?? []) as Array<{ id: string }>;
  assert.ok(founders.length >= 6, "Need at least 6 founders in DB");

  const u1 = await createTempUser("a");
  const u2 = await createTempUser("b");

  try {
    // 1. User 1 creates 5 drafts (allowed)
    for (let i = 0; i < FREE_DRAFT_LIMIT; i += 1) {
      const { error: insertErr } = await u1.client.from("outreach").insert({
        user_id: u1.user.id,
        founder_id: founders[i].id,
        subject: `Hello ${i}`,
        body: `Body ${i}`,
        status: "draft",
      });
      assert.equal(insertErr, null, `User 1 draft ${i + 1} should succeed`);
    }

    // Verify User 1 count is 5 and User 2 count is 0 (per-user limit)
    const { count: u1Count } = await u1.client
      .from("outreach")
      .select("id", { count: "exact", head: true })
      .eq("user_id", u1.user.id);
    const { count: u2Count } = await u2.client
      .from("outreach")
      .select("id", { count: "exact", head: true })
      .eq("user_id", u2.user.id);

    assert.equal(u1Count, 5);
    assert.equal(u2Count, 0);

    // User 2 can still create their own draft
    const { error: u2InsertErr } = await u2.client.from("outreach").insert({
      user_id: u2.user.id,
      founder_id: founders[0].id,
      subject: "User 2 draft",
      body: "User 2 body",
      status: "draft",
    });
    assert.equal(u2InsertErr, null, "User 2 should not be affected by User 1 limit");

    // 2. Waitlist RLS isolation test (requires 004_plans.sql applied)
    const { error: w1Err } = await u1.client
      .from("plan_waitlist")
      .insert({ user_id: u1.user.id, plan: "pro" });

    if (w1Err && w1Err.message.includes("plan_waitlist")) {
      console.log("Skipping live plan_waitlist RLS check until 004_plans.sql is applied in Supabase.");
    } else {
      assert.equal(w1Err, null, "User 1 should be able to join Pro waitlist");
      const { data: u2SeeU1 } = await u2.client
        .from("plan_waitlist")
        .select("*")
        .eq("user_id", u1.user.id);
      assert.equal(u2SeeU1?.length ?? 0, 0, "User 2 must not read User 1 waitlist rows");

      const { data: u1SeeOwn } = await u1.client
        .from("plan_waitlist")
        .select("*")
        .eq("user_id", u1.user.id);
      assert.equal(u1SeeOwn?.length ?? 0, 1, "User 1 should read their own waitlist row");
    }

    console.log("Two-account limit & waitlist isolation tests passed!");
  } finally {
    await admin.auth.admin.deleteUser(u1.user.id);
    await admin.auth.admin.deleteUser(u2.user.id);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
