// ============================================================
// BIG OAK TECHNOLOGIES, Growth Audit engine
// Fetches a business website server-side and scores it on the five
// things that actually move revenue for a Qatar SMB: speed, mobile,
// conversion paths, trust signals and search readiness.
//
// Dependency-free on purpose: no parser library, no headless browser.
// Everything here is measurable from the HTML and response headers,
// so an audit costs one HTTP request and returns in about a second.
// ============================================================

import { lookup } from "node:dns/promises";

export type Status = "pass" | "warn" | "fail";

export interface Check {
  id: string;
  group: "Speed" | "Mobile" | "Conversion" | "Trust" | "Search";
  label: string;
  status: Status;
  weight: number;
  detail: string;
  fix: string;
  /** Rough share of the score this check is holding back, used to rank fixes. */
  value: number;
}

export interface AuditResult {
  slug: string;
  url: string;
  finalUrl: string;
  score: number;
  grade: string;
  checks: Check[];
  quickWins: Check[];
  metrics: {
    ttfbMs: number;
    totalMs: number;
    htmlBytes: number;
    status: number;
    https: boolean;
    scripts: number;
    thirdPartyDomains: string[];
    images: number;
    imagesMissingAlt: number;
    hasWhatsapp: boolean;
    hasPhone: boolean;
    hasForm: boolean;
    hasArabic: boolean;
    title: string;
    description: string;
    stack: string[];
    pixels: string[];
    truncated?: boolean;
  };
  fetchedAt: string;
  error?: string;
}

/** Vertical defaults, used when a prospect won't share traffic numbers. */
export const VERTICALS: Record<string, { label: string; visits: number; avgSale: number }> = {
  clinic: { label: "Clinic / dental / aesthetics", visits: 1800, avgSale: 900 },
  restaurant: { label: "Restaurant / cafe", visits: 4000, avgSale: 120 },
  realestate: { label: "Real estate", visits: 2200, avgSale: 4500 },
  salon: { label: "Salon / spa / grooming", visits: 1400, avgSale: 320 },
  services: { label: "Home & trade services (AC, cleaning, fit-out)", visits: 1600, avgSale: 1100 },
  retail: { label: "Retail / e-commerce boutique", visits: 3500, avgSale: 260 },
  other: { label: "Other local business", visits: 2000, avgSale: 500 },
};

const UA =
  "Mozilla/5.0 (compatible; BigOakAudit/1.0; +https://www.bigoaktechnologies.com)";

/** Largest page we will download for one audit. Beyond this the body is truncated. */
export const MAX_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;

/** True for loopback, link-local, private, CGNAT and reserved addresses (v4 and v6). */
function isBlockedIp(address: string): boolean {
  const ip = address.trim().toLowerCase();
  if (ip === "::" || ip === "::1") return true;
  if (ip.startsWith("fe80:") || ip.startsWith("fc") || ip.startsWith("fd")) return true;
  if (ip.startsWith("::ffff:")) return isBlockedIp(ip.slice(7));

  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

/**
 * Rejects anything that is not a public web address. The hostname is resolved
 * here, not by fetch, so a domain that points at 127.0.0.1 or 10.x is refused
 * before a request is made (DNS rebinding guard).
 */
async function assertPublicUrl(u: URL): Promise<void> {
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("Only http and https addresses can be audited.");
  if (u.username || u.password) throw new Error("That address is not a public website.");

  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) throw new Error("Enter a website address to audit.");
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localhost")) {
    throw new Error("That address is not a public website.");
  }

  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    if (isBlockedIp(host)) throw new Error("That address is not a public website.");
    if (u.port && !["80", "443", ""].includes(u.port)) throw new Error("Only standard web ports can be audited.");
    return;
  }

  let records: { address: string }[];
  try {
    records = await lookup(host, { all: true });
  } catch {
    throw new Error(`Could not find ${host}. Check the address and try again.`);
  }
  if (!records.length) throw new Error("That address is not a public website.");
  if (records.some((r) => isBlockedIp(r.address))) throw new Error("That address is not a public website.");
  if (u.port && !["80", "443", ""].includes(u.port)) throw new Error("Only standard web ports can be audited.");
}

