// ============================================================
// Storage for the Growth Audit MVP.
// bun:sqlite is built into Bun, so this adds no dependencies and
// the whole product runs with `bun run server.ts`.
// ============================================================

import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";

const DATA_DIR = process.env.DATA_DIR || "./data";
mkdirSync(DATA_DIR, { recursive: true });

export const db = new Database(`${DATA_DIR}/oak.sqlite`, { create: true });
db.exec("PRAGMA journal_mode = WAL;");

db.exec(`
CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  name TEXT,
  phone TEXT,
  email TEXT,
  business TEXT,
  service TEXT,
  message TEXT,
  page TEXT,
  source TEXT,
  stage TEXT NOT NULL DEFAULT 'new',
  score INTEGER,
  annual_gap INTEGER,
  consent_at TEXT,
  consent_text TEXT,
  consent_ip TEXT,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS audits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  url TEXT NOT NULL,
  final_url TEXT,
  score INTEGER,
  grade TEXT,
  data TEXT NOT NULL,
  revenue TEXT NOT NULL,
  lead_id INTEGER,
  ip_hash TEXT
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  type TEXT NOT NULL,
  slug TEXT,
  path TEXT,
  meta TEXT
);

CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audits_created ON audits(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audits_lead ON audits(lead_id);
`);

export type LeadInput = {
  name?: string;
  phone?: string;
  email?: string;
  business?: string;
  service?: string;
  message?: string;
  page?: string;
  source?: string;
  score?: number;
  annualGap?: number;
  consent?: boolean;
  consentText?: string;
  ip?: string;
};

const CONSENT_DEFAULT =
  "I agree to be contacted about this enquiry by phone, WhatsApp or email. Marketing messages are opt-in only (Qatar PDPPL, Law 13/2016).";

/** Creates or refreshes a lead. A repeat phone number updates the existing row
 *  instead of creating a duplicate, so the pipeline stays clean. */
export function saveLead(input: LeadInput): number {
  const now = new Date().toISOString();
  const phone = (input.phone || "").trim();
  const email = (input.email || "").trim().toLowerCase();

  const existing = phone
    ? (db.query("SELECT id FROM leads WHERE phone = ? ORDER BY id DESC LIMIT 1").get(phone) as { id: number } | null)
    : email
      ? (db.query("SELECT id FROM leads WHERE lower(email) = ? ORDER BY id DESC LIMIT 1").get(email) as { id: number } | null)
      : null;

  const consentAt = input.consent ? now : null;
  const consentText = input.consent ? input.consentText || CONSENT_DEFAULT : null;
  const ipHash = input.ip ? new Bun.CryptoHasher("sha256").update(input.ip).digest("hex").slice(0, 16) : null;

  if (existing) {
    db.query(
      `UPDATE leads SET updated_at=?, name=COALESCE(NULLIF(?, ''), name),
        email=COALESCE(NULLIF(?, ''), email), business=COALESCE(NULLIF(?, ''), business),
        service=COALESCE(NULLIF(?, ''), service), message=COALESCE(NULLIF(?, ''), message),
        page=COALESCE(NULLIF(?, ''), page), source=COALESCE(NULLIF(?, ''), source),
        score=COALESCE(?, score), annual_gap=COALESCE(?, annual_gap),
        consent_at=COALESCE(?, consent_at), consent_text=COALESCE(?, consent_text),
        consent_ip=COALESCE(?, consent_ip)
       WHERE id=?`,
    ).run(
      now, input.name || "", email, input.business || "", input.service || "", input.message || "",
      input.page || "", input.source || "", input.score ?? null, input.annualGap ?? null,
      consentAt, consentText, ipHash, existing.id,
    );
    return existing.id;
  }

  const row = db
    .query(
      `INSERT INTO leads (created_at, updated_at, name, phone, email, business, service, message, page, source, score, annual_gap, consent_at, consent_text, consent_ip)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
    .run(
      now, now, input.name || null, phone || null, email || null, input.business || null,
      input.service || null, input.message || null, input.page || null, input.source || null,
      input.score ?? null, input.annualGap ?? null, consentAt, consentText, ipHash,
    );
  return Number(row.lastInsertRowid);
}

export function saveAudit(rec: {
  slug: string;
  url: string;
  finalUrl: string;
  score: number;
  grade: string;
  data: unknown;
  revenue: unknown;
  leadId: number | null;
  ipHash?: string | null;
}) {
  db.query(
    `INSERT INTO audits (slug, created_at, url, final_url, score, grade, data, revenue, lead_id, ip_hash)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
  ).run(
    rec.slug, new Date().toISOString(), rec.url, rec.finalUrl, rec.score, rec.grade,
    JSON.stringify(rec.data), JSON.stringify(rec.revenue), rec.leadId, rec.ipHash || null,
  );
}

export function getAudit(slug: string) {
  const row = db.query("SELECT * FROM audits WHERE slug = ?").get(slug) as any;
  if (!row) return null;
  return {
    slug: row.slug,
    createdAt: row.created_at,
    audit: JSON.parse(row.data),
    revenue: JSON.parse(row.revenue),
  };
}

export function track(type: string, slug?: string, path?: string, meta?: unknown) {
  try {
    db.query("INSERT INTO events (created_at, type, slug, path, meta) VALUES (?,?,?,?,?)").run(
      new Date().toISOString(), type, slug || null, path || null, meta ? JSON.stringify(meta) : null,
    );
  } catch {
    /* analytics must never break a request */
  }
}

export function summary() {
  const one = <T>(sql: string) => db.query(sql).get() as T;
  const leads = one<{ n: number }>("SELECT COUNT(*) AS n FROM leads");
  const newLeads = one<{ n: number }>("SELECT COUNT(*) AS n FROM leads WHERE stage='new'");
  const won = one<{ n: number }>("SELECT COUNT(*) AS n FROM leads WHERE stage='won'");
  const audits = one<{ n: number }>("SELECT COUNT(*) AS n FROM audits");
  const avg = one<{ a: number | null }>("SELECT AVG(score) AS a FROM audits");
  const gap = one<{ s: number | null }>("SELECT SUM(annual_gap) AS s FROM leads");
  const wa = one<{ n: number }>("SELECT COUNT(*) AS n FROM events WHERE type='whatsapp_click'");
  const byStage = db.query("SELECT stage, COUNT(*) AS n FROM leads GROUP BY stage").all();
  const latest = db.query("SELECT id, created_at, name, phone, business, score, annual_gap, stage FROM leads ORDER BY id DESC LIMIT 8").all();
  const worst = db.query("SELECT slug, url, score, created_at FROM audits ORDER BY score ASC LIMIT 6").all();
  return {
    leads: leads.n,
    newLeads: newLeads.n,
    won: won.n,
    audits: audits.n,
    avgScore: avg.a ? Math.round(avg.a) : null,
    pipelineGap: gap.s || 0,
    whatsappClicks: wa.n,
    byStage,
    latest,
    worst,
  };
}

export function listLeads(limit = 200) {
  return db.query("SELECT * FROM leads ORDER BY id DESC LIMIT ?").all(limit);
}

export function setStage(id: number, stage: string) {
  db.query("UPDATE leads SET stage = ?, updated_at = ? WHERE id = ?").run(stage, new Date().toISOString(), id);
}
