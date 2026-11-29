"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import type { PortfolioMetrics } from "@/lib/types";

interface AiScoreCardProps {
  aiScore: PortfolioMetrics["aiScore"];
}

export function AiScoreCard({ aiScore }: AiScoreCardProps) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(1, Math.max(0, aiScore.overall / 10));
  const strokeDashoffset = circumference * (1 - progress);

  const metrics = [
    { label: "ความแม่นยำ (Accuracy)", value: aiScore.accuracy, color: "bg-emerald-500" },
    { label: "การทำกำไร (Profitability)", value: aiScore.profitability, color: "bg-[#E5B94C]" },
    { label: "การคุมความเสี่ยง (Risk)", value: aiScore.risk, color: "bg-amber-500" },
    { label: "ความสม่ำเสมอ (Consistency)", value: aiScore.consistency, color: "bg-emerald-400" },
    { label: "การฟื้นตัว (Recovery)", value: aiScore.recovery, color: "bg-sky-400" },
  ];

  const scoreColor =
    aiScore.overall >= 7.5
      ? "text-emerald-400"
      : aiScore.overall >= 5.5
      ? "text-[#E5B94C]"
      : "text-rose-400";

  return (
    <div className="flex flex-col justify-between rounded-xl border border-[#26262C] bg-[#131316] p-5">
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E5B94C]/15 text-[#E5B94C]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">
                AI Portfolio Analysis
              </h3>
              <p className="text-[11px] text-zinc-500">
                ประเมินคุณภาพพอร์ตแบบเรียลไทม์
              </p>
            </div>
          </div>

          <div className="relative flex h-20 w-20 items-center justify-center">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 88 88">
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke="#232329"
                strokeWidth="6.5"
              />
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke={aiScore.overall >= 7.5 ? "#10B981" : "#E5B94C"}
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`font-mono text-lg font-bold tabular-nums ${scoreColor}`}>
                {aiScore.overall}
              </span>
              <span className="text-[10px] text-zinc-500">/10</span>
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {metrics.map((m) => (
            <div key={m.label}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="text-zinc-400">{m.label}</span>
                <span className="font-mono font-semibold tabular-nums text-zinc-200">
                  {m.value.toFixed(1)}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1E1E24]">
                <div
                  className={`h-full rounded-full ${m.color} transition-all duration-500`}
                  style={{ width: `${(m.value / 10) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-[#26262C] bg-[#0F0F12] p-3 text-xs leading-relaxed text-zinc-300">
        {aiScore.summary}
      </div>
    </div>
  );
}
