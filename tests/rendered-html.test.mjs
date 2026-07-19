import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import test from "node:test";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const cliPath = fileURLToPath(
  new URL("../node_modules/vinext/dist/cli.js", import.meta.url),
);
const port = 4400 + (process.pid % 1000);
const baseUrl = `http://localhost:${port}`;
let server;
let serverOutput = "";

async function waitForServer() {
  for (let attempt = 0; attempt < 90; attempt += 1) {
    if (server?.exitCode !== null) {
      throw new Error(`vinext dev stopped before startup:\n${serverOutput}`);
    }
    try {
      const response = await fetch(baseUrl);
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`vinext dev did not become ready:\n${serverOutput}`);
}

test.before(async () => {
  server = spawn(process.execPath, [cliPath, "dev", "--port", String(port)], {
    cwd: projectRoot,
    env: { ...process.env, NODE_ENV: "development" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", (chunk) => {
    serverOutput += chunk.toString();
  });
  server.stderr.on("data", (chunk) => {
    serverOutput += chunk.toString();
  });
  await waitForServer();
});

test.after(async () => {
  if (!server || server.exitCode !== null) return;
  server.kill("SIGTERM");
  await Promise.race([
    once(server, "exit"),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]);
});

test("server-renders the Korean public landing page", async () => {
  const response = await fetch(baseUrl, {
    headers: { accept: "text/html" },
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="ko">/);
  assert.match(html, /href="\/meet-someone"/);
  assert.match(html, /href="\/about"/);
  assert.match(html, /href="\/principles"/);
  assert.doesNotMatch(html, /react-loading-skeleton|Building your site/i);
  assert.doesNotMatch(html, /\b(?:followers?|views?|likes?)\b/i);
});

test("ships accessibility and privacy defaults in the rendered shell", async () => {
  const response = await fetch(baseUrl, {
    headers: { accept: "text/html" },
  });
  const html = await response.text();

  assert.match(html, /href="#main-content"/);
  assert.match(html, /id="main-content"/);
  assert.match(html, /name="robots" content="noindex, nofollow"/);
  assert.match(html, /name="viewport"/);
});
