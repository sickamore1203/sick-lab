import { createHash, timingSafeEqual } from "node:crypto";

/** Shared request checks for the toolkit API routes. */

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

const digest = (s: string) => createHash("sha256").update(s).digest();

/** TOOLKIT_PASSWORD is optional; when set, every call must carry it in x-toolkit-key. */
export function checkAccess(req: Request): Response | null {
  const origin = req.headers.get("origin");
  if (origin) {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    try {
      if (!host || new URL(origin).host !== host) return json({ error: "Cross-origin requests are not allowed." }, 403);
    } catch {
      return json({ error: "Bad origin." }, 403);
    }
  }
  const pass = process.env.TOOLKIT_PASSWORD;
  if (pass) {
    const given = req.headers.get("x-toolkit-key") ?? "";
    if (!timingSafeEqual(digest(given), digest(pass))) return json({ error: "Wrong or missing toolkit password.", code: "locked" }, 401);
  }
  return null;
}

export const locked = () => !!process.env.TOOLKIT_PASSWORD;
