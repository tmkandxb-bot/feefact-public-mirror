import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hasWaitlistUnlock, submitWaitlist } from "./waitlist";

describe("calculator waitlist", () => {
  const request = vi.fn<typeof fetch>();
  const storage = new Map<string, string>();

  beforeEach(() => {
    storage.clear();
    request.mockReset();
    vi.stubEnv("NEXT_PUBLIC_WAITLIST_URL", undefined);
    vi.stubGlobal("fetch", request);
    vi.stubGlobal("window", { localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    } });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each([
    "", "not-an-email", "one@example", "one@@example.com", "name@example..com", "first last@example.com",
    "alice@exam,ple.com", "ali,ce@example.com", "alice@exam_ple.com", "alice@example.c", "alice@example.c0m",
  ])(
    "rejects invalid email %j before submitting", async email => {
      await expect(submitWaitlist(email, "batch-sku-profit")).rejects.toThrow("Enter a valid email address.");
      expect(request).not.toHaveBeenCalled();
      expect(hasWaitlistUnlock()).toBe(false);
    },
  );

  it("POSTs the normalized email and source and persists an unlock only after a 2xx with ok: true", async () => {
    let resolveRequest!: (response: Response) => void;
    request.mockReturnValue(new Promise(resolve => { resolveRequest = resolve; }));
    const submission = submitWaitlist(" One+SKU@Example.COM ", "calculator:stripe");
    expect(request).toHaveBeenCalledWith("https://feefact.com/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "one+sku@example.com", source: "calculator:stripe" }),
    });
    expect(hasWaitlistUnlock()).toBe(false);

    resolveRequest(Response.json({ ok: true }));
    await submission;
    expect(hasWaitlistUnlock()).toBe(true);
    expect([...storage.values()]).toEqual(["true"]);
  });

  it("uses the full configured URL without appending a path", async () => {
    const url = "https://preview.example.test/signup?campaign=calculator";
    vi.stubEnv("NEXT_PUBLIC_WAITLIST_URL", url);
    request.mockResolvedValue(Response.json({ ok: true }));

    await submitWaitlist("one@example.com", "batch-sku-profit");

    expect(request).toHaveBeenCalledWith(url, expect.objectContaining({ method: "POST" }));
    expect(hasWaitlistUnlock()).toBe(true);
  });

  it("stays locked on an HTTP error", async () => {
    request.mockResolvedValue(Response.json({ ok: true }, { status: 503 }));
    await expect(submitWaitlist("one@example.com", "batch-sku-profit")).rejects.toThrow("Could not join the waitlist.");
    expect(hasWaitlistUnlock()).toBe(false);
  });

  it.each([
    ["ok: false", () => Response.json({ ok: false })],
    ["a truthy non-boolean ok", () => Response.json({ ok: "true" })],
    ["missing ok", () => Response.json({})],
    ["a non-JSON body", () => new Response("<html>Not a waitlist response</html>")],
  ])("stays locked on a 2xx with %s", async (_description, response) => {
    request.mockResolvedValue(response());
    await expect(submitWaitlist("one@example.com", "batch-sku-profit")).rejects.toThrow("Could not join the waitlist.");
    expect(hasWaitlistUnlock()).toBe(false);
  });

  it.each(["user@example.xn--p1ai", "user@пример.рф", "user@example.भारत", "user@i̇stanbul.com"])("accepts internationalized email domain %s", async email => {
    request.mockResolvedValue(Response.json({ ok: true }));
    await expect(submitWaitlist(email, "batch-sku-profit")).resolves.toBeUndefined();
    expect(request).toHaveBeenCalledWith(expect.stringMatching(/\/api\/waitlist$/), expect.objectContaining({
      body: JSON.stringify({ email, source: "batch-sku-profit" }),
    }));
    expect(hasWaitlistUnlock()).toBe(true);
  });

  it("stays locked on a network error", async () => {
    request.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(submitWaitlist("one@example.com", "batch-sku-profit")).rejects.toThrow("Could not join the waitlist.");
    expect(hasWaitlistUnlock()).toBe(false);
  });
});