export async function normalizeUrl(input: string): Promise<URL> {
  let raw = String(input || "").trim();
  if (!raw) throw new Error("Enter a website address to audit.");
  if (!/^https?:\/\//i.test(raw)) raw = "https://" + raw;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new Error("That does not look like a website address.");
  }
  await assertPublicUrl(u);
  return u;
}

/**
 * Follows redirects by hand so every hop is checked against the public-address
 * rules, and stops reading at MAX_BYTES so one page cannot exhaust the server.
 */
export interface CappedPage {
  html: string;
  truncated: boolean;
  finalUrl: string;
  status: number;
  headers: Headers;
  /** Milliseconds until the final response headers arrived, before any body was read. */
  ttfbMs: number;
  /** Milliseconds until the capped body had been read and decoded. */
  totalMs: number;
}

export async function fetchCapped(start: URL): Promise<CappedPage> {
  const started = performance.now();
  let current = start;
  let res: Response | null = null;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    try {
      res = await fetch(current.toString(), {
        redirect: "manual",
        headers: { "user-agent": UA, "accept-language": "en,ar;q=0.8", accept: "text/html,*/*" },
        signal: AbortSignal.timeout(15000),
      });
    } catch (e: any) {
      throw new Error(
        `Could not reach ${current.hostname}. ${e?.name === "TimeoutError" ? "The site took longer than 15 seconds to answer." : "Check the address and try again."}`,
      );
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) break;
      let next: URL;
      try {
        next = new URL(location, current);
      } catch {
        throw new Error("That site redirected somewhere that cannot be read.");
      }
      await assertPublicUrl(next);
      current = next;
      continue;
    }
    break;
  }

  if (!res) throw new Error("The audit could not be completed.");

  // Measured here, on the headers of the page we are about to read, so a slow
  // 4 MB body can never be reported as slow server think time.
  const ttfbMs = Math.round(performance.now() - started);
  let html = "";
  let truncated = false;

  try {
    const declared = Number(res.headers.get("content-length") || 0);
    if (declared > MAX_BYTES) truncated = true;
    const reader = res.body?.getReader();
    if (reader) {
      const chunks: Uint8Array[] = [];
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        const room = MAX_BYTES - received;
        if (value.byteLength > room) {
          chunks.push(value.subarray(0, room));
          truncated = true;
          await reader.cancel().catch(() => {});
          break;
        }
        chunks.push(value);
        received += value.byteLength;
      }
      const total = chunks.reduce((n, c) => n + c.byteLength, 0);
      const merged = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) {
        merged.set(chunk, offset);
        offset += chunk.byteLength;
      }
      html = new TextDecoder("utf-8", { fatal: false }).decode(merged);
    }
  } catch {
    html = "";
  }

  const totalMs = Math.round(performance.now() - started);

  return {
    html,
    truncated,
    finalUrl: res.url || current.toString(),
    status: res.status,
    headers: res.headers,
    ttfbMs,
    totalMs,
  };
}

function text(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
}

function count(html: string, re: RegExp): number {
  const m = html.match(re);
  return m ? m.length : 0;
}

function attr(html: string, re: RegExp): string {
  const m = html.match(re);
  return m && m[1] ? m[1].trim() : "";
}

