// ============================================================
// BIG OAK TECHNOLOGIES, MVP server
//
//   bun run server.ts        (default: http://127.0.0.1:8787)
//
// Serves the static site plus four small APIs:
//   POST /api/audit          scan a URL, score it, estimate revenue at risk
//   GET  /api/report/:slug   the saved audit report (shareable link)
//   POST /api/lead           store an enquiry (with PDPPL consent record)
//   POST /api/event          funnel analytics
//   GET  /api/admin/*        internal pipeline dashboard (token protected)
//
// No dependencies, no third-party requests, one SQLite file.
// ============================================================

import { join, normalize, resolve, sep } from "node:path";
import { existsSync, statSync } from "node:fs";
import { runAudit, estimateRevenue } from "./audit";
import { saveLead, saveAudit, getAudit, summary, listLeads, setStage, track } from "./db";

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || "127.0.0.1";
const ROOT = resolve(import.meta.dir);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";
const WA_NUMBER = process.env.WA_NUMBER || "97466496866";

if (!ADMIN_TOKEN || ADMIN_TOKEN === "oak-demo" || ADMIN_TOKEN.length < 12) {
  console.error(
    "[big oak] Refusing to start. Set ADMIN_TOKEN to a private value of at least 12 characters, for example:\n" +
      "  ADMIN_TOKEN=$(openssl rand -hex 16) bun run server.ts",
  );
  process.exit(1);
}

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".mp4": "video/mp4",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

/** File types that are part of the public site. Everything else (source,
 *  databases, manifests, package files, logs) is not served. */
const PUBLIC_EXT = new Set([
  ".html", ".css", ".js", ".svg", ".webp", ".jpg", ".jpeg", ".png",
  ".ico", ".woff2", ".mp4", ".txt", ".xml", ".webmanifest",
]);

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const FAIL = (message: string, status = 400) => json({ ok: false, error: message }, status);

/** Cheap per-IP throttle so one visitor cannot burn the audit endpoint. */
const hits = new Map<string, number[]>();
function allow(ip: string, limit = 12, windowMs = 60 * 60 * 1000) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) return false;
  arr.push(now);
  hits.set(ip, arr);
  return true;
}

function ipOf(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
}

function clientIpHash(ip: string) {
  return new Bun.CryptoHasher("sha256").update(ip).digest("hex").slice(0, 16);
}

function newSlug() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

function waText(p: { name?: string; business?: string; site?: string; score?: number; gap?: number; service?: string }) {
  const lines = [`Hi Big Oak, I ran the Growth Audit.`];
  if (p.name) lines.push(`Name: ${p.name}`);
  if (p.business) lines.push(`Business: ${p.business}`);
  if (p.site) lines.push(`Website: ${p.site}`);
  if (typeof p.score === "number") lines.push(`Score: ${p.score}/100`);
  if (typeof p.gap === "number" && p.gap > 0)
    lines.push(`Estimated annual revenue at risk: QR ${Math.round(p.gap).toLocaleString("en-US")}`);
  if (p.service) lines.push(`Interested in: ${p.service}`);
  lines.push(`Please send me the full report and the fix list.`);
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
}

/**
 * Resolves a request to a file inside the web root, and only to a file the site
 * actually ships. The database (data/), the server source, dotfiles and logs
 * must never be downloadable, so anything outside the MIME list is refused.
 */
