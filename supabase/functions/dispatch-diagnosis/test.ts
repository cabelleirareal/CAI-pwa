// test.ts - Teste local da Edge Function dispatch-diagnosis
// Roda com: deno run --allow-net test.ts

import { assertEquals } from "https://deno.land/std@0.208.0/assert/mod.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "http://localhost:54321";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const ACCESS_TOKEN = Deno.env.get("TEST_ACCESS_TOKEN") ?? "";

const DISPATCH_ENDPOINT = `${SUPABASE_URL}/functions/v1/dispatch-diagnosis`;

// Sample base64 image (1x1 pixel JPEG)
const SAMPLE_PHOTO_BASE64 =
  "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8VAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCwAA8A/9k=";

async function testMissingAuth() {
  console.log("\n📋 Test 1: Missing Authorization Header");
  const res = await fetch(DISPATCH_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ photoBase64: SAMPLE_PHOTO_BASE64 }),
  });

  assertEquals(res.status, 401);
  const data = await res.json();
  assertEquals(data.success, false);
  console.log("✅ Pass: Returns 401 Unauthorized");
}

async function testMissingPhoto() {
  console.log("\n📋 Test 2: Missing photoBase64");
  const res = await fetch(DISPATCH_ENDPOINT, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({}),
  });

  assertEquals(res.status, 400);
  const data = await res.json();
  assertEquals(data.success, false);
  console.log("✅ Pass: Returns 400 Bad Request");
}

async function testValidRequest() {
  if (!ACCESS_TOKEN) {
    console.warn(
      "⚠️  Skipping valid request test (set TEST_ACCESS_TOKEN env var)"
    );
    return;
  }

  console.log("\n📋 Test 3: Valid Request");
  const res = await fetch(DISPATCH_ENDPOINT, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      photoBase64: SAMPLE_PHOTO_BASE64,
      priority: 0,
    }),
  });

  assertEquals(res.status, 202);
  const data = await res.json();
  assertEquals(data.success, true);
  assertEquals(typeof data.job_id, "string");
  console.log("✅ Pass: Returns 202 with job_id");
  console.log(`   Job ID: ${data.job_id}`);
}

async function testCorsHeaders() {
  console.log("\n📋 Test 4: CORS Headers");
  const res = await fetch(DISPATCH_ENDPOINT, {
    method: "OPTIONS",
  });

  assertEquals(res.status, 204);
  assertEquals(res.headers.get("access-control-allow-origin"), "*");
  console.log("✅ Pass: CORS headers present");
}

async function testMethodNotAllowed() {
  console.log("\n📋 Test 5: Method Not Allowed");
  const res = await fetch(DISPATCH_ENDPOINT, {
    method: "GET",
  });

  assertEquals(res.status, 405);
  const data = await res.json();
  assertEquals(data.success, false);
  console.log("✅ Pass: Returns 405 for GET request");
}

async function runTests() {
  console.log("🚀 Starting dispatch-diagnosis Edge Function Tests\n");
  console.log(`Endpoint: ${DISPATCH_ENDPOINT}\n`);

  try {
    await testCorsHeaders();
    await testMissingAuth();
    await testMissingPhoto();
    await testMethodNotAllowed();
    await testValidRequest();

    console.log("\n✨ All tests passed!\n");
  } catch (error) {
    console.error("\n❌ Test failed:", error);
    Deno.exit(1);
  }
}

runTests();
