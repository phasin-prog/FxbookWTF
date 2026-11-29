"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { computePortfolioMetrics } from "@/lib/analytics";
import type { JournalEntry, SyncLog, Trade, TradingAccount } from "@/lib/types";
import { EquityChart } from "./EquityChart";
import { AiScoreCard } from "./AiScoreCard";
import { TradingCalendar } from "./TradingCalendar";
import { NotionJournalEditor } from "./NotionJournalEditor";
import { ConnectMt5Modal } from "./ConnectMt5Modal";
import { AddTradeModal } from "./AddTradeModal";

type ActiveTab = "dashboard" | "journal" | "accounts";

export function ReaFxbookApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [accounts, setAccounts] = useState<TradingAccount[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
  const [activeAccountId, setActiveAccountId] = useState<string>("acc-gold-breakout");
  const [trades, setTrades] = useState<Trade[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Calendar state (default Nov 2026 to match seeded trades, or current month)
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(10); // 10 = November
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Modals
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [addTradeDate, setAddTradeDate] = useState<string | null>(null);
  const [journalFilterPair, setJournalFilterPair] = useState<string>("ALL");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [accRes, tradesRes, journalRes] = await Promise.all([
        fetch("/api/accounts"),
        fetch(`/api/trades?accountId=${encodeURIComponent(activeAccountId)}`),
        fetch(`/api/journal?accountId=${encodeURIComponent(activeAccountId)}`),
      ]);
      const accData = await accRes.json();
      const tradesData = await tradesRes.json();
      const journalData = await journalRes.json();

      setAccounts(accData.accounts ?? []);
      setSyncLogs(accData.syncLogs ?? []);
      setTrades(tradesData.trades ?? []);
      setJournals(journalData.entries ?? []);

      if (
        accData.accounts?.length > 0 &&
        activeAccountId !== "all" &&
        !accData.accounts.some((a: TradingAccount) => a.id === activeAccountId)
      ) {
        setActiveAccountId(accData.accounts[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [activeAccountId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const activeAccount = useMemo(() => {
    if (activeAccountId === "all") return accounts[0] ?? null;
    return accounts.find((a) => a.id === activeAccountId) ?? accounts[0] ?? null;
  }, [accounts, activeAccountId]);

  const metrics = useMemo(
    () => computePortfolioMetrics(activeAccount, trades),
    [activeAccount, trades]
  );

  const handleSyncNow = async (accId?: string) => {
    const targetId = accId || activeAccount?.id;
    if (!targetId) return;
    setSyncing(true);
    try {
      const res = await fetch(`/api/accounts/${targetId}/sync`, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || "ซิงค์ข้อมูล MT5 สำเร็จ");
        await fetchAll();
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleTogglePrivacy = async (
    acc: TradingAccount,
    field: "is_public" | "hide_balance" | "hide_lots"
  ) => {
    const nextVal = acc[field] ? 0 : 1;
    await fetch(`/api/accounts/${acc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: nextVal }),
    });
    await fetchAll();
  };

  const handleDeleteTrade = async (id: string) => {
    await fetch(`/api/trades?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    showToast("ลบออเดอร์แล้ว");
    await fetchAll();
  };

  const handleDeleteJournal = async (id: string) => {
    await fetch(`/api/journal/${id}`, { method: "DELETE" });
    setSelectedDate(null);
    showToast("ลบ Journal แล้ว");
    await fetchAll();
  };

  const selectedDayTrades = useMemo(() => {
    if (!selectedDate) return [];
    return trades.filter((t) => t.trade_date === selectedDate);
  }, [trades, selectedDate]);

  const selectedDayJournal = useMemo(() => {
    if (!selectedDate) return null;
    return journals.find((j) => j.trade_date === selectedDate) ?? null;
  }, [journals, selectedDate]);

  const hideBalance = Boolean(activeAccount?.hide_balance);
  const hideLots = Boolean(activeAccount?.hide_lots);

  return (
    <div className="bg-grid-obsidian flex min-h-screen flex-col lg:flex-row">
      {/* Left Rail Navigation */}
      <aside className="flex shrink-0 flex-row items-center justify-between border-b border-[#222228] bg-[#0E0E11] px-4 py-3 lg:w-60 lg:flex-col lg:items-stretch lg:justify-start lg:border-b-0 lg:border-r lg:px-3.5 lg:py-5">
        <div className="flex items-center gap-2.5 lg:mb-7 lg:px-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E5B94C] text-[#0B0B0D] shadow-sm">
            <BarChart3 className="h-5 w-5 stroke-[2.4]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold tracking-tight text-zinc-100">
                REA Fxbook
              </span>
            </div>
            <span className="block text-[10px] font-medium text-[#E5B94C]">
              MT5 · Calendar · Notion
            </span>
          </div>
        </div>

        <nav className="flex items-center gap-1 lg:flex-col lg:items-stretch lg:gap-1.5">
          {[
            { id: "dashboard" as ActiveTab, label: "พอร์ต & ปฏิทินเทรด", icon: LayoutDashboard },
            { id: "journal" as ActiveTab, label: "Journal & Trade Ideas", icon: BookOpen },
            { id: "accounts" as ActiveTab, label: "บัญชี MT5 (Read-Only)", icon: KeyRound },
          ].map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                  active
                    ? "border border-[#E5B94C]/30 bg-[#E5B94C]/12 text-[#E5B94C]"
                    : "border border-transparent text-zinc-400 hover:bg-[#17171C] hover:text-zinc-200"
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom MT5 Read-Only Status Card */}
        <div className="mt-auto hidden rounded-xl border border-[#23232A] bg-[#131317] p-3.5 lg:block">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            Read-Only Sync Active
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
            เชื่อมต่อด้วย Investor Password เท่านั้น ซิงค์อัตโนมัติทุก{" "}
            {activeAccount?.auto_sync_hours ?? 6} ชม.
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#222228] bg-[#0B0B0D]/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={activeAccountId}
              onChange={(e) => setActiveAccountId(e.target.value)}
              className="rounded-lg border border-[#282830] bg-[#141418] px-3 py-1.5 text-xs font-medium text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.broker} · #{acc.login})
                </option>
              ))}
              {accounts.length > 1 && (
                <option value="all">ทุกบัญชีรวมกัน ({accounts.length})</option>
              )}
            </select>

            {activeAccount && (
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-400 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {activeAccount.server} · Read-Only
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleSyncNow()}
              disabled={syncing}
              className="flex items-center gap-1.5 rounded-lg border border-[#282830] bg-[#141418] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-600 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin text-[#E5B94C]" : ""}`} />
              <span className="hidden sm:inline">ซิงค์ MT5</span>
            </button>

            <button
              onClick={() => setAddTradeDate("2026-11-27")}
              className="flex items-center gap-1.5 rounded-lg border border-[#282830] bg-[#141418] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-600"
            >
              <Plus className="h-3.5 w-3.5" />
              บันทึกออเดอร์
            </button>

            <button
              onClick={() => setShowConnectModal(true)}
              className="flex items-center gap-1.5 rounded-lg bg-[#E5B94C] px-3.5 py-1.5 text-xs font-semibold text-[#0B0B0D] transition hover:bg-[#d4a83f]"
            >
              <KeyRound className="h-3.5 w-3.5" />
              เชื่อมบัญชี MT5
            </button>
          </div>
        </header>

        {/* Toast */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-[#E5B94C]/40 bg-[#16161B] px-4 py-2.5 text-xs font-medium text-zinc-100 shadow-2xl">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            {toast}
          </div>
        )}

        {/* Main Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 p-4 sm:p-6">
          {loading ? (
            <div className="flex h-64 items-center justify-center text-sm text-zinc-500">
              กำลังโหลดข้อมูลพอร์ต...
            </div>
          ) : activeTab === "dashboard" ? (
            <>
              {/* KPI Strip */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                <div className="rounded-xl border border-[#26262C] bg-[#131316] p-4">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                    Net Profit
                  </span>
                  <div
                    className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                      metrics.netProfit >= 0 ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {hideBalance
                      ? "$••••"
                      : `${metrics.netProfit >= 0 ? "+" : ""}$${metrics.netProfit.toLocaleString(
                          "en-US",
                          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                        )}`}
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-zinc-400">
                    {metrics.profitPct >= 0 ? "+" : ""}
                    {metrics.profitPct}% Return
                  </div>
                </div>

                <div className="rounded-xl border border-[#26262C] bg-[#131316] p-4">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                    Win Rate
                  </span>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-zinc-100">
                    {metrics.winRate}%
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-zinc-400">
                    {metrics.wins}W / {metrics.losses}L ({metrics.totalTrades} ไม้)
                  </div>
                </div>

                <div className="rounded-xl border border-[#26262C] bg-[#131316] p-4">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                    Profit Factor
                  </span>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#E5B94C]">
                    {metrics.profitFactor}
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-zinc-400">
                    Avg Win ${metrics.avgWin}
                  </div>
                </div>

                <div className="rounded-xl border border-[#26262C] bg-[#131316] p-4">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                    Max Drawdown
                  </span>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-400">
                    {metrics.maxDrawdownPct}%
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-zinc-400">
                    Avg Loss -${metrics.avgLoss}
                  </div>
                </div>

                <div className="col-span-2 rounded-xl border border-[#26262C] bg-[#131316] p-4 sm:col-span-1">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                    Expectancy
                  </span>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-zinc-100">
                    {hideBalance
                      ? "$•••"
                      : `${metrics.expectancy >= 0 ? "+" : ""}$${metrics.expectancy}`}
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-400">ต่อ 1 ออเดอร์</div>
                </div>
              </div>

              {/* Chart + AI Score Split */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div className="rounded-xl border border-[#26262C] bg-[#131316] p-5 lg:col-span-2">
                  <EquityChart data={metrics.equityCurve} hideBalance={hideBalance} />
                </div>
                <AiScoreCard aiScore={metrics.aiScore} />
              </div>

              {/* Trading Calendar */}
              <TradingCalendar
                year={calYear}
                month={calMonth}
                trades={trades}
                journals={journals}
                selectedDate={selectedDate}
                hideBalance={hideBalance}
                onSelectDate={(d) => setSelectedDate(d)}
                onChangeMonth={(y, m) => {
                  setCalYear(y);
                  setCalMonth(m);
                }}
                onQuickAddTrade={(d) => setAddTradeDate(d)}
              />

              {/* Recent Trades Table */}
              <div className="rounded-xl border border-[#26262C] bg-[#131316] p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[#E5B94C]" />
                    <h3 className="text-sm font-semibold text-zinc-100">
                      ประวัติออเดอร์ล่าสุด (Recent Trades)
                    </h3>
                  </div>
                  <span className="text-xs text-zinc-500">
                    คลิกวันที่ในปฏิทินเพื่อเปิด Notion Journal & วางภาพกราฟ
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#232329] text-[11px] uppercase tracking-wider text-zinc-500">
                        <th className="py-2.5 pr-3">วันที่</th>
                        <th className="py-2.5 pr-3">Symbol</th>
                        <th className="py-2.5 pr-3">Type</th>
                        <th className="py-2.5 pr-3">Lots</th>
                        <th className="py-2.5 pr-3">Open → Close</th>
                        <th className="py-2.5 pr-3">Setup</th>
                        <th className="py-2.5 text-right">Profit</th>
                        <th className="py-2.5 pl-3 text-right"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1D1D23]">
                      {trades.slice(0, 12).map((t) => (
                        <tr
                          key={t.id}
                          onClick={() => setSelectedDate(t.trade_date)}
                          className="cursor-pointer transition hover:bg-[#19191F]"
                        >
                          <td className="py-2.5 pr-3 font-mono text-zinc-400">
                            {t.trade_date}
                          </td>
                          <td className="py-2.5 pr-3 font-semibold text-zinc-100">
                            {t.symbol}
                          </td>
                          <td className="py-2.5 pr-3">
                            <span
                              className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                t.direction === "BUY"
                                  ? "bg-emerald-500/15 text-emerald-400"
                                  : "bg-rose-500/15 text-rose-400"
                              }`}
                            >
                              {t.direction}
                            </span>
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-zinc-300">
                            {hideLots ? "••" : t.lots.toFixed(2)}
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-zinc-400">
                            {t.open_price} → {t.close_price}
                          </td>
                          <td className="py-2.5 pr-3">
                            <span className="rounded bg-[#1C1C22] px-2 py-0.5 text-[11px] text-zinc-300">
                              {t.setup_tag}
                            </span>
                          </td>
                          <td
                            className={`py-2.5 text-right font-mono font-semibold tabular-nums ${
                              t.profit >= 0 ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {hideBalance
                              ? "$•••"
                              : `${t.profit >= 0 ? "+" : ""}$${t.profit.toFixed(2)}`}
                          </td>
                          <td className="py-2.5 pl-3 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteTrade(t.id);
                              }}
                              className="rounded p-1 text-zinc-600 hover:bg-rose-500/10 hover:text-rose-400"
                              title="ลบออเดอร์"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : activeTab === "journal" ? (
            /* Notion-Style Journal & Trade Ideas Gallery */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-zinc-100">
                    Notion Trading Journal & Trade Ideas
                  </h2>
                  <p className="text-xs text-zinc-400">
                    บันทึกแผนการเทรด แนบภาพกราฟด้วย Ctrl+V หรือ Drag & Drop ได้เหมือน Notion
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {["ALL", "XAUUSD", "EURUSD", "NAS100", "BTCUSD"].map((p) => (
                    <button
                      key={p}
                      onClick={() => setJournalFilterPair(p)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        journalFilterPair === p
                          ? "bg-[#E5B94C] text-[#0B0B0D]"
                          : "border border-[#26262C] bg-[#131316] text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    onClick={() =>
                      setSelectedDate(new Date().toISOString().slice(0, 10))
                    }
                    className="flex items-center gap-1.5 rounded-lg bg-[#E5B94C] px-3 py-1.5 text-xs font-semibold text-[#0B0B0D]"
                  >
                    <Plus className="h-3.5 w-3.5" /> เขียน Journal ใหม่
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {journals
                  .filter(
                    (j) => journalFilterPair === "ALL" || j.pair === journalFilterPair
                  )
                  .map((entry) => {
                    const firstImg = entry.blocks.find((b) => b.type === "image" && b.imageUrl);
                    const previewText = entry.blocks.find(
                      (b) => b.type === "callout" || b.type === "paragraph"
                    )?.content;

                    return (
                      <div
                        key={entry.id}
                        onClick={() => setSelectedDate(entry.trade_date)}
                        className="group cursor-pointer overflow-hidden rounded-xl border border-[#26262C] bg-[#131316] transition hover:border-[#E5B94C]/50"
                      >
                        {firstImg?.imageUrl && (
                          <div className="h-48 w-full overflow-hidden border-b border-[#222228] bg-[#0B0B0D]">
                            <img
                              src={firstImg.imageUrl}
                              alt={entry.title}
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                            />
                          </div>
                        )}
                        <div className="p-4">
                          <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="font-mono text-zinc-400">
                              {entry.trade_date}
                            </span>
                            <span className="rounded bg-[#1E1E24] px-2 py-0.5 font-mono font-semibold text-zinc-200">
                              {entry.pair}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 font-mono font-semibold ${
                                entry.direction === "LONG"
                                  ? "bg-emerald-500/15 text-emerald-400"
                                  : entry.direction === "SHORT"
                                  ? "bg-rose-500/15 text-rose-400"
                                  : "bg-zinc-800 text-zinc-300"
                              }`}
                            >
                              {entry.direction} · {entry.timeframe}
                            </span>
                            {entry.is_public_idea === 1 && (
                              <span className="inline-flex items-center gap-1 rounded bg-[#E5B94C]/15 px-1.5 py-0.5 text-[#E5B94C]">
                                <Globe className="h-3 w-3" /> Idea
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-semibold text-zinc-100 group-hover:text-[#E5B94C]">
                            {entry.title}
                          </h3>
                          {previewText && (
                            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                              {previewText}
                            </p>
                          )}
                          <div className="mt-3 flex items-center gap-3 text-[11px] text-zinc-500">
                            <span className="flex items-center gap-1">
                              <ImageIcon className="h-3 w-3" />
                              {entry.blocks.filter((b) => b.type === "image").length} ภาพ
                            </span>
                            <span>{entry.blocks.length} บล็อก</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          ) : (
            /* MT5 Read-Only Accounts & Sync Logs */
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-zinc-100">
                    บัญชี MT5 ที่เชื่อมต่อ (Investor Password · Read-Only)
                  </h2>
                  <p className="text-xs text-zinc-400">
                    จัดการรหัสผ่านดูอย่างเดียว ตั้งค่าความเป็นส่วนตัว และดูประวัติการซิงค์อัตโนมัติ
                  </p>
                </div>
                <button
                  onClick={() => setShowConnectModal(true)}
                  className="flex items-center gap-1.5 rounded-lg bg-[#E5B94C] px-3.5 py-2 text-xs font-semibold text-[#0B0B0D]"
                >
                  <Plus className="h-3.5 w-3.5" /> เชื่อมบัญชี MT5 ใหม่
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {accounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="rounded-xl border border-[#26262C] bg-[#131316] p-5"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold text-zinc-100">
                            {acc.name}
                          </h3>
                          <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                            {acc.platform} Read-Only
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-xs text-zinc-400">
                          {acc.broker} · {acc.server} · #{acc.login}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                          Investor Pass: {acc.investor_password_masked}
                        </p>
                      </div>

                      <button
                        onClick={() => handleSyncNow(acc.id)}
                        className="flex items-center gap-1 rounded-lg border border-[#282830] bg-[#18181D] px-2.5 py-1.5 text-xs text-zinc-200 hover:border-[#E5B94C]/50"
                      >
                        <RefreshCw className="h-3 w-3" /> Sync
                      </button>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-[#222228] bg-[#0E0E12] p-3 text-xs">
                      <div>
                        <span className="text-zinc-500">Balance ปัจจุบัน</span>
                        <div className="font-mono text-sm font-semibold text-zinc-100">
                          {acc.hide_balance
                            ? "$••••••"
                            : `$${acc.current_balance.toLocaleString("en-US", {
                                minimumFractionDigits: 2,
                              })}`}
                        </div>
                      </div>
                      <div>
                        <span className="text-zinc-500">ซิงค์อัตโนมัติ</span>
                        <div className="font-mono text-sm font-semibold text-[#E5B94C]">
                          ทุก {acc.auto_sync_hours} ชม.
                        </div>
                      </div>
                    </div>

                    {/* Privacy Toggles */}
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        onClick={() => handleTogglePrivacy(acc, "is_public")}
                        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                          acc.is_public
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                            : "border-[#26262C] bg-[#18181D] text-zinc-400"
                        }`}
                      >
                        {acc.is_public ? (
                          <Globe className="h-3.5 w-3.5" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" />
                        )}
                        {acc.is_public ? "Public Profile" : "Private"}
                      </button>

                      <button
                        onClick={() => handleTogglePrivacy(acc, "hide_balance")}
                        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                          acc.hide_balance
                            ? "border-amber-500/30 bg-amber-500/10 text-amber-400"
                            : "border-[#26262C] bg-[#18181D] text-zinc-400"
                        }`}
                      >
                        {acc.hide_balance ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                        {acc.hide_balance ? "ซ่อนยอดเงินอยู่" : "แสดงยอดเงิน"}
                      </button>

                      <button
                        onClick={() => handleTogglePrivacy(acc, "hide_lots")}
                        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                          acc.hide_lots
                            ? "border-amber-500/30 bg-amber-500/10 text-amber-400"
                            : "border-[#26262C] bg-[#18181D] text-zinc-400"
                        }`}
                      >
                        {acc.hide_lots ? "ซ่อน Lot Size" : "แสดง Lot Size"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Sync Logs */}
              <div className="rounded-xl border border-[#26262C] bg-[#131316] p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-100">
                  <TrendingUp className="h-4 w-4 text-[#E5B94C]" />
                  Sync Activity Logs
                </div>
                <div className="space-y-2">
                  {syncLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#202026] bg-[#0E0E12] px-3 py-2 text-xs"
                    >
                      <span className="text-zinc-300">{log.message}</span>
                      <span className="font-mono text-[11px] text-zinc-500">
                        {new Date(log.created_at).toLocaleString("th-TH")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Notion Journal Drawer */}
      {selectedDate && (
        <NotionJournalEditor
          accountId={activeAccount?.id || "acc-gold-breakout"}
          dateStr={selectedDate}
          dayTrades={selectedDayTrades}
          existingEntry={selectedDayJournal}
          onClose={() => setSelectedDate(null)}
          onSaved={() => {
            fetchAll();
          }}
          onDeleteEntry={handleDeleteJournal}
        />
      )}

      {/* Connect MT5 / Import Modal */}
      {showConnectModal && (
        <ConnectMt5Modal
          accounts={accounts}
          activeAccountId={activeAccountId}
          onClose={() => setShowConnectModal(false)}
          onConnected={(acc) => {
            setActiveAccountId(acc.id);
            showToast(`เชื่อมต่อ ${acc.name} สำเร็จ`);
            fetchAll();
          }}
          onImported={() => {
            showToast("นำเข้าประวัติเทรดจาก MT5 Report เรียบร้อย");
            fetchAll();
          }}
        />
      )}

      {/* Quick Add Trade Modal */}
      {addTradeDate && (
        <AddTradeModal
          accountId={activeAccount?.id || "acc-gold-breakout"}
          defaultDate={addTradeDate}
          onClose={() => setAddTradeDate(null)}
          onAdded={() => {
            showToast("บันทึกออเดอร์ลงปฏิทินแล้ว");
            fetchAll();
          }}
        />
      )}
    </div>
  );
}
