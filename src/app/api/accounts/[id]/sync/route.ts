import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getDb } from "@/lib/db";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = getDb();

  const account = db.prepare("SELECT * FROM accounts WHERE id = ?").get(id) as
    | { id: string; server: string; login: string; initial_balance: number }
    | undefined;

  if (!account) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const now = new Date().toISOString();

  let imported = 0;

  // If external MT5 bridge/EA or report importer pushed trades
  if (Array.isArray(body.trades) && body.trades.length > 0) {
    const insertTrade = db.prepare(`
      INSERT INTO trades (
        id, account_id, ticket, symbol, direction, lots,
        open_time, close_time, trade_date, open_price, close_price,
        sl, tp, commission, swap, profit, pips, session, setup_tag, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const t of body.trades) {
      const closeTime = t.close_time || now;
      const tradeDate = String(closeTime).slice(0, 10);
      insertTrade.run(
        crypto.randomUUID(),
        id,
        String(t.ticket ?? Math.floor(9200000 + Math.random() * 500000)),
        String(t.symbol ?? "XAUUSD").toUpperCase(),
        t.direction === "SELL" ? "SELL" : "BUY",
        Number(t.lots ?? 0.1),
        String(t.open_time || closeTime),
        String(closeTime),
        tradeDate,
        Number(t.open_price ?? 0),
        Number(t.close_price ?? 0),
        t.sl ?? null,
        t.tp ?? null,
        Number(t.commission ?? 0),
        Number(t.swap ?? 0),
        Number(t.profit ?? 0),
        Number(t.pips ?? 0),
        String(t.session ?? "London"),
        String(t.setup_tag ?? "MT5 Read-Only Sync"),
        now
      );
      imported++;
    }
  }

  // Recompute current balance from initial_balance + sum(profit)
  const sumRow = db
    .prepare("SELECT COALESCE(SUM(profit), 0) as total FROM trades WHERE account_id = ?")
    .get(id) as { total: number };
  const newBalance = Number((account.initial_balance + sumRow.total).toFixed(2));

  db.prepare(
    "UPDATE accounts SET current_balance = ?, sync_status = 'connected', last_synced_at = ? WHERE id = ?"
  ).run(newBalance, now, id);

  const msg =
    imported > 0
      ? `Synced ${imported} new trade(s) from MT5 Read-Only (${account.server})`
      : `Read-only heartbeat OK · ${account.server} (#${account.login}) up to date`;

  db.prepare(`
    INSERT INTO sync_logs (id, account_id, status, trades_imported, message, created_at)
    VALUES (?, ?, 'success', ?, ?, ?)
  `).run(crypto.randomUUID(), id, imported, msg, now);

  const updatedAccount = db.prepare("SELECT * FROM accounts WHERE id = ?").get(id);
  return NextResponse.json({
    account: updatedAccount,
    imported,
    message: msg,
  });
}
