/** Mock analytics: swap MOCK for a real endpoint later. */
export const MOCK = {
  today: 128,
  total: 4862,
  week: [64, 82, 71, 105, 93, 117, 128],
};

const START = Date.now();

/** A gently moving snapshot: live visitors wander, hits tick up over time. */
export function visitorSnapshot(nowMs = Date.now()) {
  const t = (nowMs - START) / 1000;
  const live = Math.max(2, Math.min(14, Math.round(7 + 3 * Math.sin(t / 11) + 2 * Math.sin(t / 4.3))));
  const hits = MOCK.today + Math.floor(t / 14);
  return { live, hits, total: MOCK.total + (hits - MOCK.today), week: [...MOCK.week.slice(0, 6), hits] };
}
