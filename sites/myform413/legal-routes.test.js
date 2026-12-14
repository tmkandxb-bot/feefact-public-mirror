import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, expect, it } from "vitest";

const site = process.env.MF413_STATIC_DIR || fileURLToPath(new URL(".", import.meta.url));
const host = "127.0.0.1";

async function readPage(file) {
  try {
    return await readFile(join(site, file), "utf8");
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return null;
    throw error;
  }
}

const server = createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, `http://${host}`);
    const page = await readPage(pathname.endsWith("/") ? `${pathname}index.html` : pathname);
    const notFound = page === null ? await readPage("404.html") : null;
    response.writeHead(notFound === null ? 200 : 404, { "Content-Type": "text/html; charset=utf-8" });
    response.end(page ?? notFound ?? await readPage("index.html"));
  } catch {
    response.writeHead(500).end();
  }
});

let origin;
beforeAll(async () => {
  await once(server.listen(0, host), "listening");
  origin = `http://${host}:${server.address().port}`;
});

afterAll(async () => {
  if (server.listening) await new Promise((resolve) => server.close(resolve));
});

function textOf(html, tag) {
  return (html.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"))?.[1] ?? "")
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

it("serves the homepage and three distinct legal pages at their public URLs", async () => {
  const routes = [
    ["/", /SBA Form 413 Personal Financial Statement Generator/, /SBA Form 413/],
    ["/terms/", /^Terms of Use \| MyForm413$/, /not affiliated with, endorsed by, or approved by/],
    ["/privacy/", /^Privacy Policy \| MyForm413$/, /request deletion of order-related records/],
    ["/refund/", /^Refund Policy \| MyForm413$/, /We refund the duplicate payment/],
  ];
  const titles = new Set();
  const bodies = new Set();

  for (const [path, expectedTitle, expectedBody] of routes) {
    const response = await fetch(origin + path, { redirect: "manual" });
    expect(response.status, path).toBe(200);
    expect(response.headers.get("content-type"), path).toMatch(/^text\/html\b/);
    const html = await response.text();
    const title = textOf(html, "title");
    const body = textOf(html, "body");
    expect(title, path).toMatch(expectedTitle);
    expect(body, path).toMatch(expectedBody);
    titles.add(title);
    bodies.add(body);
  }

  expect(titles.size).toBe(routes.length);
  expect(bodies.size).toBe(routes.length);
});

it("serves the root 404 page, not the homepage, at an unknown URL", async () => {
  const response = await fetch(`${origin}/missing-${randomUUID()}/`, { redirect: "manual" });
  expect(response.status).toBe(404);
  const html = await response.text();
  expect(textOf(html, "title")).toBe("Page Not Found | MyForm413");
  expect(textOf(html, "body")).toContain("We couldn't find the page you requested.");
});
