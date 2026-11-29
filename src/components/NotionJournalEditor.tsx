"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckSquare,
  Globe,
  Heading2,
  ImagePlus,
  Loader2,
  Maximize2,
  Minus,
  Plus,
  Save,
  Square,
  Trash2,
  Type,
  X,
} from "lucide-react";
import type { BlockType, JournalBlock, JournalEntry, Trade } from "@/lib/types";

interface NotionJournalEditorProps {
  accountId: string;
  dateStr: string;
  dayTrades: Trade[];
  existingEntry: JournalEntry | null;
  onClose: () => void;
  onSaved: (entry: JournalEntry) => void;
  onDeleteEntry?: (id: string) => void;
}

const PAIRS = ["XAUUSD", "EURUSD", "GBPUSD", "NAS100", "BTCUSD", "USDJPY", "US30"];
const TIMEFRAMES = ["M5", "M15", "M30", "1H", "4H", "1D"];
const MOODS: Array<{ value: JournalEntry["mood"]; label: string }> = [
  { value: "disciplined", label: "มีวินัย" },
  { value: "confident", label: "มั่นใจ" },
  { value: "calm", label: "นิ่ง/รอได้" },
  { value: "fomo", label: "FOMO" },
  { value: "revenge", label: "หัวร้อน" },
];

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export function NotionJournalEditor({
  accountId,
  dateStr,
  dayTrades,
  existingEntry,
  onClose,
  onSaved,
  onDeleteEntry,
}: NotionJournalEditorProps) {
  const [title, setTitle] = useState(
    existingEntry?.title || `Trading Journal · ${dateStr}`
  );
  const [pair, setPair] = useState(
    existingEntry?.pair || dayTrades[0]?.symbol || "XAUUSD"
  );
  const [direction, setDirection] = useState<JournalEntry["direction"]>(
    existingEntry?.direction || "LONG"
  );
  const [timeframe, setTimeframe] = useState(existingEntry?.timeframe || "1H");
  const [mood, setMood] = useState<JournalEntry["mood"]>(
    existingEntry?.mood || "disciplined"
  );
  const [isPublicIdea, setIsPublicIdea] = useState(
    Boolean(existingEntry?.is_public_idea)
  );
  const [blocks, setBlocks] = useState<JournalBlock[]>(
    existingEntry?.blocks?.length
      ? existingEntry.blocks
      : [
          {
            id: uid(),
            type: "callout",
            content:
              "วางภาพกราฟด้วย Ctrl+V หรือลากไฟล์รูปมาวางในหน้านี้ได้เลย — พิมพ์ / เพื่อแทรกบล็อกแบบ Notion",
          },
          { id: uid(), type: "paragraph", content: "" },
        ]
  );

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [slashBlockId, setSlashBlockId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTitle(existingEntry?.title || `Trading Journal · ${dateStr}`);
    setPair(existingEntry?.pair || dayTrades[0]?.symbol || "XAUUSD");
    setDirection(existingEntry?.direction || "LONG");
    setTimeframe(existingEntry?.timeframe || "1H");
    setMood(existingEntry?.mood || "disciplined");
    setIsPublicIdea(Boolean(existingEntry?.is_public_idea));
    setBlocks(
      existingEntry?.blocks?.length
        ? existingEntry.blocks
        : [
            {
              id: uid(),
              type: "callout",
              content:
                "วางภาพกราฟด้วย Ctrl+V หรือลากไฟล์รูปมาวางในหน้านี้ได้เลย — พิมพ์ / เพื่อแทรกบล็อกแบบ Notion",
            },
            { id: uid(), type: "paragraph", content: "" },
          ]
    );
  }, [existingEntry, dateStr, dayTrades]);

  const uploadImageFile = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (data.url) {
        const newBlock: JournalBlock = {
          id: uid(),
          type: "image",
          content: "",
          imageUrl: data.url,
          caption: file.name.replace(/\.[^.]+$/, "") || "Chart Screenshot",
        };
        setBlocks((prev) => [...prev, newBlock, { id: uid(), type: "paragraph", content: "" }]);
        setStatusMsg("อัปโหลดภาพกราฟเรียบร้อย");
        setTimeout(() => setStatusMsg(null), 2500);
      }
    } finally {
      setUploading(false);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) await uploadImageFile(file);
        break;
      }
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files).filter((f) =>
      f.type.startsWith("image/")
    );
    for (const file of files) {
      await uploadImageFile(file);
    }
  };

  const addBlock = (type: BlockType, afterId?: string) => {
    if (type === "image") {
      fileInputRef.current?.click();
      setSlashBlockId(null);
      return;
    }
    const newBlock: JournalBlock = {
      id: uid(),
      type,
      content: "",
      checked: type === "checklist" ? false : undefined,
    };
    setBlocks((prev) => {
      if (!afterId) return [...prev, newBlock];
      const idx = prev.findIndex((b) => b.id === afterId);
      if (idx === -1) return [...prev, newBlock];
      const copy = [...prev];
      copy.splice(idx + 1, 0, newBlock);
      return copy;
    });
    setSlashBlockId(null);
  };

  const updateBlock = (id: string, patch: Partial<JournalBlock>) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const removeBlock = (id: string) => {
    setBlocks((prev) => {
      const filtered = prev.filter((b) => b.id !== id);
      return filtered.length ? filtered : [{ id: uid(), type: "paragraph", content: "" }];
    });
  };

  const moveBlock = (id: string, dir: -1 | 1) => {
    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: existingEntry?.id,
          account_id: accountId,
          trade_date: dateStr,
          title,
          pair,
          direction,
          timeframe,
          mood,
          blocks,
          is_public_idea: isPublicIdea ? 1 : 0,
        }),
      });
      const data = await res.json();
      if (data.entry) {
        onSaved(data.entry);
        setStatusMsg("บันทึก Journal แล้ว");
        setTimeout(() => setStatusMsg(null), 2500);
      }
    } finally {
      setSaving(false);
    }
  };

  const dayPnl = dayTrades.reduce((a, b) => a + b.profit, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs">
      <div
        onPaste={handlePaste}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`relative flex h-full w-full max-w-2xl flex-col border-l bg-[#111114] shadow-2xl transition ${
          dragOver ? "border-[#E5B94C] ring-2 ring-[#E5B94C]/40" : "border-[#26262C]"
        }`}
      >
        {/* Top Action Bar */}
        <div className="flex items-center justify-between border-b border-[#232329] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="rounded-md border border-[#2A2A32] bg-[#18181D] px-2.5 py-1 font-mono text-xs text-zinc-300">
              {dateStr}
            </span>
            {dayTrades.length > 0 && (
              <span
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold tabular-nums ${
                  dayPnl >= 0
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "bg-rose-500/15 text-rose-400"
                }`}
              >
                {dayPnl >= 0 ? "+" : ""}${dayPnl.toFixed(2)} ({dayTrades.length} ไม้)
              </span>
            )}
            {statusMsg && (
              <span className="text-xs text-[#E5B94C]">{statusMsg}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {existingEntry && onDeleteEntry && (
              <button
                onClick={() => onDeleteEntry(existingEntry.id)}
                className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                title="ลบ Journal นี้"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 rounded-lg bg-[#E5B94C] px-3.5 py-1.5 text-xs font-semibold text-[#0B0B0D] transition hover:bg-[#d4a83f] disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              บันทึก Journal
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-[#1E1E24] hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* Trades executed on this day */}
          {dayTrades.length > 0 && (
            <div className="mb-5 rounded-xl border border-[#232329] bg-[#16161B] p-3.5">
              <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                ออเดอร์ที่ปิดในวันนี้
              </div>
              <div className="space-y-1.5">
                {dayTrades.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded-lg bg-[#111114] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                          t.direction === "BUY"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-rose-500/15 text-rose-400"
                        }`}
                      >
                        {t.direction}
                      </span>
                      <span className="font-semibold text-zinc-200">{t.symbol}</span>
                      <span className="font-mono text-zinc-500">{t.lots} lot</span>
                      <span className="rounded bg-[#1D1D23] px-1.5 py-0.5 text-[10px] text-zinc-400">
                        {t.setup_tag}
                      </span>
                    </div>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        t.profit >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {t.profit >= 0 ? "+" : ""}${t.profit.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notion-style Title */}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="ชื่อบันทึกการเทรด..."
            className="w-full bg-transparent text-2xl font-bold tracking-tight text-zinc-100 placeholder-zinc-600 focus:outline-none"
          />

          {/* Metadata Properties Row (Notion Properties style) */}
          <div className="mt-4 grid grid-cols-2 gap-2 border-y border-[#232329] py-3 sm:grid-cols-4">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500">
                Pair
              </label>
              <select
                value={pair}
                onChange={(e) => setPair(e.target.value)}
                className="mt-0.5 w-full rounded bg-[#18181D] px-2 py-1 font-mono text-xs text-zinc-200 focus:outline-none"
              >
                {PAIRS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500">
                Direction
              </label>
              <select
                value={direction}
                onChange={(e) =>
                  setDirection(e.target.value as JournalEntry["direction"])
                }
                className="mt-0.5 w-full rounded bg-[#18181D] px-2 py-1 font-mono text-xs text-zinc-200 focus:outline-none"
              >
                <option value="LONG">LONG</option>
                <option value="SHORT">SHORT</option>
                <option value="NEUTRAL">NEUTRAL</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500">
                Timeframe
              </label>
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                className="mt-0.5 w-full rounded bg-[#18181D] px-2 py-1 font-mono text-xs text-zinc-200 focus:outline-none"
              >
                {TIMEFRAMES.map((tf) => (
                  <option key={tf} value={tf}>
                    {tf}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500">
                Mood / Discipline
              </label>
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value as JournalEntry["mood"])}
                className="mt-0.5 w-full rounded bg-[#18181D] px-2 py-1 text-xs text-zinc-200 focus:outline-none"
              >
                {MOODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Publish toggle & Quick Insert Toolbar */}
          <div className="my-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-lg border border-[#E5B94C]/35 bg-[#E5B94C]/10 px-2.5 py-1 text-xs font-medium text-[#E5B94C] transition hover:bg-[#E5B94C]/20"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ImagePlus className="h-3.5 w-3.5" />
                )}
                ใส่ภาพกราฟ
              </button>
              <button
                type="button"
                onClick={() => addBlock("heading")}
                className="flex items-center gap-1 rounded-lg border border-[#26262C] bg-[#16161B] px-2 py-1 text-xs text-zinc-300 hover:border-zinc-600"
              >
                <Heading2 className="h-3.5 w-3.5" /> หัวข้อ
              </button>
              <button
                type="button"
                onClick={() => addBlock("callout")}
                className="flex items-center gap-1 rounded-lg border border-[#26262C] bg-[#16161B] px-2 py-1 text-xs text-zinc-300 hover:border-zinc-600"
              >
                <AlertCircle className="h-3.5 w-3.5" /> Callout
              </button>
              <button
                type="button"
                onClick={() => addBlock("checklist")}
                className="flex items-center gap-1 rounded-lg border border-[#26262C] bg-[#16161B] px-2 py-1 text-xs text-zinc-300 hover:border-zinc-600"
              >
                <CheckSquare className="h-3.5 w-3.5" /> Checklist
              </button>
            </div>

            <label className="flex cursor-pointer items-center gap-1.5 text-xs text-zinc-400">
              <input
                type="checkbox"
                checked={isPublicIdea}
                onChange={(e) => setIsPublicIdea(e.target.checked)}
                className="accent-[#E5B94C]"
              />
              <Globe className="h-3.5 w-3.5 text-zinc-400" />
              แชร์ไปหน้า Trade Ideas
            </label>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={async (e) => {
              const files = Array.from(e.target.files ?? []);
              for (const f of files) await uploadImageFile(f);
              e.target.value = "";
            }}
          />

          {/* Notion-Style Blocks */}
          <div className="mt-4 space-y-2.5 pb-16">
            {blocks.map((block) => (
              <div
                key={block.id}
                className="group relative flex items-start gap-2 rounded-lg px-1 py-0.5 hover:bg-[#16161B]/60"
              >
                {/* Block Controls */}
                <div className="mt-1 flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => moveBlock(block.id, -1)}
                    className="rounded p-0.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                    title="เลื่อนขึ้น"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveBlock(block.id, 1)}
                    className="rounded p-0.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                    title="เลื่อนลง"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBlock(block.id)}
                    className="rounded p-0.5 text-zinc-500 hover:bg-rose-500/20 hover:text-rose-400"
                    title="ลบบล็อก"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>

                {/* Block Body */}
                <div className="relative flex-1">
                  {block.type === "heading" && (
                    <input
                      type="text"
                      value={block.content}
                      onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                      placeholder="หัวข้อ..."
                      className="w-full bg-transparent text-base font-semibold text-[#E5B94C] placeholder-zinc-600 focus:outline-none"
                    />
                  )}

                  {block.type === "paragraph" && (
                    <div>
                      <textarea
                        rows={Math.max(1, block.content.split("\n").length)}
                        value={block.content}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateBlock(block.id, { content: val });
                          if (val === "/") setSlashBlockId(block.id);
                          else if (slashBlockId === block.id) setSlashBlockId(null);
                        }}
                        placeholder="พิมพ์โน้ต, / เพื่อแทรกบล็อก หรือ Ctrl+V วางภาพกราฟ..."
                        className="w-full resize-none bg-transparent text-sm leading-relaxed text-zinc-200 placeholder-zinc-600 focus:outline-none"
                      />
                      {slashBlockId === block.id && (
                        <div className="mt-1 w-56 rounded-xl border border-[#2C2C35] bg-[#18181E] p-1.5 shadow-xl">
                          <div className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                            แทรกบล็อก (Notion)
                          </div>
                          {[
                            { type: "image" as BlockType, label: "Image / Chart Screenshot", icon: ImagePlus },
                            { type: "heading" as BlockType, label: "Heading", icon: Heading2 },
                            { type: "callout" as BlockType, label: "Callout Note", icon: AlertCircle },
                            { type: "checklist" as BlockType, label: "Checklist", icon: CheckSquare },
                            { type: "divider" as BlockType, label: "Divider", icon: Minus },
                            { type: "paragraph" as BlockType, label: "Text", icon: Type },
                          ].map((item) => (
                            <button
                              key={item.type}
                              type="button"
                              onClick={() => {
                                updateBlock(block.id, { content: "" });
                                addBlock(item.type, block.id);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-zinc-200 hover:bg-[#25252E]"
                            >
                              <item.icon className="h-3.5 w-3.5 text-[#E5B94C]" />
                              {item.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {block.type === "callout" && (
                    <div className="flex items-start gap-2.5 rounded-lg border border-[#E5B94C]/25 bg-[#E5B94C]/[0.06] p-3">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E5B94C]" />
                      <textarea
                        rows={Math.max(1, block.content.split("\n").length)}
                        value={block.content}
                        onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                        placeholder="สรุปบทเรียนหรือแผนการเทรด..."
                        className="w-full resize-none bg-transparent text-xs leading-relaxed text-zinc-200 placeholder-zinc-500 focus:outline-none"
                      />
                    </div>
                  )}

                  {block.type === "checklist" && (
                    <div className="flex items-start gap-2 py-0.5">
                      <button
                        type="button"
                        onClick={() => updateBlock(block.id, { checked: !block.checked })}
                        className="mt-0.5 text-[#E5B94C]"
                      >
                        {block.checked ? (
                          <CheckSquare className="h-4 w-4" />
                        ) : (
                          <Square className="h-4 w-4 text-zinc-500" />
                        )}
                      </button>
                      <input
                        type="text"
                        value={block.content}
                        onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                        placeholder="Confluence / เงื่อนไขเข้าเทรด..."
                        className={`w-full bg-transparent text-sm focus:outline-none ${
                          block.checked ? "text-zinc-400 line-through" : "text-zinc-200"
                        }`}
                      />
                    </div>
                  )}

                  {block.type === "divider" && (
                    <div className="my-2 border-t border-[#26262C]" />
                  )}

                  {block.type === "image" && block.imageUrl && (
                    <div className="my-1 overflow-hidden rounded-xl border border-[#26262C] bg-[#0B0B0D]">
                      <div className="group/img relative">
                        <img
                          src={block.imageUrl}
                          alt={block.caption || "Trade chart"}
                          onClick={() => setLightboxUrl(block.imageUrl!)}
                          className="max-h-96 w-full cursor-zoom-in object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => setLightboxUrl(block.imageUrl!)}
                          className="absolute right-2 top-2 rounded-lg bg-black/70 p-1.5 text-zinc-200 opacity-0 transition group-hover/img:opacity-100"
                          title="ขยายภาพ"
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={block.caption || ""}
                        onChange={(e) => updateBlock(block.id, { caption: e.target.value })}
                        placeholder="คำอธิบายภาพกราฟ..."
                        className="w-full border-t border-[#202026] bg-[#121216] px-3 py-1.5 text-xs text-zinc-400 placeholder-zinc-600 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => addBlock("paragraph")}
              className="mt-2 flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-zinc-500 hover:bg-[#18181D] hover:text-zinc-300"
            >
              <Plus className="h-3.5 w-3.5" /> เพิ่มบล็อกข้อความ
            </button>
          </div>
        </div>

        {/* Lightbox */}
        {lightboxUrl && (
          <div
            onClick={() => setLightboxUrl(null)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-6"
          >
            <img
              src={lightboxUrl}
              alt="Full chart preview"
              className="max-h-full max-w-full rounded-lg border border-zinc-800 object-contain"
            />
          </div>
        )}
      </div>
    </div>
  );
}
