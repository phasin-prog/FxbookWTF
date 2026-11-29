"use client";

import React, { useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  Plus,
} from "lucide-react";
import type { JournalEntry, Trade } from "@/lib/types";

interface TradingCalendarProps {
  year: number;
  month: number; // 0-indexed (0 = Jan, 10 = Nov)
  trades: Trade[];
  journals: JournalEntry[];
  selectedDate: string | null;
  hideBalance?: boolean;
  onSelectDate: (dateStr: string) => void;
  onChangeMonth: (year: number, month: number) => void;
  onQuickAddTrade: (dateStr: string) => void;
}

const THAI_MONTHS = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];

const WEEKDAYS = ["จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส.", "อา."];

export function TradingCalendar({
  year,
  month,
  trades,
  journals,
  selectedDate,
  hideBalance = false,
  onSelectDate,
  onChangeMonth,
  onQuickAddTrade,
}: TradingCalendarProps) {
  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;

  const tradesByDate = useMemo(() => {
    const map = new Map<string, Trade[]>();
    for (const t of trades) {
      if (!t.trade_date.startsWith(monthPrefix)) continue;
      const arr = map.get(t.trade_date) ?? [];
      arr.push(t);
      map.set(t.trade_date, arr);
    }
    return map;
  }, [trades, monthPrefix]);

  const journalsByDate = useMemo(() => {
    const map = new Map<string, JournalEntry[]>();
    for (const j of journals) {
      const arr = map.get(j.trade_date) ?? [];
      arr.push(j);
      map.set(j.trade_date, arr);
    }
    return map;
  }, [journals]);

  // Build calendar grid starting on Monday
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const weeks: Array<{
    days: Array<{ dateStr: string | null; dayNum: number | null }>;
    weeklyProfit: number;
    weeklyTrades: number;
  }> = [];

  for (let i = 0; i < totalCells; i += 7) {
    const weekDays: Array<{ dateStr: string | null; dayNum: number | null }> = [];
    let weeklyProfit = 0;
    let weeklyTrades = 0;

    for (let j = 0; j < 7; j++) {
      const cellIndex = i + j;
      const dayNum = cellIndex - startOffset + 1;
      if (dayNum < 1 || dayNum > daysInMonth) {
        weekDays.push({ dateStr: null, dayNum: null });
      } else {
        const dateStr = `${monthPrefix}-${String(dayNum).padStart(2, "0")}`;
        weekDays.push({ dateStr, dayNum });
        const dayTrades = tradesByDate.get(dateStr) ?? [];
        weeklyTrades += dayTrades.length;
        weeklyProfit += dayTrades.reduce((acc, t) => acc + t.profit, 0);
      }
    }

    weeks.push({ days: weekDays, weeklyProfit, weeklyTrades });
  }

  // Monthly totals
  const monthSummary = useMemo(() => {
    let totalPnl = 0;
    let winDays = 0;
    let lossDays = 0;
    let totalTradesCount = 0;

    for (const dayTrades of tradesByDate.values()) {
      const sum = dayTrades.reduce((a, b) => a + b.profit, 0);
      totalPnl += sum;
      totalTradesCount += dayTrades.length;
      if (sum > 0) winDays++;
      else if (sum < 0) lossDays++;
    }

    return { totalPnl, winDays, lossDays, totalTradesCount };
  }, [tradesByDate]);

  const handlePrev = () => {
    if (month === 0) onChangeMonth(year - 1, 11);
    else onChangeMonth(year, month - 1);
  };

  const handleNext = () => {
    if (month === 11) onChangeMonth(year + 1, 0);
    else onChangeMonth(year, month + 1);
  };

  return (
    <div className="rounded-xl border border-[#26262C] bg-[#131316] p-4 sm:p-5">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-base font-semibold text-zinc-100">
            Trading Calendar
          </h2>
          <div className="flex items-center rounded-lg border border-[#26262C] bg-[#0B0B0D] p-0.5">
            <button
              onClick={handlePrev}
              className="rounded-md p-1.5 text-zinc-400 transition hover:bg-[#1C1C22] hover:text-zinc-100"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[140px] px-2 text-center text-sm font-medium text-zinc-200">
              {THAI_MONTHS[month]} {year}
            </span>
            <button
              onClick={handleNext}
              className="rounded-md p-1.5 text-zinc-400 transition hover:bg-[#1C1C22] hover:text-zinc-100"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Monthly Stats Strip */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-1.5">
            <span className="text-zinc-500">เดือนนี้: </span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                monthSummary.totalPnl >= 0 ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {hideBalance
                ? "$••••"
                : `${monthSummary.totalPnl >= 0 ? "+" : ""}$${monthSummary.totalPnl.toFixed(2)}`}
            </span>
          </div>
          <div className="rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-1.5 font-mono tabular-nums text-zinc-300">
            <span className="text-emerald-400">{monthSummary.winDays}W</span>
            <span className="mx-1 text-zinc-600">/</span>
            <span className="text-rose-400">{monthSummary.lossDays}L</span>
            <span className="ml-2 text-zinc-500">({monthSummary.totalTradesCount} ไม้)</span>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-[680px]">
          <div className="mb-1.5 grid grid-cols-8 gap-1.5 text-center text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
            <div className="py-1 text-[#E5B94C]">สัปดาห์</div>
          </div>

          <div className="space-y-1.5">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-cols-8 gap-1.5">
                {week.days.map((cell, dIdx) => {
                  if (!cell.dateStr || !cell.dayNum) {
                    return (
                      <div
                        key={dIdx}
                        className="h-24 rounded-lg border border-[#1B1B20] bg-[#0E0E11]/60"
                      />
                    );
                  }

                  const dayTrades = tradesByDate.get(cell.dateStr) ?? [];
                  const dayJournals = journalsByDate.get(cell.dateStr) ?? [];
                  const dayProfit = dayTrades.reduce((a, b) => a + b.profit, 0);
                  const hasTrades = dayTrades.length > 0;
                  const hasImages = dayJournals.some((j) =>
                    j.blocks.some((b) => b.type === "image")
                  );
                  const isSelected = selectedDate === cell.dateStr;

                  let surfaceClass =
                    "border-[#232329] bg-[#16161B] hover:border-zinc-600";
                  if (hasTrades && dayProfit > 0) {
                    surfaceClass =
                      "border-emerald-500/25 bg-emerald-500/[0.07] hover:border-emerald-400/50";
                  } else if (hasTrades && dayProfit < 0) {
                    surfaceClass =
                      "border-rose-500/25 bg-rose-500/[0.07] hover:border-rose-400/50";
                  }

                  if (isSelected) {
                    surfaceClass += " ring-1 ring-[#E5B94C] border-[#E5B94C]";
                  }

                  return (
                    <div
                      key={cell.dateStr}
                      onClick={() => onSelectDate(cell.dateStr!)}
                      className={`group relative flex h-24 cursor-pointer flex-col justify-between rounded-lg border p-2 transition ${surfaceClass}`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`font-mono text-xs font-medium ${
                            isSelected ? "text-[#E5B94C]" : "text-zinc-400"
                          }`}
                        >
                          {cell.dayNum}
                        </span>
                        <div className="flex items-center gap-1">
                          {hasImages && (
                            <span
                              title="มีภาพกราฟใน Journal"
                              className="text-[#E5B94C]"
                            >
                              <ImageIcon className="h-3 w-3" />
                            </span>
                          )}
                          {dayJournals.length > 0 && !hasImages && (
                            <span title="มีโน้ต Journal" className="text-zinc-400">
                              <FileText className="h-3 w-3" />
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onQuickAddTrade(cell.dateStr!);
                            }}
                            title="เพิ่มออเดอร์วันนี้"
                            className="hidden rounded p-0.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 group-hover:block"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      {hasTrades ? (
                        <div className="mt-auto">
                          <div
                            className={`font-mono text-xs font-semibold tabular-nums ${
                              dayProfit >= 0 ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {hideBalance
                              ? "$•••"
                              : `${dayProfit >= 0 ? "+" : ""}$${dayProfit.toFixed(0)}`}
                          </div>
                          <div className="mt-0.5 text-[10px] text-zinc-500">
                            {dayTrades.length} ไม้
                          </div>
                        </div>
                      ) : (
                        <div className="mt-auto text-[10px] text-zinc-600 opacity-0 transition group-hover:opacity-100">
                          เปิด Journal
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Weekly Summary Column */}
                <div className="flex h-24 flex-col justify-between rounded-lg border border-[#232329] bg-[#0E0E12] p-2">
                  <span className="text-[10px] font-medium text-zinc-500">
                    Week {wIdx + 1}
                  </span>
                  <div>
                    <div
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        week.weeklyTrades === 0
                          ? "text-zinc-600"
                          : week.weeklyProfit >= 0
                          ? "text-emerald-400"
                          : "text-rose-400"
                      }`}
                    >
                      {week.weeklyTrades === 0
                        ? "—"
                        : hideBalance
                        ? "$•••"
                        : `${week.weeklyProfit >= 0 ? "+" : ""}$${week.weeklyProfit.toFixed(
                            0
                          )}`}
                    </div>
                    <div className="mt-0.5 text-[10px] text-zinc-500">
                      {week.weeklyTrades} trades
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
