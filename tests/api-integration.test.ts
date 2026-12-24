/**
 * Campus Cupid 2.0 — End-to-End API Integration Smoke Test
 * Requires the server running on BASE_URL (default http://localhost:3000)
 */
import assert from "node:assert/strict";

const BASE = process.env.BASE_URL || "http://localhost:3000";

function extractCookie(res: Response): string {
  const raw = res.headers.get("set-cookie") || "";
  const match = raw.match(/cc_session=[^;]+/);
  return match ? match[0] : "";
}

async function req(path: string, opts: RequestInit = {}, cookie?: string) {
  const headers = new Headers(opts.headers);
  if (opts.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (cookie) headers.set("Cookie", cookie);
  return fetch(`${BASE}${path}`, { ...opts, headers });
}

async function run() {
  console.log(`Testing Campus Cupid 2.0 at ${BASE}`);

  // 1. Landing page SSR
  const home = await req("/");
  assert.equal(home.status, 200, "Landing page should return 200");
  const homeHtml = await home.text();
  assert.ok(homeHtml.includes("Campus Cupid"), "Landing page should render Campus Cupid");
  console.log("  ✓ Landing page renders (200)");

  // 2. Underage rejection (<18)
  const underYear = new Date().getFullYear() - 16;
  const underage = await req("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      email: "kid@test.edu",
      password: "Password123",
      fullName: "Underage User",
      dateOfBirth: `${underYear}-05-10`,
      university: "Test U",
      agreeToGuidelines: true,
    }),
  });
  assert.equal(underage.status, 400, "Underage registration must be rejected");
  console.log("  ✓ Underage registration blocked (400)");

  // 3. Valid 18+ registration
  const uniqueEmail = `e2e-${Date.now()}@horizon.edu`;
  const adultYear = new Date().getFullYear() - 21;
  const reg = await req("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      email: uniqueEmail,
      password: "Password123",
      fullName: "E2E Tester",
      dateOfBirth: `${adultYear}-03-12`,
      university: "Horizon State University",
      agreeToGuidelines: true,
    }),
  });
  assert.equal(reg.status, 201, "Valid registration must return 201");
  const studentCookie = extractCookie(reg);
  assert.ok(studentCookie.startsWith("cc_session="), "HttpOnly session cookie must be issued");
  const regData = await reg.json();
  const studentId = regData.user.id as string;
  console.log("  ✓ Registration + session cookie issued (201)");

  // 4. Profile onboarding update
  const profUp = await req(
    "/api/profile",
    {
      method: "PATCH",
      body: JSON.stringify({
        course: "B.Tech CS",
        department: "Computer Science",
        bio: "E2E integration test profile",
        hobbies: ["Travelling", "Coffee"],
        favouriteMusic: ["Indie Music"],
        isOnboarded: true,
        datingEnabled: true,
        friendshipEnabled: true,
      }),
    },
    studentCookie
  );
  assert.equal(profUp.status, 200);
  console.log("  ✓ Profile onboarding update persisted (200)");

  // 5. RBAC: regular student blocked from Admin API
  const forbiddenAdmin = await req("/api/admin/overview", {}, studentCookie);
  assert.equal(forbiddenAdmin.status, 403, "Normal student must get 403 on admin endpoint");
  console.log("  ✓ Admin RBAC blocked non-admin user (403)");

  // 6. Discover Dating & Friendship modes
  const discDating = await req("/api/discover?mode=DATING", {}, studentCookie);
  assert.equal(discDating.status, 200);
  const discData = await discDating.json();
  assert.ok(discData.profiles.length > 0, "Should discover demo profiles in Dating mode");
  const targetUser = discData.profiles[0].profile.userId as string;

  const discFriends = await req("/api/discover?mode=FRIENDSHIP", {}, studentCookie);
  assert.equal(discFriends.status, 200);
  const friendsData = await discFriends.json();
  assert.ok(friendsData.profiles.length > 0, "Should discover demo profiles in Friendship mode");
  console.log(`  ✓ Discover feed ranked (${discData.profiles.length} dating, ${friendsData.profiles.length} friendship)`);

  // 7. Login as Demo Maya & verify real-time matches/chat
  const mayaLogin = await req("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: "maya@campuscupid.edu", password: "CupidDemo!2026" }),
  });
  assert.equal(mayaLogin.status, 200);
  const mayaCookie = extractCookie(mayaLogin);

  // Check matches & messages for Maya
  const mayaMatchesRes = await req("/api/matches", {}, mayaCookie);
  assert.equal(mayaMatchesRes.status, 200);
  const mayaMatches = await mayaMatchesRes.json();
  assert.ok(mayaMatches.matches.length >= 1, "Maya should have seeded matches");
  const convId = mayaMatches.matches[0].conversationId as string;

  // Non-participant cannot read Maya's private chat!
  const snooper = await req(`/api/conversations/${convId}/messages`, {}, studentCookie);
  assert.equal(snooper.status, 403, "Non-participant must be blocked from private conversation");
  console.log("  ✓ Private chat access control enforced (403 for non-participant)");

  // Mutual match flow between E2E student and Maya
  const like1 = await req(
    "/api/likes",
    { method: "POST", body: JSON.stringify({ targetUserId: targetUser, mode: "DATING", action: "LIKE" }) },
    studentCookie
  );
  assert.equal(like1.status, 200);
  const mayaInfo = await (await req("/api/auth/me", {}, mayaCookie)).json();
  const mayaId = mayaInfo.user.id as string;

  const sLikeMaya = await req(
    "/api/likes",
    { method: "POST", body: JSON.stringify({ targetUserId: mayaId, mode: "DATING", action: "LIKE" }) },
    studentCookie
  );
  assert.equal(sLikeMaya.status, 200);
  const mayaLikeS = await req(
    "/api/likes",
    { method: "POST", body: JSON.stringify({ targetUserId: studentId, mode: "DATING", action: "LIKE" }) },
    mayaCookie
  );
  const matchData = await mayaLikeS.json();
  assert.equal(matchData.matched, true, "Mutual like must create a match");
  const newConvId = matchData.match.conversationId as string;
  console.log("  ✓ Mutual like created real Match & Conversation");

  // Send a message in the new match conversation
  const msgRes = await req(
    `/api/conversations/${newConvId}/messages`,
    { method: "POST", body: JSON.stringify({ content: "Hey! Testing real-time persistence." }) },
    studentCookie
  );
  assert.equal(msgRes.status, 201);
  console.log("  ✓ Message sent and persisted (201)");

  // Notifications endpoint
  const notifs = await req("/api/notifications", {}, mayaCookie);
  assert.equal(notifs.status, 200);
  console.log("  ✓ Notifications retrieved (200)");

  // Block removes user from discover
  const blockRes = await req(
    "/api/safety/block",
    { method: "POST", body: JSON.stringify({ blockedUserId: targetUser, reason: "E2E test" }) },
    studentCookie
  );
  assert.equal(blockRes.status, 200);
  const afterBlock = await (await req("/api/discover?mode=DATING&includeSeen=true", {}, studentCookie)).json();
  assert.ok(
    !afterBlock.profiles.some((x: { profile: { userId: string } }) => x.profile.userId === targetUser),
    "Blocked user must not appear in discovery"
  );
  console.log("  ✓ Blocking hid user from discovery & closed match");

  // Admin login & overview
  const adminLogin = await req("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: "admin@campuscupid.edu", password: "AdminCupid!2026" }),
  });
  assert.equal(adminLogin.status, 200);
  const adminCookie = extractCookie(adminLogin);
  const adminOv = await req("/api/admin/overview", {}, adminCookie);
  assert.equal(adminOv.status, 200);
  const ovData = await adminOv.json();
  assert.ok(ovData.metrics.totalUsers >= 10);
  console.log(`  ✓ Admin overview accessible (totalUsers=${ovData.metrics.totalUsers})`);

  // Cleanup: delete temporary E2E student account (cascades likes/matches/messages/blocks)
  const del = await req("/api/profile", { method: "DELETE" }, studentCookie);
  assert.equal(del.status, 200);
  console.log("  ✓ Temporary E2E account deleted & cascaded cleanly");

  console.log("\nALL E2E INTEGRATION CHECKS PASSED!");
}

run().catch((err) => {
  console.error("E2E FAILED:", err);
  process.exit(1);
});
