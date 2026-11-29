import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { JournalBlock } from "./types";

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "rea-fxbook.db");

declare global {
  var __reaFxbookDb: DatabaseSync | undefined;
}

export function getDb(): DatabaseSync {
  if (globalThis.__reaFxbookDb) {
    return globalThis.__reaFxbookDb;
  }

  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      broker TEXT NOT NULL,
      server TEXT NOT NULL,
      login TEXT NOT NULL,
      investor_password_masked TEXT NOT NULL,
      platform TEXT DEFAULT 'MT5',
      currency TEXT DEFAULT 'USD',
      initial_balance REAL DEFAULT 10000,
      current_balance REAL DEFAULT 10000,
      is_public INTEGER DEFAULT 1,
      hide_balance INTEGER DEFAULT 0,
      hide_lots INTEGER DEFAULT 0,
      auto_sync_hours INTEGER DEFAULT 6,
      sync_status TEXT DEFAULT 'connected',
      last_synced_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS trades (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      ticket TEXT,
      symbol TEXT NOT NULL,
      direction TEXT NOT NULL,
      lots REAL NOT NULL,
      open_time TEXT NOT NULL,
      close_time TEXT NOT NULL,
      trade_date TEXT NOT NULL,
      open_price REAL NOT NULL,
      close_price REAL NOT NULL,
      sl REAL,
      tp REAL,
      commission REAL DEFAULT 0,
      swap REAL DEFAULT 0,
      profit REAL NOT NULL,
      pips REAL DEFAULT 0,
      session TEXT DEFAULT 'New York',
      setup_tag TEXT DEFAULT 'SMC / FVG',
      created_at TEXT NOT NULL,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_trades_account_date ON trades(account_id, trade_date);

    CREATE TABLE IF NOT EXISTS journal_entries (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      trade_date TEXT NOT NULL,
      trade_id TEXT,
      title TEXT NOT NULL,
      pair TEXT DEFAULT 'XAUUSD',
      direction TEXT DEFAULT 'NEUTRAL',
      timeframe TEXT DEFAULT '1H',
      mood TEXT DEFAULT 'disciplined',
      blocks_json TEXT NOT NULL,
      is_public_idea INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_journal_account_date ON journal_entries(account_id, trade_date);

    CREATE TABLE IF NOT EXISTS sync_logs (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      status TEXT NOT NULL,
      trades_imported INTEGER DEFAULT 0,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    );
  `);

  seedIfEmpty(db);
  globalThis.__reaFxbookDb = db;
  return db;
}

function seedIfEmpty(db: DatabaseSync) {
  const row = db.prepare("SELECT COUNT(*) as cnt FROM accounts").get() as { cnt: number };
  if (row.cnt > 0) return;

  const now = new Date().toISOString();
  const acc1Id = "acc-gold-breakout";
  const acc2Id = "acc-london-scalp";

  const insertAccount = db.prepare(`
    INSERT INTO accounts (
      id, name, broker, server, login, investor_password_masked,
      platform, currency, initial_balance, current_balance,
      is_public, hide_balance, hide_lots, auto_sync_hours,
      sync_status, last_synced_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertAccount.run(
    acc1Id,
    "Gold Breakout · Pro",
    "Exness",
    "Exness-MT5Real12",
    "84920145",
    "••••••••k92x",
    "MT5",
    "USD",
    10000,
    13284.5,
    1,
    0,
    0,
    6,
    "connected",
    now,
    now
  );

  insertAccount.run(
    acc2Id,
    "London Scalp · Raw",
    "IC Markets",
    "ICMarketsSC-MT5-2",
    "51209831",
    "••••••••m41q",
    "MT5",
    "USD",
    5000,
    5612.8,
    0,
    0,
    0,
    6,
    "connected",
    now,
    now
  );

  const seedTrades: Array<{
    accountId: string;
    ticket: string;
    symbol: string;
    direction: "BUY" | "SELL";
    lots: number;
    date: string;
    openHour: string;
    closeHour: string;
    openPrice: number;
    closePrice: number;
    profit: number;
    pips: number;
    session: string;
    setup: string;
  }> = [
    // November 2026 trades for acc1 (total +$3,284.50)
    { accountId: acc1Id, ticket: "9011201", symbol: "XAUUSD", direction: "BUY", lots: 0.40, date: "2026-11-02", openHour: "08:15", closeHour: "10:42", openPrice: 2738.4, closePrice: 2746.9, profit: 340.0, pips: 85, session: "London", setup: "SMC / FVG" },
    { accountId: acc1Id, ticket: "9011208", symbol: "EURUSD", direction: "SELL", lots: 1.00, date: "2026-11-02", openHour: "14:05", closeHour: "15:20", openPrice: 1.0842, closePrice: 1.0854, profit: -120.0, pips: -12, session: "New York", setup: "Liquidity Sweep" },
    { accountId: acc1Id, ticket: "9011234", symbol: "XAUUSD", direction: "BUY", lots: 0.50, date: "2026-11-03", openHour: "13:30", closeHour: "16:15", openPrice: 2741.2, closePrice: 2751.8, profit: 530.0, pips: 106, session: "New York", setup: "OB Reclaim" },
    { accountId: acc1Id, ticket: "9011267", symbol: "NAS100", direction: "BUY", lots: 0.30, date: "2026-11-05", openHour: "14:40", closeHour: "17:10", openPrice: 20410.5, closePrice: 20525.0, profit: 343.5, pips: 114.5, session: "New York", setup: "NY Open Breakout" },
    { accountId: acc1Id, ticket: "9011290", symbol: "XAUUSD", direction: "SELL", lots: 0.40, date: "2026-11-06", openHour: "09:10", closeHour: "10:05", openPrice: 2758.0, closePrice: 2762.5, profit: -180.0, pips: -45, session: "London", setup: "Counter-trend" },
    { accountId: acc1Id, ticket: "9011312", symbol: "XAUUSD", direction: "BUY", lots: 0.60, date: "2026-11-09", openHour: "08:25", closeHour: "11:50", openPrice: 2745.0, closePrice: 2754.5, profit: 570.0, pips: 95, session: "London", setup: "SMC / FVG" },
    { accountId: acc1Id, ticket: "9011345", symbol: "GBPUSD", direction: "BUY", lots: 0.80, date: "2026-11-10", openHour: "13:15", closeHour: "15:40", openPrice: 1.2910, closePrice: 1.2948, profit: 304.0, pips: 38, session: "New York", setup: "Session High Sweep" },
    { accountId: acc1Id, ticket: "9011378", symbol: "XAUUSD", direction: "SELL", lots: 0.50, date: "2026-11-11", openHour: "14:00", closeHour: "14:35", openPrice: 2764.2, closePrice: 2769.0, profit: -240.0, pips: -48, session: "New York", setup: "FVG Mitigation" },
    { accountId: acc1Id, ticket: "9011402", symbol: "XAUUSD", direction: "BUY", lots: 0.50, date: "2026-11-12", openHour: "08:45", closeHour: "12:20", openPrice: 2752.1, closePrice: 2761.7, profit: 480.0, pips: 96, session: "London", setup: "OB Reclaim" },
    { accountId: acc1Id, ticket: "9011440", symbol: "BTCUSD", direction: "BUY", lots: 0.20, date: "2026-11-13", openHour: "15:10", closeHour: "18:05", openPrice: 89400, closePrice: 90650, profit: 250.0, pips: 1250, session: "New York", setup: "Breakout" },
    { accountId: acc1Id, ticket: "9011489", symbol: "XAUUSD", direction: "SELL", lots: 0.40, date: "2026-11-16", openHour: "09:20", closeHour: "11:45", openPrice: 2778.5, closePrice: 2769.5, profit: 360.0, pips: 90, session: "London", setup: "Liquidity Sweep" },
    { accountId: acc1Id, ticket: "9011512", symbol: "EURUSD", direction: "BUY", lots: 1.00, date: "2026-11-17", openHour: "08:05", closeHour: "09:50", openPrice: 1.0785, closePrice: 1.0771, profit: -140.0, pips: -14, session: "London", setup: "Range Low" },
    { accountId: acc1Id, ticket: "9011544", symbol: "XAUUSD", direction: "BUY", lots: 0.60, date: "2026-11-18", openHour: "13:45", closeHour: "16:30", openPrice: 2762.0, closePrice: 2773.0, profit: 660.0, pips: 110, session: "New York", setup: "SMC / FVG" },
    { accountId: acc1Id, ticket: "9011580", symbol: "XAUUSD", direction: "BUY", lots: 0.50, date: "2026-11-19", openHour: "14:15", closeHour: "15:10", openPrice: 2775.4, closePrice: 2771.2, profit: -210.0, pips: -42, session: "New York", setup: "Continuation" },
    { accountId: acc1Id, ticket: "9011615", symbol: "NAS100", direction: "SELL", lots: 0.25, date: "2026-11-20", openHour: "15:00", closeHour: "17:20", openPrice: 20680.0, closePrice: 20592.0, profit: 220.0, pips: 88, session: "New York", setup: "CISD" },
    { accountId: acc1Id, ticket: "9011650", symbol: "XAUUSD", direction: "BUY", lots: 0.50, date: "2026-11-23", openHour: "08:30", closeHour: "11:10", openPrice: 2768.2, closePrice: 2776.6, profit: 420.0, pips: 84, session: "London", setup: "SMC / FVG" },
    { accountId: acc1Id, ticket: "9011691", symbol: "XAUUSD", direction: "SELL", lots: 0.40, date: "2026-11-24", openHour: "13:50", closeHour: "14:25", openPrice: 2781.0, closePrice: 2784.5, profit: -140.0, pips: -35, session: "New York", setup: "London High Sweep" },
    { accountId: acc1Id, ticket: "9011722", symbol: "XAUUSD", direction: "BUY", lots: 0.60, date: "2026-11-25", openHour: "09:05", closeHour: "13:15", openPrice: 2772.4, closePrice: 2783.4, profit: 660.0, pips: 110, session: "London", setup: "OB Reclaim" },
    { accountId: acc1Id, ticket: "9011760", symbol: "GBPUSD", direction: "SELL", lots: 0.70, date: "2026-11-26", openHour: "14:10", closeHour: "15:55", openPrice: 1.2980, closePrice: 1.2995, profit: -105.0, pips: -15, session: "New York", setup: "FVG" },
    { accountId: acc1Id, ticket: "9011798", symbol: "XAUUSD", direction: "BUY", lots: 0.50, date: "2026-11-27", openHour: "08:20", closeHour: "12:00", openPrice: 2779.8, closePrice: 2785.64, profit: 292.0, pips: 58.4, session: "London", setup: "SMC / FVG" },

    // Account 2 sample trades
    { accountId: acc2Id, ticket: "5100101", symbol: "EURUSD", direction: "BUY", lots: 0.50, date: "2026-11-12", openHour: "08:10", closeHour: "09:40", openPrice: 1.0760, closePrice: 1.0804, profit: 220.0, pips: 44, session: "London", setup: "Breakout" },
    { accountId: acc2Id, ticket: "5100142", symbol: "XAUUSD", direction: "SELL", lots: 0.25, date: "2026-11-18", openHour: "09:00", closeHour: "10:15", openPrice: 2768.0, closePrice: 2758.0, profit: 250.0, pips: 100, session: "London", setup: "Liquidity Sweep" },
    { accountId: acc2Id, ticket: "5100188", symbol: "EURUSD", direction: "SELL", lots: 0.50, date: "2026-11-25", openHour: "08:30", closeHour: "10:00", openPrice: 1.0830, closePrice: 1.0801, profit: 142.8, pips: 29, session: "London", setup: "SMC / FVG" },
  ];

  const insertTrade = db.prepare(`
    INSERT INTO trades (
      id, account_id, ticket, symbol, direction, lots,
      open_time, close_time, trade_date, open_price, close_price,
      sl, tp, commission, swap, profit, pips, session, setup_tag, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const t of seedTrades) {
    insertTrade.run(
      crypto.randomUUID(),
      t.accountId,
      t.ticket,
      t.symbol,
      t.direction,
      t.lots,
      `${t.date}T${t.openHour}:00Z`,
      `${t.date}T${t.closeHour}:00Z`,
      t.date,
      t.openPrice,
      t.closePrice,
      null,
      null,
      0,
      0,
      t.profit,
      t.pips,
      t.session,
      t.setup,
      now
    );
  }

  const insertJournal = db.prepare(`
    INSERT INTO journal_entries (
      id, account_id, trade_date, trade_id, title, pair, direction,
      timeframe, mood, blocks_json, is_public_idea, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const sampleBlocks1: JournalBlock[] = [
    {
      id: "b1",
      type: "callout",
      content: "แผนหลัก: รอราคา Sweep Asian Low บริเวณ 2771.0 แล้วเกิด MSS บน M15 ก่อนเข้า Long ตามโครงสร้าง H1",
    },
    {
      id: "b2",
      type: "heading",
      content: "Market Structure & POI",
    },
    {
      id: "b3",
      type: "paragraph",
      content: "โครงสร้างหลัก H1 ยังเป็น Bullish ชัดเจน หลังเบรก High เมื่อวาน ราคา Pullback ลงมาที่ Discount FVG โซน 2771.8 - 2773.5 พอดีกับช่วง London Open",
    },
    {
      id: "b4",
      type: "checklist",
      content: "Sweep Liquidity ฝั่ง Sell-side เรียบร้อย",
      checked: true,
    },
    {
      id: "b5",
      type: "checklist",
      content: "มี Displacement + FVG ยืนยันบน M15",
      checked: true,
    },
    {
      id: "b6",
      type: "checklist",
      content: "RR >= 1:2.5 และตั้ง SL ใต้ Swing Low",
      checked: true,
    },
  ];

  const sampleBlocks2: JournalBlock[] = [
    {
      id: "b2-1",
      type: "callout",
      content: "บทเรียนวันนี้: เข้า Counter-trend ก่อนข่าว NY ทำให้โดน Stop Hunt ออกไป 1R — ห้ามฝืน Trend หลักเด็ดขาด",
    },
    {
      id: "b2-2",
      type: "paragraph",
      content: "สามารถวางภาพกราฟจาก TradingView ด้วยการกด Ctrl+V หรือ Drag & Drop รูปเข้ามาในหน้านี้ได้ทันทีเหมือน Notion",
    },
  ];

  insertJournal.run(
    "j-2026-11-25",
    acc1Id,
    "2026-11-25",
    null,
    "XAUUSD London OB Reclaim (+$660.00)",
    "XAUUSD",
    "LONG",
    "15M",
    "disciplined",
    JSON.stringify(sampleBlocks1),
    1,
    now,
    now
  );

  insertJournal.run(
    "j-2026-11-24",
    acc1Id,
    "2026-11-24",
    null,
    "XAUUSD London High Sweep — โดน SL (-$140.00)",
    "XAUUSD",
    "SHORT",
    "1H",
    "fomo",
    JSON.stringify(sampleBlocks2),
    1,
    now,
    now
  );

  db.prepare(`
    INSERT INTO sync_logs (id, account_id, status, trades_imported, message, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    acc1Id,
    "success",
    20,
    "Initial MT5 Investor Password (read-only) sync completed · Exness-MT5Real12",
    now
  );
}
