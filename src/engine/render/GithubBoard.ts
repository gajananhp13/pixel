/**
 * The wall dashboard in the dev floor, fed by live GitHub data (portfolio/github.ts):
 * a half-year contribution heatmap, a "$GAJ" stock-style candlestick chart of
 * weekly activity momentum, and a scrolling ticker of repos.
 */
import { dayKey, ensureGithub, getGithub, GH_USER, streaks, timeAgo } from "@/portfolio/github";

const MONO = "ui-monospace, Consolas, monospace";
const UP = "#3fb950";
const DOWN = "#f85149";
const LEVEL = ["#161b22", "#0e4429", "#006d32", "#26a641", "#39d353"];

interface Day {
  date: string;
  count: number;
  level: number;
}

function calendarOf(g: ReturnType<typeof getGithub>): Day[] {
  if (g.calendar.length) return g.calendar;
  // calendar service unreachable: derive from recent push events
  const out: Day[] = [];
  const t0 = new Date();
  t0.setHours(12, 0, 0, 0);
  for (let k = 370; k >= 0; k--) {
    const key = dayKey(t0.getTime() - k * 86400000);
    const n = g.days[key] ?? 0;
    out.push({ date: key, count: n, level: n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 7 ? 3 : 4 });
  }
  return out;
}

/** Weekly OHLC candles of the rolling 7-day contribution total ("momentum"). */
function candles(cal: Day[]) {
  const roll: number[] = [];
  let sum = 0;
  cal.forEach((d, i) => {
    sum += d.count;
    if (i >= 7) sum -= cal[i - 7].count;
    roll.push(sum);
  });
  const out: { open: number; close: number; high: number; low: number; vol: number }[] = [];
  for (let i = 0; i < cal.length; i += 7) {
    const slice = roll.slice(i, i + 7);
    if (!slice.length) continue;
    out.push({
      open: i > 0 ? roll[i - 1] : 0,
      close: slice[slice.length - 1],
      high: Math.max(...slice),
      low: Math.min(...slice),
      vol: cal.slice(i, i + 7).reduce((n, d) => n + d.count, 0),
    });
  }
  return out;
}

