export type Direction = "BUY" | "SELL";

export interface TradingAccount {
  id: string;
  name: string;
  broker: string;
  server: string;
  login: string;
  investor_password_masked: string;
  platform: string;
  currency: string;
  initial_balance: number;
  current_balance: number;
  is_public: number;
  hide_balance: number;
  hide_lots: number;
  auto_sync_hours: number;
  sync_status: "connected" | "syncing" | "error";
  last_synced_at: string;
  created_at: string;
}

export interface Trade {
  id: string;
  account_id: string;
  ticket: string;
  symbol: string;
  direction: Direction;
  lots: number;
  open_time: string;
  close_time: string;
  trade_date: string; // YYYY-MM-DD
  open_price: number;
  close_price: number;
  sl: number | null;
  tp: number | null;
  commission: number;
  swap: number;
  profit: number;
  pips: number;
  session: string;
  setup_tag: string;
  created_at: string;
}

export type BlockType =
  | "paragraph"
  | "heading"
  | "image"
  | "callout"
  | "checklist"
  | "divider";

export interface JournalBlock {
  id: string;
  type: BlockType;
  content: string;
  checked?: boolean;
  imageUrl?: string;
  caption?: string;
}

export interface JournalEntry {
  id: string;
  account_id: string;
  trade_date: string;
  trade_id: string | null;
  title: string;
  pair: string;
  direction: "LONG" | "SHORT" | "NEUTRAL";
  timeframe: string;
  mood: "disciplined" | "confident" | "calm" | "fomo" | "revenge";
  blocks: JournalBlock[];
  is_public_idea: number;
  created_at: string;
  updated_at: string;
}

export interface SyncLog {
  id: string;
  account_id: string;
  status: "success" | "failed";
  trades_imported: number;
  message: string;
  created_at: string;
}

export interface PortfolioMetrics {
  netProfit: number;
  profitPct: number;
  winRate: number;
  profitFactor: number;
  maxDrawdownPct: number;
  expectancy: number;
  totalTrades: number;
  wins: number;
  losses: number;
  avgWin: number;
  avgLoss: number;
  aiScore: {
    overall: number;
    accuracy: number;
    profitability: number;
    risk: number;
    consistency: number;
    recovery: number;
    summary: string;
  };
  equityCurve: {
    label: string;
    date: string;
    balance: number;
    profit: number;
  }[];
}
