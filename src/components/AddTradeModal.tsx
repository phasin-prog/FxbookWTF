"use client";

import React, { useState } from "react";
import { Loader2, Plus, X } from "lucide-react";

interface AddTradeModalProps {
  accountId: string;
  defaultDate: string;
  onClose: () => void;
  onAdded: () => void;
}

export function AddTradeModal({
  accountId,
  defaultDate,
  onClose,
  onAdded,
}: AddTradeModalProps) {
  const [symbol, setSymbol] = useState("XAUUSD");
  const [direction, setDirection] = useState<"BUY" | "SELL">("BUY");
  const [lots, setLots] = useState("0.50");
  const [tradeDate, setTradeDate] = useState(defaultDate);
  const [openPrice, setOpenPrice] = useState("2780.00");
  const [closePrice, setClosePrice] = useState("2788.00");
  const [profit, setProfit] = useState("400");
  const [setupTag, setSetupTag] = useState("SMC / FVG");
  const [session, setSession] = useState("London");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/trades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          account_id: accountId,
          symbol,
          direction,
          lots: Number(lots) || 0.1,
          trade_date: tradeDate,
          open_price: Number(openPrice) || 0,
          close_price: Number(closePrice) || 0,
          profit: Number(profit) || 0,
          setup_tag: setupTag,
          session,
        }),
      });
      if (res.ok) {
        onAdded();
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-[#26262C] bg-[#131316] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#232329] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-zinc-100">
            บันทึกออเดอร์ลงปฏิทิน
          </h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-[#1E1E24] hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 p-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">คู่เทรด</label>
              <input
                type="text"
                required
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">ฝั่ง</label>
              <select
                value={direction}
                onChange={(e) => setDirection(e.target.value as "BUY" | "SELL")}
                className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
              >
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">วันที่ปิด</label>
              <input
                type="date"
                required
                value={tradeDate}
                onChange={(e) => setTradeDate(e.target.value)}
                className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-2.5 py-2 font-mono text-xs text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Lots</label>
              <input
                type="number"
                step="0.01"
                value={lots}
                onChange={(e) => setLots(e.target.value)}
                className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">กำไร/ขาดทุน ($)</label>
              <input
                type="number"
                step="0.01"
                required
                value={profit}
                onChange={(e) => setProfit(e.target.value)}
                className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Open Price</label>
              <input
                type="number"
                step="any"
                value={openPrice}
                onChange={(e) => setOpenPrice(e.target.value)}
                className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Close Price</label>
              <input
                type="number"
                step="any"
                value={closePrice}
                onChange={(e) => setClosePrice(e.target.value)}
                className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Setup / Strategy</label>
              <input
                type="text"
                value={setupTag}
                onChange={(e) => setSetupTag(e.target.value)}
                className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-2 text-xs text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Session</label>
              <select
                value={session}
                onChange={(e) => setSession(e.target.value)}
                className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-2 text-xs text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
              >
                <option value="London">London</option>
                <option value="New York">New York</option>
                <option value="Asia">Asia</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#26262C] px-4 py-2 text-xs text-zinc-300 hover:bg-[#1B1B20]"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 rounded-lg bg-[#E5B94C] px-4 py-2 text-xs font-semibold text-[#0B0B0D] hover:bg-[#d4a83f]"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              บันทึกออเดอร์
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