/** Returns false when there is no live data yet, so the caller can draw the fallback board. */
export function drawGithubBoard(ctx: CanvasRenderingContext2D, b: { x: number; y: number; w: number; h: number }, now: number): boolean {
  void ensureGithub();
  const g = getGithub();
  if (!g.commits.length && !g.repos.length && !g.calendar.length) return false;
  const { x, y, w, h } = b;
  ctx.fillStyle = "#2a2350";
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = "#0d1117";
  ctx.fillRect(x, y, w, h);

  const cal = calendarOf(g);
  const cs = candles(cal);
  const st = streaks(g.calendar.length ? g.calendar : cal);
  const total = g.calendar.length ? g.calendarTotal : cal.reduce((n, d) => n + d.count, 0);

  // ---- header: title + "stock quote"
  ctx.font = `bold 8px ${MONO}`;
  ctx.fillStyle = "#58a6ff";
  ctx.fillText(`GITHUB · ${GH_USER}`, x + 6, y + 10);
  const last = cs[cs.length - 1];
  const prev = cs[cs.length - 2];
  const chg = last && prev && prev.close > 0 ? ((last.close - prev.close) / prev.close) * 100 : 0;
  const up = chg >= 0;
  ctx.textAlign = "right";
  ctx.font = `bold 7px ${MONO}`;
  ctx.fillStyle = up ? UP : DOWN;
  ctx.fillText(`$GAJ ${last?.close ?? 0} ${up ? "▲" : "▼"}${Math.abs(chg).toFixed(1)}%`, x + w - 13, y + 9.5);
  ctx.textAlign = "left";
  ctx.fillStyle = g.status === "error" ? "#f59e0b" : Math.floor(now * 1.5) % 2 === 0 ? UP : "#1a7f37";
  ctx.beginPath();
  ctx.arc(x + w - 7, y + 7, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(88,166,255,0.25)";
  ctx.fillRect(x + 4, y + 13, w - 8, 1);

  // ---- left: half-year heatmap (26 weeks, Sunday on top)
  const cell = 3;
  const gap = 1;
  const weeks = 26;
  const hx = x + 5;
  const hy = y + 17;
  const firstDow = new Date(cal[0].date + "T12:00:00").getDay();
  const totalCols = Math.ceil((cal.length + firstDow) / 7);
  cal.forEach((d, i) => {
    const slot = i + firstDow;
    const col = Math.floor(slot / 7) - (totalCols - weeks);
    if (col < 0) return;
    ctx.fillStyle = LEVEL[d.level] ?? LEVEL[0];
    ctx.fillRect(hx + col * (cell + gap), hy + (slot % 7) * (cell + gap), cell, cell);
  });

  // ---- right: quote panel
  const px = x + 5 + weeks * (cell + gap) + 6;
  const rows: [string, string, string][] = [
    ["STREAK", `${st.current}d`, UP],
    ["BEST", `${st.longest}d`, "#d2a8ff"],
    ["1Y TOTAL", String(total), "#58a6ff"],
    ["REPOS", String(g.repos.length), "#e3b341"],
  ];
  rows.forEach(([k, v, c], i) => {
    const ry = hy + 5 + i * 7;
    ctx.font = `4.5px ${MONO}`;
    ctx.fillStyle = "#8b949e";
    ctx.fillText(k, px, ry);
    ctx.textAlign = "right";
    ctx.font = `bold 6px ${MONO}`;
    ctx.fillStyle = c;
    ctx.fillText(v, x + w - 6, ry);
    ctx.textAlign = "left";
  });

  // ---- candlestick chart of weekly momentum (last 52 weeks)
  const cx0 = x + 5;
  const cx1 = x + w - 5;
  const cy0 = y + 46;
  const cy1 = y + h - 12;
  const visible = cs.slice(-Math.floor((cx1 - cx0) / 4));
  const maxP = Math.max(4, ...visible.map((c) => c.high));
  const maxV = Math.max(1, ...visible.map((c) => c.vol));
  const volH = 5;
  const py = (v: number) => cy1 - volH - 1 - (v / maxP) * (cy1 - cy0 - volH - 2);
  // grid
  ctx.fillStyle = "rgba(139,148,158,0.12)";
  for (let i = 0; i < 4; i++) ctx.fillRect(cx0, cy0 + (i * (cy1 - cy0 - volH)) / 3, cx1 - cx0, 1);
  const step = (cx1 - cx0) / visible.length;
  visible.forEach((c, i) => {
    const mx = cx0 + i * step + step / 2;
    const col = c.close >= c.open ? UP : DOWN;
    const latest = i === visible.length - 1;
    ctx.globalAlpha = latest ? 0.75 + 0.25 * Math.sin(now * 5) : 1;
    // volume
    ctx.fillStyle = col;
    const vh = Math.max(c.vol > 0 ? 1 : 0, (c.vol / maxV) * volH);
    ctx.globalAlpha *= 0.45;
    ctx.fillRect(Math.round(mx - 1), cy1 - vh, 2, vh);
    ctx.globalAlpha = latest ? 0.75 + 0.25 * Math.sin(now * 5) : 1;
    // wick + body
    ctx.fillRect(Math.round(mx), Math.round(py(c.high)), 1, Math.max(1, Math.round(py(c.low) - py(c.high))));
    const top = py(Math.max(c.open, c.close));
    ctx.fillRect(Math.round(mx - 1), Math.round(top), 3, Math.max(1, Math.round(py(Math.min(c.open, c.close)) - top)));
    ctx.globalAlpha = 1;
  });
  // moving average (4 weeks) in amber
  ctx.strokeStyle = "#e3b341";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  visible.forEach((_, i) => {
    const win = visible.slice(Math.max(0, i - 3), i + 1);
    const ma = win.reduce((n, c) => n + c.close, 0) / win.length;
    const mx = cx0 + i * step + step / 2;
    if (i === 0) ctx.moveTo(mx, py(ma));
    else ctx.lineTo(mx, py(ma));
  });
  ctx.stroke();
  // last-price tag with a dashed line
  if (last) {
    const ly = py(last.close);
    ctx.strokeStyle = up ? UP : DOWN;
    ctx.globalAlpha = 0.5;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(cx0, ly);
    ctx.lineTo(cx1 - 14, ly);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.fillStyle = up ? UP : DOWN;
    ctx.fillRect(cx1 - 14, ly - 3, 14, 6);
    ctx.fillStyle = "#0d1117";
    ctx.font = `bold 5px ${MONO}`;
    ctx.fillText(String(last.close), cx1 - 12, ly + 2);
  }
  ctx.font = `4px ${MONO}`;
  ctx.fillStyle = "#6e7681";
  ctx.fillText("WEEKLY MOMENTUM · MA4", cx0 + 1, cy0 + 4);

  // ---- bottom ticker: repos as tickers, green when pushed in the last 30 days
  const items = g.repos.length
    ? g.repos.map((r) => {
        const fresh = Date.now() - r.pushedAt < 30 * 86400000;
        return `${r.name.toUpperCase().slice(0, 14)} ${fresh ? "▲" : "▼"} ${r.language ?? "n/a"} ★${r.stars} ${timeAgo(r.pushedAt)}`;
      })
    : [`${GH_USER} · ${total} CONTRIBUTIONS`];
  const msg = items.join("   ·   ");
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 3, y + h - 11, w - 6, 9);
  ctx.clip();
  ctx.fillStyle = "#161b22";
  ctx.fillRect(x + 3, y + h - 11, w - 6, 9);
  ctx.font = `bold 6px ${MONO}`;
  const tw = ctx.measureText(msg).width + 40;
  const off = (now * 22) % tw;
  const drawTicker = (ox: number) => {
    let cursor = ox;
    items.forEach((it, i) => {
      const fresh = it.includes("▲");
      ctx.fillStyle = it.includes("CONTRIBUTIONS") ? "#58a6ff" : fresh ? UP : DOWN;
      ctx.fillText(it, cursor, y + h - 4);
      cursor += ctx.measureText(it).width;
      ctx.fillStyle = "#6e7681";
      const sep = i < items.length - 1 ? "   ·   " : "";
      ctx.fillText(sep, cursor, y + h - 4);
      cursor += ctx.measureText(sep).width;
    });
  };
  drawTicker(x + 6 - off);
  drawTicker(x + 6 - off + tw);
  ctx.restore();
  return true;
}
