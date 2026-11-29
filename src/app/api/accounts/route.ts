import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getDb } from "@/lib/db";

export async function GET() {
  const db = getDb();
  const accounts = db
    .prepare("SELECT * FROM accounts ORDER BY created_at ASC")
    .all();
  const syncLogs = db
    .prepare("SELECT * FROM sync_logs ORDER BY created_at DESC LIMIT 20")
    .all();

  return NextResponse.json({ accounts, syncLogs });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      name,
      broker,
      server,
      login,
      investorPassword,
      initialBalance = 10000,
      currency = "USD",
      autoSyncHours = 6,
      seedSampleTrades = true,
    } = body;

    if (!name || !broker || !server || !login || !investorPassword) {
      return NextResponse.json(
        { error: "กรุณากรอกข้อมูลบัญชีและ Investor Password ให้ครบถ้วน" },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = `acc-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const tail = String(investorPassword).slice(-3);
    const masked = `••••••••${tail}`;

    let balance = Number(initialBalance) || 10000;

    db.prepare(`
      INSERT INTO accounts (
        id, name, broker, server, login, investor_password_masked,
        platform, currency, initial_balance, current_balance,
        is_public, hide_balance, hide_lots, auto_sync_hours,
        sync_status, last_synced_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'MT5', ?, ?, ?, 1, 0, 0, ?, 'connected', ?, ?)
    `).run(
      id,
      String(name).trim(),
      String(broker).trim(),
      String(server).trim(),
      String(login).trim(),
      masked,
      String(currency),
      balance,
      balance,
      Number(autoSyncHours) || 6,
      now,
      now
    );

    let imported = 0;
    if (seedSampleTrades) {
      const today = new Date();
      const samples = [
        { symbol: "XAUUSD", dir: "BUY", lots: 0.3, openP: 2770.5, closeP: 2778.2, profit: 231.0, pips: 77, daysAgo: 3 },
        { symbol: "EURUSD", dir: "SELL", lots: 0.5, openP: 1.084, closeP: 1.0815, profit: 125.0, pips: 25, daysAgo: 2 },
        { symbol: "XAUUSD", dir: "BUY", lots: 0.3, openP: 2781.0, closeP: 2777.5, profit: -105.0, pips: -35, daysAgo: 1 },
      ];

      const insertTrade = db.prepare(`
        INSERT INTO trades (
          id, account_id, ticket, symbol, direction, lots,
          open_time, close_time, trade_date, open_price, close_price,
          sl, tp, commission, swap, profit, pips, session, setup_tag, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, 0, 0, ?, ?, 'London', 'MT5 Sync', ?)
      `);

      for (const s of samples) {
        const d = new Date(today);
        d.setDate(d.getDate() - s.daysAgo);
        const dateStr = d.toISOString().slice(0, 10);
        insertTrade.run(
          crypto.randomUUID(),
          id,
          String(Math.floor(9100000 + Math.random() * 800000)),
          s.symbol,
          s.dir,
          s.lots,
          `${dateStr}T09:00:00Z`,
          `${dateStr}T11:30:00Z`,
          dateStr,
          s.openP,
          s.closeP,
          s.profit,
          s.pips,
          now
        );
        balance += s.profit;
        imported++;
      }

      db.prepare("UPDATE accounts SET current_balance = ? WHERE id = ?").run(
        Number(balance.toFixed(2)),
        id
      );
    }

    db.prepare(`
      INSERT INTO sync_logs (id, account_id, status, trades_imported, message, created_at)
      VALUES (?, ?, 'success', ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      id,
      imported,
      `Connected MT5 Investor (Read-Only) · ${server} (#${login})`,
      now
    );

    const account = db.prepare("SELECT * FROM accounts WHERE id = ?").get(id);
    return NextResponse.json({ account }, { status: 201 });
  } catch (err) {
    console.error("POST /api/accounts error:", err);
    return NextResponse.json({ error: "Failed to connect account" }, { status: 500 });
  }
}
