import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/* Fetching user-supplied URLs from the server: only public http(s) hosts, no internal networks. */

function privateV4(ip: string) {
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function privateIp(ip: string) {
  if (isIP(ip) === 4) return privateV4(ip);
  const v = ip.toLowerCase();
  const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return privateV4(mapped[1]);
  return v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe8") || v.startsWith("fe9") || v.startsWith("fea") || v.startsWith("feb") || v.startsWith("ff") || v.startsWith("64:ff9b");
}

export async function assertPublic(u: URL) {
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("Only http and https links are supported.");
  if (u.username || u.password) throw new Error("Links with credentials are not supported.");
  if (u.port && !["80", "443", "8080", "8443"].includes(u.port)) throw new Error("That port is not allowed.");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (/^(localhost|.*\.local|.*\.internal|metadata\.google\.internal)$/i.test(host)) throw new Error("That address is not public.");
  const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true, verbatim: true }).catch(() => []);
  if (!addrs.length) throw new Error("Could not find that website.");
  if (addrs.some((a) => privateIp(a.address))) throw new Error("That address is not public.");
}

/** fetch with manual, re-checked redirects, a timeout and a byte cap. */
export async function safeFetch(input: string, opts: { maxBytes: number; accept: string; timeoutMs?: number }) {
  let url = new URL(input);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 8000);
  try {
    for (let hop = 0; hop < 5; hop++) {
      await assertPublic(url);
      const res = await fetch(url, {
        redirect: "manual",
        signal: ctrl.signal,
        headers: { accept: opts.accept, "user-agent": "Mozilla/5.0 (compatible; BrandKitImporter/1.0)", "accept-language": "en,vi;q=0.8" },
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
        url = new URL(res.headers.get("location")!, url);
        continue;
      }
      if (!res.ok) throw new Error(`The site answered ${res.status}.`);
      const len = Number(res.headers.get("content-length") || 0);
      if (len > opts.maxBytes) throw new Error("File too large.");
      const reader = res.body?.getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      if (reader) {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          total += value.byteLength;
          if (total > opts.maxBytes) {
            await reader.cancel();
            break;
          }
          chunks.push(value);
        }
      }
      const buf = Buffer.concat(chunks);
      return { url, buf, type: (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase(), truncated: total > opts.maxBytes };
    }
    throw new Error("Too many redirects.");
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") throw new Error("The site took too long to answer.");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
