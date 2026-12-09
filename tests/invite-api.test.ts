import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/invite/route";

let ip = 0;
const ask = (body: unknown) =>
  POST(
    new Request("http://localhost/api/invite", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        // a new address each time, so the rate limit stays out of the way
        "x-forwarded-for": `10.0.0.${++ip}`,
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

describe("POST /api/invite", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("turns away what isn't an email, or a role it doesn't know", async () => {
    expect((await ask({ email: "nope", role: "founder" })).status).toBe(400);
    expect((await ask({ email: "a@b.co", role: "admin" })).status).toBe(400);
    expect((await ask("{not json")).status).toBe(400);
  });

  it("without a webhook, writes the request to the log", async () => {
    vi.stubEnv("INVITE_WEBHOOK_URL", "");
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const res = await ask({ email: " Maya@Example.com ", role: "founder" });
    expect(res.status).toBe(200);
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining("founder maya@example.com"),
    );
  });

  it("forwards to the webhook, with a line Slack and Discord show", async () => {
    vi.stubEnv("INVITE_WEBHOOK_URL", "https://hooks.example.com/x");
    const fetch = vi.fn(async () => new Response("ok"));
    vi.stubGlobal("fetch", fetch);
    const res = await ask({ email: "sam@example.com", role: "affiliate" });
    expect(res.status).toBe(200);
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://hooks.example.com/x");
    const sent = JSON.parse(String(init.body));
    expect(sent).toMatchObject({
      email: "sam@example.com",
      role: "affiliate",
      text: "New affiliate invite request: sam@example.com",
      content: "New affiliate invite request: sam@example.com",
    });
  });

  it("says so when the webhook fails", async () => {
    vi.stubEnv("INVITE_WEBHOOK_URL", "https://hooks.example.com/x");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("no", { status: 500 })),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await ask({ email: "sam@example.com", role: "founder" });
    expect(res.status).toBe(502);
  });

  it("tells a bot that fills the hidden field all went well, and sends nothing", async () => {
    vi.stubEnv("INVITE_WEBHOOK_URL", "https://hooks.example.com/x");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const res = await ask({
      email: "bot@example.com",
      role: "founder",
      website: "http://spam",
    });
    expect(res.status).toBe(200);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("slows down a flood from one address", async () => {
    vi.stubEnv("INVITE_WEBHOOK_URL", "");
    vi.spyOn(console, "log").mockImplementation(() => {});
    const once = () =>
      POST(
        new Request("http://localhost/api/invite", {
          method: "POST",
          headers: { "x-forwarded-for": "10.9.9.9" },
          body: JSON.stringify({ email: "a@example.com", role: "founder" }),
        }),
      );
    const codes = [];
    for (let i = 0; i < 6; i++) codes.push((await once()).status);
    expect(codes).toEqual([200, 200, 200, 200, 200, 429]);
  });
});
