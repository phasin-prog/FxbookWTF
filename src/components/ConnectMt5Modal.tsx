"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  FileSpreadsheet,
  KeyRound,
  Loader2,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { parseMt5Report, type ParsedMt5Trade } from "@/lib/mt5-parser";
import type { TradingAccount } from "@/lib/types";

interface ConnectMt5ModalProps {
  accounts: TradingAccount[];
  activeAccountId: string;
  onClose: () => void;
  onConnected: (account: TradingAccount) => void;
  onImported: () => void;
}

const BROKER_PRESETS = [
  { broker: "Exness", server: "Exness-MT5Real12" },
  { broker: "IC Markets", server: "ICMarketsSC-MT5-2" },
  { broker: "XM Global", server: "XMGlobal-MT5 4" },
  { broker: "Pepperstone", server: "Pepperstone-MT5-Live01" },
  { broker: "Vantage", server: "VantageInternational-Live 3" },
  { broker: "FBS", server: "FBS-Real" },
];

export function ConnectMt5Modal({
  accounts,
  activeAccountId,
  onClose,
  onConnected,
  onImported,
}: ConnectMt5ModalProps) {
  const [tab, setTab] = useState<"connect" | "import">("connect");

  // Connect state
  const [name, setName] = useState("");
  const [broker, setBroker] = useState("Exness");
  const [server, setServer] = useState("Exness-MT5Real12");
  const [login, setLogin] = useState("");
  const [investorPassword, setInvestorPassword] = useState("");
  const [initialBalance, setInitialBalance] = useState("10000");
  const [autoSyncHours, setAutoSyncHours] = useState("6");
  const [seedSamples, setSeedSamples] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Import state
  const [targetAccountId, setTargetAccountId] = useState(
    activeAccountId === "all" ? accounts[0]?.id || "" : activeAccountId
  );
  const [parsedTrades, setParsedTrades] = useState<ParsedMt5Trade[]>([]);
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name || `${broker} MT5`,
          broker,
          server,
          login,
          investorPassword,
          initialBalance: Number(initialBalance) || 10000,
          autoSyncHours: Number(autoSyncHours) || 6,
          seedSampleTrades: seedSamples,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "เชื่อมต่อไม่สำเร็จ");
        return;
      }
      onConnected(data.account);
      onClose();
    } catch {
      setError("เกิดข้อผิดพลาดในการเชื่อมต่อ");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileSelect = async (file: File) => {
    setImportFileName(file.name);
    const text = await file.text();
    const parsed = parseMt5Report(text);
    setParsedTrades(parsed);
  };

  const handleImportSubmit = async () => {
    if (!targetAccountId || parsedTrades.length === 0) return;
    setImporting(true);
    try {
      const res = await fetch(`/api/accounts/${targetAccountId}/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trades: parsedTrades }),
      });
      if (res.ok) {
        onImported();
        onClose();
      }
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-[#26262C] bg-[#131316] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#232329] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E5B94C]/15 text-[#E5B94C]">
              <KeyRound className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">
                เชื่อมบัญชี MT5 & นำเข้าประวัติเทรด
              </h3>
              <p className="text-[11px] text-zinc-500">
                Read-Only Investor Password · ปลอดภัย 100%
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-[#1E1E24] hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#232329] px-5">
          <button
            type="button"
            onClick={() => setTab("connect")}
            className={`border-b-2 px-3 py-2.5 text-xs font-medium transition ${
              tab === "connect"
                ? "border-[#E5B94C] text-[#E5B94C]"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            เชื่อมโปรไฟล์ MT5 (Investor Password)
          </button>
          <button
            type="button"
            onClick={() => setTab("import")}
            className={`border-b-2 px-3 py-2.5 text-xs font-medium transition ${
              tab === "import"
                ? "border-[#E5B94C] text-[#E5B94C]"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            นำเข้าไฟล์ MT5 Report (.html / .csv)
          </button>
        </div>

        {tab === "connect" ? (
          <form onSubmit={handleConnect} className="space-y-3.5 p-5">
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] p-3 text-xs text-emerald-300">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <div>
                ใช้เฉพาะ <strong>Investor Password (รหัสดูผ่านอย่างเดียว)</strong>{" "}
                ระบบไม่สามารถเปิด/ปิดออเดอร์ หรือถอนเงินจากบัญชีของคุณได้
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  ชื่อพอร์ต (Display Name)
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="เช่น Gold Sniper · Exness"
                  className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-[#E5B94C] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">โบรกเกอร์</label>
                <select
                  value={broker}
                  onChange={(e) => {
                    const b = e.target.value;
                    setBroker(b);
                    const preset = BROKER_PRESETS.find((p) => p.broker === b);
                    if (preset) setServer(preset.server);
                  }}
                  className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-2 text-xs text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
                >
                  {BROKER_PRESETS.map((p) => (
                    <option key={p.broker} value={p.broker}>
                      {p.broker}
                    </option>
                  ))}
                  <option value="Other">Other MT5 Broker</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  MT5 Server Name
                </label>
                <input
                  type="text"
                  required
                  value={server}
                  onChange={(e) => setServer(e.target.value)}
                  placeholder="Exness-MT5Real12"
                  className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  MT5 Login (Account ID)
                </label>
                <input
                  type="text"
                  required
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  placeholder="84920145"
                  className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Investor Password (รหัสดูผ่านอย่างเดียว)
              </label>
              <input
                type="password"
                required
                value={investorPassword}
                onChange={(e) => setInvestorPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  เงินทุนเริ่มต้น (USD)
                </label>
                <input
                  type="number"
                  value={initialBalance}
                  onChange={(e) => setInitialBalance(e.target.value)}
                  className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  ซิงค์อัตโนมัติ (Auto-Sync)
                </label>
                <select
                  value={autoSyncHours}
                  onChange={(e) => setAutoSyncHours(e.target.value)}
                  className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-2 text-xs text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
                >
                  <option value="1">ทุก 1 ชั่วโมง</option>
                  <option value="6">ทุก 6 ชั่วโมง (แนะนำ)</option>
                  <option value="12">ทุก 12 ชั่วโมง</option>
                </select>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-zinc-400">
              <input
                type="checkbox"
                checked={seedSamples}
                onChange={(e) => setSeedSamples(e.target.checked)}
                className="accent-[#E5B94C]"
              />
              ดึงประวัติตัวอย่างเบื้องต้นทันทีเพื่อทดสอบปฏิทิน (สามารถลบ/นำเข้าจริงทีหลังได้)
            </label>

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
                disabled={submitting}
                className="flex items-center gap-1.5 rounded-lg bg-[#E5B94C] px-4 py-2 text-xs font-semibold text-[#0B0B0D] transition hover:bg-[#d4a83f] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                เชื่อมต่อบัญชี MT5
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4 p-5">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                เลือกบัญชีปลายทาง
              </label>
              <select
                value={targetAccountId}
                onChange={(e) => setTargetAccountId(e.target.value)}
                className="w-full rounded-lg border border-[#26262C] bg-[#0B0B0D] px-3 py-2 text-xs text-zinc-100 focus:border-[#E5B94C] focus:outline-none"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.server} · #{acc.login})
                  </option>
                ))}
              </select>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#34343D] bg-[#0B0B0D] p-6 text-center transition hover:border-[#E5B94C]/60">
              <Upload className="mb-2 h-6 w-6 text-[#E5B94C]" />
              <span className="text-xs font-medium text-zinc-200">
                {importFileName || "คลิกเพื่อเลือกไฟล์ MT5 Report (.html, .htm, .csv)"}
              </span>
              <span className="mt-1 text-[11px] text-zinc-500">
                Export จาก MT5: Account History → Save as Report (HTML / CSV)
              </span>
              <input
                type="file"
                accept=".html,.htm,.csv,.txt"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileSelect(f);
                }}
              />
            </label>

            {parsedTrades.length > 0 && (
              <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs">
                <div className="flex items-center gap-2 text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  พบออเดอร์ทั้งหมด <strong>{parsedTrades.length}</strong> รายการ
                </div>
                <span className="font-mono font-semibold text-emerald-400">
                  Net: $
                  {parsedTrades
                    .reduce((a, b) => a + b.profit, 0)
                    .toFixed(2)}
                </span>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#26262C] px-4 py-2 text-xs text-zinc-300 hover:bg-[#1B1B20]"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={parsedTrades.length === 0 || importing}
                onClick={handleImportSubmit}
                className="flex items-center gap-1.5 rounded-lg bg-[#E5B94C] px-4 py-2 text-xs font-semibold text-[#0B0B0D] transition hover:bg-[#d4a83f] disabled:opacity-50"
              >
                {importing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                )}
                นำเข้า {parsedTrades.length} ออเดอร์
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