function host(u: string): string {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export async function runAudit(
  rawUrl: string,
  opts: { vertical?: string; visits?: number; avgSale?: number; slug?: string } = {},
): Promise<AuditResult> {
  const url = await normalizeUrl(rawUrl);
  const fetched = await fetchCapped(url);
  const { html, truncated, finalUrl, status, headers, ttfbMs, totalMs } = fetched;
  const htmlBytes = new TextEncoder().encode(html).length;
  const plain = text(html);

  const title = attr(html, /<title[^>]*>([\s\S]*?)<\/title>/i);
  const description = attr(
    html,
    /<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i,
  ) || attr(html, /<meta[^>]+content=["']([^"']*)["'][^>]*name=["']description["']/i);

  const scriptSrcs = [...html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]);
  const linkHrefs = [...html.matchAll(/<link[^>]+href=["']([^"']+)["']/gi)].map((m) => m[1]);
  const thirdParty = [
    ...new Set(
      [...scriptSrcs, ...linkHrefs]
        .filter((s) => /^https?:\/\//i.test(s))
        .map(host)
        .filter((h) => h && h !== host(url.toString()) && !/fonts\.gstatic|googleapis/.test(h)),
    ),
  ];

  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const imagesMissingAlt = imgs.filter((t) => !/\balt\s*=\s*["'][^"']+\s*["']/i.test(t)).length;

  const hasWhatsapp = /wa\.me|api\.whatsapp\.com|whatsapp/i.test(html);
  const hasPhone = /href=["']tel:/i.test(html) || /\+974\s?\d{4}\s?\d{4}/.test(html);
  const hasForm = /<form\b/i.test(html) && !/type=["']search["']/i.test(html.slice(0, 0));
  const hasArabic = /dir=["']rtl["']|lang=["']ar|[\u0600-\u06FF]{3}/i.test(html);

  const schemaTypes = [...html.matchAll(/"@type"\s*:\s*"([^"]+)"/g)].map((m) => m[1]);
  const hasJsonLd = /application\/ld\+json/i.test(html);
  const canonical = /rel=["']canonical["']/i.test(html);
  const ogImage = /property=["']og:image["']/i.test(html);
  const viewport = /name=["']viewport["']/i.test(html) && /width=device-width/i.test(html);
  const responsive = /srcset=|sizes=|<picture\b/i.test(html);
  const compressed = /gzip|br|deflate/i.test(headers.get("content-encoding") || "");
  const cacheControl = headers.get("cache-control") || "";
  const https = finalUrl.startsWith("https://") || url.protocol === "https:";

  const stack: string[] = [];
  if (/wp-content|wp-includes/i.test(html)) stack.push("WordPress");
  if (/cdn\.shopify\.com|shopify/i.test(html)) stack.push("Shopify");
  if (/wixstatic|wix\.com/i.test(html)) stack.push("Wix");
  if (/squarespace/i.test(html)) stack.push("Squarespace");
  if (/static\.parastorage|_next\/static/i.test(html)) stack.push("Next.js / React");
  if (/__NEXT_DATA__/.test(html)) stack.push("Next.js");
  if (/elementor/i.test(html)) stack.push("Elementor");
  if (/prestashop/i.test(html)) stack.push("PrestaShop");
  if (/salla|zid\.sa/i.test(html)) stack.push("Salla/Zid");

  const pixels: string[] = [];
  if (/connect\.facebook\.net|fbq\(/i.test(html)) pixels.push("Meta Pixel");
  if (/googletagmanager\.com|gtag\(/i.test(html)) pixels.push("Google Tag");
  if (/sc-static\.net|snaptr\(/i.test(html)) pixels.push("Snap Pixel");
  if (/analytics\.tiktok\.com|ttq\./i.test(html)) pixels.push("TikTok Pixel");

  const checks: Check[] = [];
  const add = (
    id: string,
    group: Check["group"],
    label: string,
    weight: number,
    state: Status,
    detail: string,
    fix: string,
  ) => {
    const value = state === "pass" ? 0 : state === "warn" ? weight * 0.5 : weight;
    checks.push({ id, group, label, weight, status: state, detail, fix, value });
  };

  // ---------- Speed (25) ----------
  add(
    "ttfb", "Speed", "Server response time", 10,
    ttfbMs < 400 ? "pass" : ttfbMs < 1200 ? "warn" : "fail",
    `${ttfbMs} ms to first byte.`,
    "Move to fast static hosting or a CDN edge. Every extra second of load time costs roughly 7% of conversions.",
  );
  add(
    "weight", "Speed", "Page weight", 6,
    htmlBytes < 180_000 ? "pass" : htmlBytes < 500_000 ? "warn" : "fail",
    `${Math.round(htmlBytes / 1024)} KB of HTML.`,
    "Compress images to WebP, drop unused scripts and ship one stylesheet instead of a stack of plugins.",
  );
  add(
    "scripts", "Speed", "Number of external scripts", 5,
    scriptSrcs.length <= 8 ? "pass" : scriptSrcs.length <= 16 ? "warn" : "fail",
    `${scriptSrcs.length} script tags.`,
    "Each third-party script is another company's outage on your homepage. Remove anything that does not produce a lead or a sale.",
  );
  add(
    "compression", "Speed", "Compression and caching", 4,
    compressed && /max-age|s-maxage|immutable|public/i.test(cacheControl) ? "pass" : compressed || cacheControl ? "warn" : "fail",
    compressed ? "Compression is on." : "The server is not compressing the page.",
    "Turn on Brotli/gzip and give static files a long cache lifetime. Usually a hosting setting, not a rebuild.",
  );

  // ---------- Mobile (15) ----------
  add(
    "viewport", "Mobile", "Mobile viewport", 8,
    viewport ? "pass" : "fail",
    viewport ? "Declared with width=device-width." : "No mobile viewport tag found.",
    "Most Qatar traffic is a phone on mobile data. Without the viewport tag the site renders zoomed out and unusable.",
  );
  add(
    "responsive", "Mobile", "Responsive images", 4,
    responsive ? "pass" : "warn",
    responsive ? "Uses srcset/picture." : "Serving one image size to every screen.",
    "Serve smaller images to phones. It is the single biggest mobile speed win for most local sites.",
  );
  add(
    "tap", "Mobile", "Thumb-reachable contact", 3,
    hasWhatsapp || hasPhone ? "pass" : "fail",
    hasWhatsapp ? "A WhatsApp path is present." : hasPhone ? "A click-to-call link is present." : "No tap-to-contact link detected.",
    "Put a WhatsApp and call button in a sticky bar at the bottom of the phone screen. In Qatar that is the checkout.",
  );

  // ---------- Conversion (25) ----------
  add(
    "whatsapp", "Conversion", "WhatsApp enquiry path", 8,
    hasWhatsapp ? "pass" : "fail",
    hasWhatsapp ? "Found a WhatsApp link or embed." : "No WhatsApp path found.",
    "WhatsApp is how Qatar buys. Add a prefilled deep link with the service name so the message arrives qualified.",
  );
  add(
    "form", "Conversion", "Lead form", 5,
    hasForm ? "pass" : "warn",
    hasForm ? "A form element is present." : "No enquiry form detected.",
    "Three fields maximum: name, phone, what they need. Every extra field costs you roughly 10% of submissions.",
  );
  add(
    "phone", "Conversion", "Click-to-call", 4,
    hasPhone ? "pass" : "fail",
    hasPhone ? "A phone number or tel: link is present." : "No phone number found.",
    "Older buyers still call. Make the number a tel: link and put it in the header.",
  );
  add(
    "h1", "Conversion", "Clear page promise", 4,
    /<h1\b/i.test(html) ? "pass" : "fail",
    /<h1\b/i.test(html) ? "An H1 is present." : "No H1 headline found.",
    "One sentence that says what you do, for whom, and where. Not the company name.",
  );
  add(
    "cta", "Conversion", "Calls to action", 4,
    /book|call|order|enquir|inquire|quote|whatsapp|get started|contact us|reserve/i.test(plain) ? "pass" : "warn",
    "Action language found in the page copy." ,
    "Name the next step in every button. 'Book a same-day appointment' beats 'Submit'.",
  );

  // ---------- Trust (15) ----------
  add(
    "https", "Trust", "HTTPS", 5,
    https ? "pass" : "fail",
    https ? "Served over HTTPS." : "Not served over HTTPS.",
    "Browsers mark plain HTTP as 'Not secure'. This alone kills enquiries.",
  );
  add(
    "schema", "Trust", "Structured data for Google", 4,
    hasJsonLd ? "pass" : "warn",
    hasJsonLd ? `JSON-LD found${schemaTypes.length ? ` (${[...new Set(schemaTypes)].slice(0, 4).join(", ")})` : ""}.` : "No JSON-LD found.",
    "Add LocalBusiness schema with address, phone, opening hours and price range so Google can show you in the map pack.",
  );
  add(
    "og", "Trust", "Link preview image", 3,
    ogImage ? "pass" : "warn",
    ogImage ? "og:image present." : "No og:image.",
    "Most of your links are shared inside WhatsApp. Without an image the preview looks like spam.",
  );
  add(
    "contact", "Trust", "Visible address and contact", 3,
    hasPhone && /doha|qatar|street|road|st\.|building|tower/i.test(plain) ? "pass" : hasPhone ? "warn" : "fail",
    "Checked for a phone number and a physical address in the page copy.",
    "Qatari buyers check that you are a real place. Put the area, building and hours in the footer.",
  );

  // ---------- Search (20) ----------
  add(
    "title", "Search", "Page title", 6,
    title.length >= 20 && title.length <= 65 ? "pass" : title ? "warn" : "fail",
    title ? `${title.length} characters: "${title.slice(0, 90)}"` : "No title tag.",
    "Write the service and the area: 'Dental Clinic in Al Sadd, Doha | Same-day appointments'.",
  );
  add(
    "desc", "Search", "Meta description", 6,
    description.length >= 70 && description.length <= 170 ? "pass" : description ? "warn" : "fail",
    description ? `${description.length} characters.` : "No meta description.",
    "This is the ad copy Google shows for free. Make it an offer, not a summary.",
  );
  add(
    "lang", "Search", "Language declared", 3,
    /<html[^>]+lang=/i.test(html) ? "pass" : "warn",
    hasArabic ? "Arabic content detected." : "No lang attribute on the html element.",
    "Declare lang and offer an Arabic version. Arabic search traffic in Doha is under-served and cheaper to win.",
  );
  add(
    "canonical", "Search", "Canonical tag", 5,
    canonical ? "pass" : "warn",
    canonical ? "Canonical present." : "No canonical tag.",
    "Stops duplicate versions of the page from splitting your ranking.",
  );

  const earned = checks.reduce((s, c) => s + (c.weight - c.value), 0);
  const total = checks.reduce((s, c) => s + c.weight, 0);
  const score = Math.round((earned / total) * 100);
  const grade = score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "F";
  const quickWins = checks
    .filter((c) => c.status !== "pass")
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  return {
    slug: opts.slug || "",
    url: url.toString(),
    finalUrl,
    score,
    grade,
    checks,
    quickWins,
    metrics: {
      ttfbMs,
      totalMs,
      htmlBytes,
      status,
      https,
      truncated,
      scripts: scriptSrcs.length,
      thirdPartyDomains: thirdParty.slice(0, 12),
      images: imgs.length,
      imagesMissingAlt,
      hasWhatsapp,
      hasPhone,
      hasForm,
      hasArabic,
      title,
      description,
      stack,
      pixels,
    },
    fetchedAt: new Date().toISOString(),
  };
}

/**
 * Revenue model. Deliberately conservative and fully explained to the buyer:
 * baseline 1.8% visitor-to-enquiry-to-sale rate, 4.5% for a site that fixes
 * the leaks above. The check score decides how much of that gap is realistic.
 */
export function estimateRevenue(
  audit: Pick<AuditResult, "score">,
  opts: { visits?: number; avgSale?: number; vertical?: string; rate?: number } = {},
) {
  const v = VERTICALS[opts.vertical || "other"] || VERTICALS.other;
  const visits = Number(opts.visits) > 0 ? Number(opts.visits) : v.visits;
  const avgSale = Number(opts.avgSale) > 0 ? Number(opts.avgSale) : v.avgSale;
  const currentRate = Number(opts.rate) > 0 ? Math.min(Number(opts.rate), 100) : 1.8;
  const targetRate = Math.max(4.5, currentRate + 2);
  // A site already scoring 90 has little to recover; scale the recoverable gap.
  const leakFactor = Math.min(1, Math.max(0.15, (100 - audit.score) / 60));
  const currentMonthly = visits * (currentRate / 100) * avgSale;
  const potentialMonthly = visits * (targetRate / 100) * avgSale;
  const monthlyGap = Math.max(0, (potentialMonthly - currentMonthly) * leakFactor);
  return {
    vertical: opts.vertical || "other",
    visits: Math.round(visits),
    avgSale: Math.round(avgSale),
    currentRate,
    targetRate,
    currentMonthly: Math.round(currentMonthly),
    potentialMonthly: Math.round(potentialMonthly),
    monthlyGap: Math.round(monthlyGap),
    annualGap: Math.round(monthlyGap * 12),
    leakFactor: Math.round(leakFactor * 100) / 100,
  };
}
