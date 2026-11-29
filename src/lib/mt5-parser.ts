export interface ParsedMt5Trade {
  ticket: string;
  symbol: string;
  direction: "BUY" | "SELL";
  lots: number;
  open_time: string;
  close_time: string;
  trade_date: string;
  open_price: number;
  close_price: number;
  commission: number;
  swap: number;
  profit: number;
  pips: number;
  session: string;
  setup_tag: string;
}

function inferSession(isoTime: string): string {
  const hour = new Date(isoTime).getUTCHours();
  if (hour >= 7 && hour < 13) return "London";
  if (hour >= 13 && hour < 21) return "New York";
  return "Asia";
}

function normalizeMt5Date(raw: string): string {
  // MT5 format: "2026.11.25 08:30:12" or "2026-11-25 08:30:12"
  const cleaned = raw.trim().replace(/\./g, "-");
  const d = new Date(cleaned.includes("T") ? cleaned : cleaned.replace(" ", "T") + "Z");
  if (Number.isNaN(d.getTime())) {
    return new Date().toISOString();
  }
  return d.toISOString();
}

export function parseMt5Report(content: string): ParsedMt5Trade[] {
  const trimmed = content.trim();
  if (trimmed.startsWith("<") || trimmed.toLowerCase().includes("<table")) {
    return parseMt5Html(trimmed);
  }
  return parseMt5Csv(trimmed);
}

function parseMt5Csv(csv: string): ParsedMt5Trade[] {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const delimiter = lines[0].includes(";") ? ";" : lines[0].includes("\t") ? "\t" : ",";
  const headers = lines[0]
    .split(delimiter)
    .map((h) => h.trim().toLowerCase().replace(/['"]/g, ""));

  const findIdx = (...names: string[]) =>
    headers.findIndex((h) => names.some((n) => h.includes(n)));

  const idxTicket = findIdx("ticket", "position", "order", "deal");
  const idxSymbol = findIdx("symbol", "pair", "item");
  const idxType = findIdx("type", "direction", "side");
  const idxLots = findIdx("volume", "lots", "size");
  const idxOpenTime = findIdx("open time", "time");
  const idxCloseTime = findIdx("close time");
  const idxOpenPrice = findIdx("open price", "price");
  const idxClosePrice = findIdx("close price");
  const idxCommission = findIdx("commission");
  const idxSwap = findIdx("swap");
  const idxProfit = findIdx("profit", "pnl");

  const results: ParsedMt5Trade[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(delimiter).map((c) => c.trim().replace(/['"]/g, ""));
    if (cols.length < 4) continue;

    const rawType = (idxType >= 0 ? cols[idxType] : "buy").toLowerCase();
    if (rawType.includes("balance") || rawType.includes("credit")) continue;
    const direction: "BUY" | "SELL" = rawType.includes("sell") ? "SELL" : "BUY";

    const symbol = (idxSymbol >= 0 ? cols[idxSymbol] : "XAUUSD").toUpperCase();
    const openTime = normalizeMt5Date(idxOpenTime >= 0 ? cols[idxOpenTime] : new Date().toISOString());
    const closeTime = normalizeMt5Date(
      idxCloseTime >= 0 && cols[idxCloseTime] ? cols[idxCloseTime] : openTime
    );

    const openPrice = Number.parseFloat(idxOpenPrice >= 0 ? cols[idxOpenPrice] : "0") || 0;
    const closePrice = Number.parseFloat(idxClosePrice >= 0 ? cols[idxClosePrice] : "0") || openPrice;
    const profit = Number.parseFloat((idxProfit >= 0 ? cols[idxProfit] : "0").replace(/\s+/g, "")) || 0;
    const commission = Number.parseFloat(idxCommission >= 0 ? cols[idxCommission] : "0") || 0;
    const swap = Number.parseFloat(idxSwap >= 0 ? cols[idxSwap] : "0") || 0;
    const lots = Number.parseFloat(idxLots >= 0 ? cols[idxLots] : "0.1") || 0.1;

    results.push({
      ticket: idxTicket >= 0 && cols[idxTicket] ? cols[idxTicket] : `${Date.now()}-${i}`,
      symbol,
      direction,
      lots,
      open_time: openTime,
      close_time: closeTime,
      trade_date: closeTime.slice(0, 10),
      open_price: openPrice,
      close_price: closePrice,
      commission,
      swap,
      profit: Number((profit + commission + swap).toFixed(2)),
      pips: 0,
      session: inferSession(openTime),
      setup_tag: "MT5 CSV Import",
    });
  }

  return results;
}

function parseMt5Html(html: string): ParsedMt5Trade[] {
  // Extract rows from MT5 HTML Trade History Report
  const rowMatches = html.match(/<tr[\s\S]*?<\/tr>/gi) ?? [];
  const results: ParsedMt5Trade[] = [];

  for (const rowHtml of rowMatches) {
    const cells = Array.from(rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)).map((m) =>
      m[1].replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim()
    );
    if (cells.length < 10) continue;

    // MT5 Positions table typically: Time | Position | Symbol | Type | Volume | Price | S/L | T/P | Time | Price | Commission | Swap | Profit
    const typeCell = cells.find((c) => /^(buy|sell)$/i.test(c));
    if (!typeCell) continue;

    const direction: "BUY" | "SELL" = typeCell.toLowerCase() === "sell" ? "SELL" : "BUY";
    const typeIdx = cells.indexOf(typeCell);

    const openTime = normalizeMt5Date(cells[0] || new Date().toISOString());
    const ticket = cells[1] || `${Date.now()}-${results.length}`;
    const symbol = (cells[typeIdx - 1] || "XAUUSD").toUpperCase();
    const lots = Number.parseFloat(cells[typeIdx + 1] || "0.1") || 0.1;
    const openPrice = Number.parseFloat(cells[typeIdx + 2] || "0") || 0;
    const closeTime = normalizeMt5Date(cells[typeIdx + 5] || openTime);
    const closePrice = Number.parseFloat(cells[typeIdx + 6] || "0") || openPrice;
    const commission = Number.parseFloat((cells[cells.length - 3] || "0").replace(/\s+/g, "")) || 0;
    const swap = Number.parseFloat((cells[cells.length - 2] || "0").replace(/\s+/g, "")) || 0;
    const profit = Number.parseFloat((cells[cells.length - 1] || "0").replace(/\s+/g, "")) || 0;

    results.push({
      ticket,
      symbol,
      direction,
      lots,
      open_time: openTime,
      close_time: closeTime,
      trade_date: closeTime.slice(0, 10),
      open_price: openPrice,
      close_price: closePrice,
      commission,
      swap,
      profit: Number((profit + commission + swap).toFixed(2)),
      pips: 0,
      session: inferSession(openTime),
      setup_tag: "MT5 HTML Import",
    });
  }

  return results;
}
