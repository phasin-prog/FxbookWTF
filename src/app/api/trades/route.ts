import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const accountId = searchParams.get("accountId");
  const month = searchParams.get("month"); // YYYY-MM
  const date = searchParams.get("date"); // YYYY-MM-DD

  const db = getDb();
  let query = "SELECT * FROM trades WHERE 1=1";
  const params: string[] = [];

  if (accountId && accountId !== "all") {
    query += " AND account_id = ?";
    params.push(accountId);
  }
  if (date) {
    query += " AND trade_date = ?";
    params.push(date);
  } else if (month) {
    query += " AND trade_date LIKE ?";
    params.push(`${month}%`);
  }

  query += " ORDER BY close_time DESC";
  const trades = db.prepare(query).all(...params);
  return NextResponse.json({ trades });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const db = getDb();
    const now = new Date().toISOString();

    const items = Array.isArray(body.trades) ? body.trades : [body];
    if (items.length === 0) {
      return NextResponse.json({ error: "No trades provided" }, { status: 400 });
    }

    const insertTrade = db.prepare(`
      INSERT INTO trades (
        id, account_id, ticket, symbol, direction, lots,
        open_time, close_time, trade_date, open_price, close_price,
        sl, tp, commission, swap, profit, pips, session, setup_tag, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const touchedAccounts = new Set<string>();

    for (const item of items) {
      const accountId = item.account_id || "acc-gold-breakout";
      const tradeDate = item.trade_date || String(item.close_time || now).slice(0, 10);
      const openTime = item.open_time || `${tradeDate}T09:00:00Z`;
      const closeTime = item.close_time || `${tradeDate}T11:00:00Z`;

      insertTrade.run(
        crypto.randomUUID(),
        accountId,
        String(item.ticket ?? Math.floor(9300000 + Math.random() * 500000)),
        String(item.symbol ?? "XAUUSD").toUpperCase(),
        item.direction === "SELL" ? "SELL" : "BUY",
        Number(item.lots ?? 0.1),
        openTime,
        closeTime,
        tradeDate,
        Number(item.open_price ?? 0),
        Number(item.close_price ?? 0),
        item.sl ?? null,
        item.tp ?? null,
        Number(item.commission ?? 0),
        Number(item.swap ?? 0),
        Number(item.profit ?? 0),
        Number(item.pips ?? 0),
        String(item.session ?? "London"),
        String(item.setup_tag ?? "Manual"),
        now
      );
      touchedAccounts.add(accountId);
    }

    for (const accId of touchedAccounts) {
      const acc = db
        .prepare("SELECT initial_balance FROM accounts WHERE id = ?")
        .get(accId) as { initial_balance: number } | undefined;
      if (acc) {
        const sumRow = db
          .prepare("SELECT COALESCE(SUM(profit), 0) as total FROM trades WHERE account_id = ?")
          .get(accId) as { total: number };
        db.prepare("UPDATE accounts SET current_balance = ? WHERE id = ?").run(
          Number((acc.initial_balance + sumRow.total).toFixed(2)),
          accId
        );
      }
    }

    return NextResponse.json({ inserted: items.length }, { status: 201 });
  } catch (err) {
    console.error("POST /api/trades error:", err);
    return NextResponse.json({ error: "Failed to save trade(s)" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing trade id" }, { status: 400 });
  }
  const db = getDb();
  const trade = db.prepare("SELECT account_id FROM trades WHERE id = ?").get(id) as
    | { account_id: string }
    | undefined;
  db.prepare("DELETE FROM trades WHERE id = ?").run(id);

  if (trade) {
    const acc = db
      .prepare("SELECT initial_balance FROM accounts WHERE id = ?")
      .get(trade.account_id) as { initial_balance: number } | undefined;
    if (acc) {
      const sumRow = db
        .prepare("SELECT COALESCE(SUM(profit), 0) as total FROM trades WHERE account_id = ?")
        .get(trade.account_id) as { total: number };
      db.prepare("UPDATE accounts SET current_balance = ? WHERE id = ?").run(
        Number((acc.initial_balance + sumRow.total).toFixed(2)),
        trade.account_id
      );
    }
  }
  return NextResponse.json({ ok: true });
}