function safeStatic(pathname: string): string | null {
  let rel: string;
  try {
    rel = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (rel.includes("\0")) return null;
  if (rel === "/" || rel === "") rel = "/index.html";
  if (rel.endsWith("/")) rel += "index.html";

  const segments = rel.split("/").filter(Boolean);
  if (segments.some((s) => s.startsWith("."))) return null;
  if (["data", "node_modules"].includes((segments[0] || "").toLowerCase())) return null;

  const abs = normalize(join(ROOT, rel));
  if (abs !== ROOT && !abs.startsWith(ROOT + sep)) return null;
  if (!existsSync(abs)) return null;
  const st = statSync(abs);
  if (st.isDirectory()) {
    const idx = join(abs, "index.html");
    return existsSync(idx) ? idx : null;
  }
  if (!st.isFile()) return null;

  const dot = abs.lastIndexOf(".");
  const ext = dot === -1 ? "" : abs.slice(dot).toLowerCase();
  if (!PUBLIC_EXT.has(ext)) return null;
  return abs;
}

const server = Bun.serve({
  port: PORT,
  hostname: HOST,
  async fetch(req) {
    const url = new URL(req.url);
    const { pathname } = url;

    if (pathname === "/healthz") return json({ ok: true, uptime: process.uptime() });

    // ---------- API ----------
    if (pathname.startsWith("/api/")) {
      if (req.method === "OPTIONS") return new Response(null, { status: 204 });

      if (pathname === "/api/audit" && req.method === "POST") {
        const ip = ipOf(req);
        if (!allow(ip)) return FAIL("You have run several audits in a row. Message us on WhatsApp and we will send the full report.", 429);
        let body: any;
        try {
          body = await req.json();
        } catch {
          return FAIL("Invalid request.");
        }
        try {
          const audit = await runAudit(String(body.url || ""), { vertical: body.vertical });
          const revenue = estimateRevenue(audit, body);
          const slug = newSlug();
          audit.slug = slug;

          let leadId: number | null = null;
          if (body.phone || body.email) {
            leadId = saveLead({
              name: body.name,
              phone: body.phone,
              email: body.email,
              business: body.business || audit.finalUrl.replace(/^https?:\/\//, "").replace(/\/.*$/, ""),
              service: `Audit: ${body.vertical || "other"}`,
              message: body.message,
              page: "/audit.html",
              source: "growth-audit",
              score: audit.score,
              annualGap: revenue.annualGap,
              consent: !!body.consent,
              consentText: body.consentText,
              ip,
            });
          }

          saveAudit({
            slug,
            url: audit.url,
            finalUrl: audit.finalUrl,
            score: audit.score,
            grade: audit.grade,
            data: audit,
            revenue,
            leadId,
            ipHash: clientIpHash(ip),
          });
          track("audit_run", slug, "/audit.html", { score: audit.score, url: audit.finalUrl });

          return json({
            ok: true,
            slug,
            audit,
            revenue,
            whatsapp: waText({
              name: body.name,
              business: body.business,
              site: audit.finalUrl,
              score: audit.score,
              gap: revenue.annualGap,
              service: body.service,
            }),
          });
        } catch (e: any) {
          return FAIL(e?.message || "The audit could not be completed.", 422);
        }
      }

      if (pathname.startsWith("/api/report/") && req.method === "GET") {
        const slug = pathname.split("/").pop() || "";
        const rec = getAudit(slug);
        if (!rec) return FAIL("Report not found.", 404);
        return json({ ok: true, ...rec });
      }

      if (pathname === "/api/lead" && req.method === "POST") {
        const ip = ipOf(req);
        if (!allow(ip, 20)) return FAIL("Too many submissions. Please message us on WhatsApp.", 429);
        let body: any;
        try {
          body = await req.json();
        } catch {
          return FAIL("Invalid request.");
        }
        const phone = String(body.phone || "").trim();
        const email = String(body.email || "").trim();
        if (!phone && !email) return FAIL("A phone number or email is required.");
        const id = saveLead({
          name: body.name,
          phone,
          email,
          business: body.business,
          service: body.service,
          message: body.message,
          page: body.page,
          source: body.source || "site-form",
          score: body.score,
          annualGap: body.annualGap,
          consent: body.consent !== false,
          consentText: body.consentText,
          ip,
        });
        track("lead", body.slug, body.page, { service: body.service });
        return json({ ok: true, id, whatsapp: waText({ name: body.name, business: body.business, service: body.service }) });
      }

      if (pathname === "/api/event" && req.method === "POST") {
        try {
          const b: any = await req.json();
          if (b && typeof b.type === "string") track(b.type.slice(0, 40), b.slug, b.path, b.meta);
        } catch {
          /* fire-and-forget */
        }
        return json({ ok: true });
      }

      // ---------- admin ----------
      if (pathname.startsWith("/api/admin/")) {
        const token = req.headers.get("x-admin-token") || url.searchParams.get("token") || "";
        if (token !== ADMIN_TOKEN) return FAIL("Unauthorised.", 401);
        if (pathname === "/api/admin/summary") return json({ ok: true, ...summary() });
        if (pathname === "/api/admin/leads") return json({ ok: true, leads: listLeads(300) });
        const m = pathname.match(/^\/api\/admin\/leads\/(\d+)$/);
        if (m && req.method === "POST") {
          const body: any = await req.json().catch(() => ({}));
          const stages = ["new", "contacted", "audit_sent", "proposal", "won", "lost"];
          if (!stages.includes(body.stage)) return FAIL("Unknown stage.");
          setStage(Number(m[1]), body.stage);
          return json({ ok: true });
        }
        return FAIL("Not found.", 404);
      }

      return FAIL("Not found.", 404);
    }

    // ---------- static ----------
    const file = safeStatic(pathname);
    if (!file) return new Response("Not found", { status: 404 });
    const ext = file.slice(file.lastIndexOf(".")).toLowerCase();
    const headers: Record<string, string> = {
      "content-type": MIME[ext] || "application/octet-stream",
      "x-content-type-options": "nosniff",
    };
    if (ext === ".html") headers["cache-control"] = "no-cache";
    else if (ext === ".woff2" || ext === ".webp" || ext === ".jpg" || ext === ".png" || ext === ".svg")
      headers["cache-control"] = "public, max-age=604800";
    return new Response(Bun.file(file), { headers });
  },
  error(err) {
    console.error(err);
    return new Response("Server error", { status: 500 });
  },
});

console.log(`[big oak] http://${HOST}:${server.port}`);
console.log(`[big oak] audit:   http://${HOST}:${server.port}/audit.html`);
console.log(`[big oak] pipeline: http://${HOST}:${server.port}/dashboard.html`);
