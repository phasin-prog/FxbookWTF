"use client";

import React, { useState } from "react";
import type { PortfolioMetrics } from "@/lib/types";

interface EquityChartProps {
  data: PortfolioMetrics["equityCurve"];
  hideBalance?: boolean;
}

export function EquityChart({ data, hideBalance = false }: EquityChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-zinc-500">
        ยังไม่มีข้อมูล Equity Curve
      </div>
    );
  }

  const width = 680;
  const height = 220;
  const padX = 16;
  const padY = 20;

  const balances = data.map((d) => d.balance);
  const minVal = Math.min(...balances);
  const maxVal = Math.max(...balances);
  const range = maxVal - minVal || 100;

  const points = data.map((d, idx) => {
    const x =
      data.length === 1
        ? width / 2
        : padX + (idx / (data.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((d.balance - minVal) / range) * (height - padY * 2);
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${
    height - padY
  } L ${points[0].x.toFixed(1)} ${height - padY} Z`;

  const activePoint = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];

  return (
    <div className="relative w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Equity Growth Curve
          </span>
          <div className="mt-0.5 flex items-baseline gap-2.5">
            <span className="font-mono text-2xl font-semibold tabular-nums text-zinc-100">
              {hideBalance
                ? "$••••••"
                : `$${activePoint.balance.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`}
            </span>
            {activePoint.profit !== 0 && (
              <span
                className={`font-mono text-xs font-medium tabular-nums ${
                  activePoint.profit >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {activePoint.profit >= 0 ? "+" : ""}
                ${activePoint.profit.toFixed(2)} ({activePoint.label})
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs text-zinc-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#E5B94C]" />
            Balance
          </span>
          <span className="font-mono text-zinc-500">{activePoint.date}</span>
        </div>
      </div>

      <div className="relative h-56 w-full select-none">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full overflow-visible"
          preserveAspectRatio="none"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="goldAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E5B94C" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#E5B94C" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal reference grid lines */}
          {[0.2, 0.5, 0.8].map((ratio) => {
            const y = padY + ratio * (height - padY * 2);
            return (
              <line
                key={ratio}
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#26262C"
                strokeDasharray="3 4"
                strokeWidth="1"
              />
            );
          })}

          <path d={areaPath} fill="url(#goldAreaGrad)" />
          <path
            d={linePath}
            fill="none"
            stroke="#E5B94C"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Hover vertical guide + dot */}
          {activePoint && (
            <g>
              <line
                x1={activePoint.x}
                y1={padY}
                x2={activePoint.x}
                y2={height - padY}
                stroke="#E5B94C"
                strokeOpacity="0.3"
                strokeDasharray="2 3"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="4.5"
                fill="#0B0B0D"
                stroke="#E5B94C"
                strokeWidth="2.5"
              />
            </g>
          )}

          {/* Invisible hover columns */}
          {points.map((p, idx) => {
            const sliceW = width / points.length;
            return (
              <rect
                key={idx}
                x={p.x - sliceW / 2}
                y={0}
                width={sliceW}
                height={height}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(idx)}
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
}
