import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getDb } from "@/lib/db";

interface RawJournalRow {
  id: string;
  account_id: string;
  trade_date: string;
  trade_id: string | null;
  title: string;
  pair: string;
  direction: "LONG" | "SHORT" | "NEUTRAL";
  timeframe: string;
  mood: "disciplined" | "confident" | "calm" | "fomo" | "revenge";
  blocks_json: string;
  is_public_idea: number;
  created_at: string;
  updated_at: string;
}

function hydrate(row: RawJournalRow) {
  let blocks = [];
  try {
    blocks = JSON.parse(row.blocks_json);
  } catch {
    blocks = [];
  }
  return {
    id: row.id,
    account_id: row.account_id,
    trade_date: row.trade_date,
    trade_id: row.trade_id,
    title: row.title,
    pair: row.pair,
    direction: row.direction,
    timeframe: row.timeframe,
    mood: row.mood,
    blocks,
    is_public_idea: row.is_public_idea,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const accountId = searchParams.get("accountId");
  const date = searchParams.get("date");
  const publicOnly = searchParams.get("publicOnly") === "1";

  const db = getDb();
  let query = "SELECT * FROM journal_entries WHERE 1=1";
  const params: string[] = [];

  if (accountId && accountId !== "all") {
    query += " AND account_id = ?";
    params.push(accountId);
  }
  if (date) {
    query += " AND trade_date = ?";
    params.push(date);
  }
  if (publicOnly) {
    query += " AND is_public_idea = 1";
  }

  query += " ORDER BY trade_date DESC, updated_at DESC";
  const rows = db.prepare(query).all(...params) as unknown as RawJournalRow[];
  return NextResponse.json({ entries: rows.map(hydrate) });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const db = getDb();
    const now = new Date().toISOString();

    const id = body.id || `j-${crypto.randomUUID().slice(0, 8)}`;
    const existing = db
      .prepare("SELECT id FROM journal_entries WHERE id = ?")
      .get(id);

    const blocksJson = JSON.stringify(body.blocks ?? []);

    if (existing) {
      db.prepare(`
        UPDATE journal_entries
        SET title = ?, pair = ?, direction = ?, timeframe = ?, mood = ?,
            blocks_json = ?, is_public_idea = ?, updated_at = ?
        WHERE id = ?
      `).run(
        String(body.title || "Untitled Note"),
        String(body.pair || "XAUUSD"),
        String(body.direction || "NEUTRAL"),
        String(body.timeframe || "1H"),
        String(body.mood || "disciplined"),
        blocksJson,
        body.is_public_idea ? 1 : 0,
        now,
        id
      );
    } else {
      db.prepare(`
        INSERT INTO journal_entries (
          id, account_id, trade_date, trade_id, title, pair, direction,
          timeframe, mood, blocks_json, is_public_idea, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        String(body.account_id || "acc-gold-breakout"),
        String(body.trade_date || now.slice(0, 10)),
        body.trade_id ?? null,
        String(body.title || "Trade Journal"),
        String(body.pair || "XAUUSD"),
        String(body.direction || "NEUTRAL"),
        String(body.timeframe || "1H"),
        String(body.mood || "disciplined"),
        blocksJson,
        body.is_public_idea ? 1 : 0,
        now,
        now
      );
    }

    const row = db
      .prepare("SELECT * FROM journal_entries WHERE id = ?")
      .get(id) as unknown as RawJournalRow;

    return NextResponse.json({ entry: hydrate(row) });
  } catch (err) {
    console.error("POST /api/journal error:", err);
    return NextResponse.json({ error: "Failed to save journal" }, { status: 500 });
  }
}
