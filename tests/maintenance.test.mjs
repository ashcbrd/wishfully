import assert from "node:assert/strict";
import { test } from "node:test";
import { runMaintenance } from "../deploy/maintenance/job.mjs";

const config = {
  origin: "https://wishfully.example",
  secret: "synthetic-maintenance-secret-for-testing",
};

test("maintenance authenticates both requests, blocks redirects and verifies health", async () => {
  const calls = [];
  await runMaintenance({
    ...config,
    fetchImpl: async (url, options) => {
      calls.push({ url: String(url), options });
      return Response.json({ healthy: true });
    },
  });
  assert.deepEqual(
    calls.map((call) => call.url),
    [config.origin + "/api/jobs", config.origin + "/api/health"],
  );
  assert.equal(calls[0].options.method, "POST");
  for (const { options } of calls) {
    assert.equal(options.headers.Authorization, `Bearer ${config.secret}`);
    assert.equal(options.redirect, "error");
    assert.ok(options.signal instanceof AbortSignal);
  }
  assert.equal(calls[0].options.signal, calls[1].options.signal);
});

test("invalid destinations and missing secrets make no network requests", async () => {
  for (const overrides of [
    { origin: "http://wishfully.example" },
    { origin: "https://user:password@wishfully.example" },
    { origin: "https://wishfully.example/other" },
    { origin: "https://wishfully.example/?secret=unsafe" },
    { origin: "https://wishfully.example/#fragment" },
    { origin: undefined },
    { secret: undefined },
    { secret: "short" },
  ]) {
    let called = false;
    await assert.rejects(
      runMaintenance({
        ...config,
        ...overrides,
        fetchImpl: async () => {
          called = true;
        },
      }),
    );
    assert.equal(called, false);
  }
});

test("failed maintenance stops before checking health", async () => {
  let calls = 0;
  await assert.rejects(
    runMaintenance({
      ...config,
      fetchImpl: async () => {
        calls++;
        return new Response("failure", { status: 503 });
      },
    }),
  );
  assert.equal(calls, 1);
});

test("a stale heartbeat or failed health request fails the run", async () => {
  for (const health of [
    Response.json({ healthy: false }),
    new Response("Unavailable", { status: 503 }),
  ]) {
    let calls = 0;
    await assert.rejects(
      runMaintenance({
        ...config,
        fetchImpl: async () => (++calls === 1 ? Response.json({}) : health),
      }),
    );
    assert.equal(calls, 2);
  }
});
