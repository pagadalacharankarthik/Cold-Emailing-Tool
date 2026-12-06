import assert from "node:assert/strict";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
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
  const emailA = `rls-a-${suffix}@example.com`;
  const emailB = `rls-b-${suffix}@example.com`;
  const password = `RlsTest!${suffix}`;

  let userAId: string | null = null;
  let userBId: string | null = null;

  try {
    console.log("1. Creating temporary test users A and B...");
    const { data: userAData, error: errA } = await admin.auth.admin.createUser({
      email: emailA,
      password,
      email_confirm: true,
    });
    if (errA || !userAData.user) {
      throw new Error(`Failed to create user A: ${errA?.message}`);
    }
    userAId = userAData.user.id;

    const { data: userBData, error: errB } = await admin.auth.admin.createUser({
      email: emailB,
      password,
      email_confirm: true,
    });
    if (errB || !userBData.user) {
      throw new Error(`Failed to create user B: ${errB?.message}`);
    }
    userBId = userBData.user.id;

    const clientA = createAnonClient();
    const { error: signInAErr } = await clientA.auth.signInWithPassword({
      email: emailA,
      password,
    });
    assert.ifError(signInAErr);

    const clientB = createAnonClient();
    const { error: signInBErr } = await clientB.auth.signInWithPassword({
      email: emailB,
      password,
    });
    assert.ifError(signInBErr);

    const anonClient = createAnonClient();

    // Find a founder_id to test outreach against
    const { data: founders, error: founderLookupErr } = await admin
      .from("founders")
      .select("id")
      .limit(1);
    if (founderLookupErr) {
      throw new Error(`Failed to query founders: ${founderLookupErr.message}`);
    }
    if (!founders || founders.length === 0) {
      throw new Error("No founders in database to test outreach RLS.");
    }
    const founderId = founders[0].id as string;

    console.log("2. Testing anonymous access (should get 0 rows / denied)...");
    const { data: anonStartups } = await anonClient
      .from("startups")
      .select("id")
      .limit(5);
    assert.equal(
      anonStartups?.length ?? 0,
      0,
      "Anonymous client must not read startups"
    );

    const { data: anonFounders } = await anonClient
      .from("founders")
      .select("id")
      .limit(5);
    assert.equal(
      anonFounders?.length ?? 0,
      0,
      "Anonymous client must not read founders"
    );

    const { data: anonProfiles } = await anonClient
      .from("profiles")
      .select("id")
      .limit(5);
    assert.equal(
      anonProfiles?.length ?? 0,
      0,
      "Anonymous client must not read profiles"
    );

    const { data: anonOutreach } = await anonClient
      .from("outreach")
      .select("id")
      .limit(5);
    assert.equal(
      anonOutreach?.length ?? 0,
      0,
      "Anonymous client must not read outreach"
    );

    console.log("3. Testing authenticated read on startups and founders...");
    const { data: authFounders, error: authFoundersErr } = await clientA
      .from("founders")
      .select("id")
      .limit(1);
    assert.ifError(authFoundersErr);
    assert.ok(
      (authFounders?.length ?? 0) > 0,
      "Authenticated user should read founders"
    );

    console.log("4. Creating profiles for User A and User B...");
    const { data: profA, error: profAErr } = await clientA
      .from("profiles")
      .insert({
        user_id: userAId,
        name: "User A",
        skills: ["TypeScript"],
      })
      .select("id, user_id, name")
      .single();
    assert.ifError(profAErr);
    assert.equal(profA.user_id, userAId);

    const { data: profB, error: profBErr } = await clientB
      .from("profiles")
      .insert({
        user_id: userBId,
        name: "User B",
        skills: ["Python"],
      })
      .select("id, user_id, name")
      .single();
    assert.ifError(profBErr);
    assert.equal(profB.user_id, userBId);

    console.log("5. Verifying User A cannot read or update User B's profile...");
    const { data: aReadsBProfile, error: aReadsBProfErr } = await clientA
      .from("profiles")
      .select("id, user_id, name")
      .eq("user_id", userBId);
    assert.ifError(aReadsBProfErr);
    assert.equal(
      aReadsBProfile?.length ?? 0,
      0,
      "User A must not read User B's profile"
    );

    const { data: aUpdatesBProfile } = await clientA
      .from("profiles")
      .update({ name: "Hacked by A" })
      .eq("user_id", userBId)
      .select("id");
    assert.equal(
      aUpdatesBProfile?.length ?? 0,
      0,
      "User A must not update User B's profile"
    );

    console.log("6. Creating outreach, status_history, shortlist, and send log for User A and User B...");
    const { data: outA, error: outAErr } = await clientA
      .from("outreach")
      .insert({
        user_id: userAId,
        founder_id: founderId,
        status: "draft",
        notes: "A private note",
        subject: "Hello from A",
        body: "Body A",
      })
      .select("id, user_id")
      .single();
    assert.ifError(outAErr);
    assert.equal(outA.user_id, userAId);

    const { data: outB, error: outBErr } = await clientB
      .from("outreach")
      .insert({
        user_id: userBId,
        founder_id: founderId,
        status: "draft",
        notes: "B private note",
        subject: "Hello from B",
        body: "Body B",
      })
      .select("id, user_id")
      .single();
    assert.ifError(outBErr);
    assert.equal(outB.user_id, userBId);

    const { error: histBErr } = await clientB.from("status_history").insert({
      user_id: userBId,
      outreach_id: outB.id,
      from_status: null,
      to_status: "draft",
    });
    assert.ifError(histBErr);

    const { error: shortBErr } = await clientB.from("shortlist").insert({
      user_id: userBId,
      founder_id: founderId,
    });
    assert.ifError(shortBErr);

    const { error: logBErr } = await clientB.from("email_send_log").insert({
      user_id: userBId,
    });
    assert.ifError(logBErr);

    console.log("7. Verifying duplicate outreach per (user_id, founder_id) is blocked...");
    const { error: dupOutErr } = await clientA.from("outreach").insert({
      user_id: userAId,
      founder_id: founderId,
      status: "draft",
      subject: "Duplicate A",
      body: "Body A2",
    });
    assert.ok(
      dupOutErr,
      "Duplicate (user_id, founder_id) outreach insert should fail unique constraint"
    );

    console.log("8. Verifying User A cannot read, update, or delete User B's outreach, history, shortlist, or send log...");
    const { data: aReadsBOut, error: aReadsBOutErr } = await clientA
      .from("outreach")
      .select("id, user_id, subject")
      .eq("id", outB.id);
    assert.ifError(aReadsBOutErr);
    assert.equal(
      aReadsBOut?.length ?? 0,
      0,
      "User A must not read User B's outreach"
    );

    const { data: aReadsBHist, error: aReadsBHistErr } = await clientA
      .from("status_history")
      .select("id")
      .eq("user_id", userBId);
    assert.ifError(aReadsBHistErr);
    assert.equal(
      aReadsBHist?.length ?? 0,
      0,
      "User A must not read User B's status_history"
    );

    const { data: aReadsBShort, error: aReadsBShortErr } = await clientA
      .from("shortlist")
      .select("id")
      .eq("user_id", userBId);
    assert.ifError(aReadsBShortErr);
    assert.equal(
      aReadsBShort?.length ?? 0,
      0,
      "User A must not read User B's shortlist"
    );

    const { data: aReadsBLog, error: aReadsBLogErr } = await clientA
      .from("email_send_log")
      .select("id")
      .eq("user_id", userBId);
    assert.ifError(aReadsBLogErr);
    assert.equal(
      aReadsBLog?.length ?? 0,
      0,
      "User A must not read User B's email_send_log"
    );

    const { data: aUpdatesBOut } = await clientA
      .from("outreach")
      .update({ subject: "Tampered" })
      .eq("id", outB.id)
      .select("id");
    assert.equal(
      aUpdatesBOut?.length ?? 0,
      0,
      "User A must not update User B's outreach"
    );

    const { data: aDeletesBOut } = await clientA
      .from("outreach")
      .delete()
      .eq("id", outB.id)
      .select("id");
    assert.equal(
      aDeletesBOut?.length ?? 0,
      0,
      "User A must not delete User B's outreach"
    );

    console.log("9. Verifying anonymous client still gets nothing after data exists...");
    const { data: anonProfAfter } = await anonClient
      .from("profiles")
      .select("id")
      .limit(5);
    assert.equal(anonProfAfter?.length ?? 0, 0);

    const { data: anonOutAfter } = await anonClient
      .from("outreach")
      .select("id")
      .limit(5);
    assert.equal(anonOutAfter?.length ?? 0, 0);

    console.log("ALL RLS ISOLATION TESTS PASSED.");
  } finally {
    console.log("Cleaning up temporary test users...");
    if (userAId) {
      await admin.auth.admin.deleteUser(userAId);
    }
    if (userBId) {
      await admin.auth.admin.deleteUser(userBId);
    }
  }
}

run().catch((err) => {
  console.error("RLS TEST FAILED:", err);
  process.exit(1);
});
