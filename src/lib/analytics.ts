import type { PortfolioMetrics, Trade, TradingAccount } from "./types";

export function computePortfolioMetrics(
  account: TradingAccount | null,
  trades: Trade[]
): PortfolioMetrics {
  const initialBalance = account?.initial_balance ?? 10000;
  const sorted = [...trades].sort(
    (a, b) => new Date(a.close_time).getTime() - new Date(b.close_time).getTime()
  );

  let runningBalance = initialBalance;
  let peakBalance = initialBalance;
  let maxDrawdownPct = 0;

  let grossProfit = 0;
  let grossLoss = 0;
  let wins = 0;
  let losses = 0;

  const equityCurve: PortfolioMetrics["equityCurve"] = [
    {
      label: "Start",
      date: sorted[0]?.trade_date ?? "Start",
      balance: initialBalance,
      profit: 0,
    },
  ];

  const dailyReturns = new Map<string, number>();

  for (const t of sorted) {
    runningBalance += t.profit;
    if (runningBalance > peakBalance) {
      peakBalance = runningBalance;
    }
    const dd = peakBalance > 0 ? ((peakBalance - runningBalance) / peakBalance) * 100 : 0;
    if (dd > maxDrawdownPct) {
      maxDrawdownPct = dd;
    }

    if (t.profit >= 0) {
      grossProfit += t.profit;
      wins++;
    } else {
      grossLoss += Math.abs(t.profit);
      losses++;
    }

    dailyReturns.set(t.trade_date, (dailyReturns.get(t.trade_date) ?? 0) + t.profit);

    equityCurve.push({
      label: `${t.symbol} ${t.trade_date.slice(5)}`,
      date: t.trade_date,
      balance: Number(runningBalance.toFixed(2)),
      profit: t.profit,
    });
  }

  const totalTrades = sorted.length;
  const netProfit = Number((runningBalance - initialBalance).toFixed(2));
  const profitPct = initialBalance > 0 ? Number(((netProfit / initialBalance) * 100).toFixed(2)) : 0;
  const winRate = totalTrades > 0 ? Number(((wins / totalTrades) * 100).toFixed(1)) : 0;
  const profitFactor =
    grossLoss > 0 ? Number((grossProfit / grossLoss).toFixed(2)) : grossProfit > 0 ? 9.9 : 0;
  const avgWin = wins > 0 ? Number((grossProfit / wins).toFixed(2)) : 0;
  const avgLoss = losses > 0 ? Number((grossLoss / losses).toFixed(2)) : 0;
  const expectancy = totalTrades > 0 ? Number((netProfit / totalTrades).toFixed(2)) : 0;

  // 5-Axis AI Portfolio Score (0 - 10)
  const clamp10 = (v: number) => Number(Math.max(1.0, Math.min(10.0, v)).toFixed(1));
  const accuracy = totalTrades === 0 ? 5.0 : clamp10((winRate / 100) * 10.5);
  const profitability =
    totalTrades === 0
      ? 5.0
      : clamp10(Math.min(10, profitFactor * 2.6 + (profitPct > 0 ? 1.2 : 0)));
  const risk =
    totalTrades === 0 ? 5.0 : clamp10(10 - maxDrawdownPct * 0.45);
  const positiveDays = Array.from(dailyReturns.values()).filter((v) => v > 0).length;
  const totalDays = dailyReturns.size || 1;
  const consistency =
    totalTrades === 0 ? 5.0 : clamp10((positiveDays / totalDays) * 9.5 + 0.5);
  const recovery =
    totalTrades === 0
      ? 5.0
      : clamp10(maxDrawdownPct > 0 ? Math.min(10, (profitPct / maxDrawdownPct) * 1.4 + 3) : 8.5);

  const overall = Number(
    ((accuracy + profitability + risk + consistency + recovery) / 5).toFixed(1)
  );

  let summary = "ยังไม่มีข้อมูลการเทรดเพียงพอสำหรับวิเคราะห์";
  if (totalTrades > 0) {
    if (overall >= 7.5) {
      summary = `พอร์ตมีความสมดุลสูง Profit Factor ${profitFactor}x และคุม Max Drawdown ได้ที่ ${maxDrawdownPct.toFixed(1)}% จุดเด่นคือความสม่ำเสมอในช่วง London & NY`;
    } else if (overall >= 5.5) {
      summary = `ผลงานอยู่ในเกณฑ์ดี Win Rate ${winRate}% แต่ควรคุม Risk per Trade ให้สม่ำเสมอขึ้นเพื่อลด Drawdown (${maxDrawdownPct.toFixed(1)}%)`;
    } else {
      summary = `ควรทบทวนจุดเข้าและวินัยการตั้ง SL ใน Journal เพื่อเพิ่ม Profit Factor (${profitFactor}x) และลดการเทรดสวนเทรนด์`;
    }
  }

  return {
    netProfit,
    profitPct,
    winRate,
    profitFactor,
    maxDrawdownPct: Number(maxDrawdownPct.toFixed(2)),
    expectancy,
    totalTrades,
    wins,
    losses,
    avgWin,
    avgLoss,
    aiScore: {
      overall,
      accuracy,
      profitability,
      risk,
      consistency,
      recovery,
      summary,
    },
    equityCurve,
  };
}
