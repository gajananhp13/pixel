import type { TileMap } from "./TileMap";

interface Node {
  tx: number;
  ty: number;
  g: number;
  f: number;
  parent: Node | null;
}

/** A* on the tile grid with 8-way movement (no corner cutting). */
export function findPath(
  map: TileMap,
  from: { tx: number; ty: number },
  to: { tx: number; ty: number },
  allowGoal = true,
): { tx: number; ty: number }[] | null {
  const start = map.isWalkable(from.tx, from.ty) ? from : map.nearestWalkable(from.tx, from.ty);
  const goal = map.isWalkable(to.tx, to.ty) || allowGoal ? to : map.nearestWalkable(to.tx, to.ty);
  const key = (x: number, y: number) => y * map.cols + x;
  const open: Node[] = [];
  const best = new Map<number, number>();
  const closed = new Set<number>();
  const h = (x: number, y: number) => {
    const dx = Math.abs(x - goal.tx);
    const dy = Math.abs(y - goal.ty);
    return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy);
  };
  open.push({ tx: start.tx, ty: start.ty, g: 0, f: h(start.tx, start.ty), parent: null });
  best.set(key(start.tx, start.ty), 0);
  const dirs = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
  ];
  let guard = 0;
  while (open.length && guard++ < 6000) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const cur = open.splice(bi, 1)[0];
    const ck = key(cur.tx, cur.ty);
    if (closed.has(ck)) continue;
    closed.add(ck);
    if (cur.tx === goal.tx && cur.ty === goal.ty) {
      const path: { tx: number; ty: number }[] = [];
      for (let n: Node | null = cur; n; n = n.parent) path.push({ tx: n.tx, ty: n.ty });
      return path.reverse();
    }
    for (const [dx, dy, cost] of dirs) {
      const nx = cur.tx + dx;
      const ny = cur.ty + dy;
      const isGoal = nx === goal.tx && ny === goal.ty;
      if (!map.isWalkable(nx, ny) && !(isGoal && allowGoal)) continue;
      if (dx !== 0 && dy !== 0 && (!map.isWalkable(cur.tx + dx, cur.ty) || !map.isWalkable(cur.tx, cur.ty + dy))) continue;
      const nk = key(nx, ny);
      if (closed.has(nk)) continue;
      const g = cur.g + cost;
      if (g >= (best.get(nk) ?? Infinity)) continue;
      best.set(nk, g);
      open.push({ tx: nx, ty: ny, g, f: g + h(nx, ny), parent: cur });
    }
  }
  return null;
}
