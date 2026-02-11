import { assertEquals } from "@std/assert";
import { handler } from "./main.ts";

function req(url: string, init?: RequestInit): Request {
  return new Request(`http://localhost${url}`, init);
}

Deno.test("OPTIONS returns CORS headers", async () => {
  const res = await handler(req("/", { method: "OPTIONS" }));
  assertEquals(res.status, 200);
  assertEquals(res.headers.get("access-control-allow-origin"), "*");
  assertEquals(
    res.headers.get("access-control-allow-methods"),
    "GET,POST,OPTIONS",
  );
});

Deno.test("POST with invalid JSON returns 400", async () => {
  const res = await handler(
    req("/", {
      method: "POST",
      body: "not json",
      headers: { "content-type": "application/json" },
    }),
  );
  assertEquals(res.status, 400);
  const body = await res.json();
  assertEquals(body.error, "Invalid JSON body");
});

Deno.test("POST with missing slug returns 400", async () => {
  const res = await handler(
    req("/", {
      method: "POST",
      body: JSON.stringify({ url: "https://example.com" }),
      headers: { "content-type": "application/json" },
    }),
  );
  assertEquals(res.status, 400);
  const body = await res.json();
  assertEquals(body.error, "'slug' and 'url' are required");
});

Deno.test("POST with missing url returns 400", async () => {
  const res = await handler(
    req("/", {
      method: "POST",
      body: JSON.stringify({ slug: "test" }),
      headers: { "content-type": "application/json" },
    }),
  );
  assertEquals(res.status, 400);
  const body = await res.json();
  assertEquals(body.error, "'slug' and 'url' are required");
});

Deno.test("POST with invalid slug format returns 422", async () => {
  const res = await handler(
    req("/", {
      method: "POST",
      body: JSON.stringify({ slug: "invalid slug!", url: "https://example.com" }),
      headers: { "content-type": "application/json" },
    }),
  );
  assertEquals(res.status, 422);
  const body = await res.json();
  assertEquals(body.error, "Invalid slug format");
});

Deno.test("POST with invalid url returns 422", async () => {
  const res = await handler(
    req("/", {
      method: "POST",
      body: JSON.stringify({ slug: "valid-slug", url: "not-a-url" }),
      headers: { "content-type": "application/json" },
    }),
  );
  assertEquals(res.status, 422);
  const body = await res.json();
  assertEquals(body.error, "'url' must be an absolute URL");
});

Deno.test("POST with valid data creates a link", async () => {
  const res = await handler(
    req("/", {
      method: "POST",
      body: JSON.stringify({ slug: "test-create", url: "https://example.com" }),
      headers: { "content-type": "application/json" },
    }),
  );
  assertEquals(res.status, 201);
  const body = await res.json();
  assertEquals(body.slug, "test-create");
  assertEquals(body.url, "https://example.com");
});

Deno.test("POST with duplicate slug returns 409", async () => {
  const slug = "test-duplicate";
  // Create the first link
  await handler(
    req("/", {
      method: "POST",
      body: JSON.stringify({ slug, url: "https://example.com" }),
      headers: { "content-type": "application/json" },
    }),
  );
  // Try to create a second link with the same slug
  const res = await handler(
    req("/", {
      method: "POST",
      body: JSON.stringify({ slug, url: "https://other.com" }),
      headers: { "content-type": "application/json" },
    }),
  );
  assertEquals(res.status, 409);
  const body = await res.json();
  assertEquals(body.error, "Slug already exists");
});

Deno.test("GET with no slug returns 400", async () => {
  const res = await handler(req("/"));
  assertEquals(res.status, 400);
  const body = await res.json();
  assertEquals(body.message, "Provide a slug in the path or POST to create one.");
});

Deno.test("GET with nonexistent slug returns 404", async () => {
  const res = await handler(req("/no-such-slug"));
  assertEquals(res.status, 404);
  const body = await res.json();
  assertEquals(body.error, "Slug not found");
});

Deno.test("GET with existing slug redirects (301)", async () => {
  const slug = "test-redirect";
  const target = "https://example.com/destination";
  // Create a link first
  await handler(
    req("/", {
      method: "POST",
      body: JSON.stringify({ slug, url: target }),
      headers: { "content-type": "application/json" },
    }),
  );
  const res = await handler(req(`/${slug}`));
  assertEquals(res.status, 301);
  assertEquals(res.headers.get("location"), target);
});
