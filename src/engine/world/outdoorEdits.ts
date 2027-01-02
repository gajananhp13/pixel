/**
 * Editable outdoor objects (trees, bushes, flowers, plants). Outdoor.ts
 * generates the defaults deterministically; the player's moved / deleted /
 * duplicated objects replace that list and persist in localStorage.
 */
export interface OutObj {
  id: string;
  type: "tree" | "sprite" | "bush" | "flowers";
  /** Position in tiles, relative to the office top-left (the foot of the object). */
  x: number;
  y: number;
  kind?: number;
  key?: string;
  scale?: number;
  flip?: boolean;
  fb?: "bush" | "flowers";
  seed: number;
}

const KEY = "lala-outdoor-v1";
let defaults: OutObj[] = [];
let edited: OutObj[] | null = null;
let loaded = false;
let undoStack: (OutObj[] | null)[] = [];
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) edited = JSON.parse(raw) as OutObj[];
  } catch {
    edited = null;
  }
}

function commit(next: OutObj[] | null, record = true) {
  if (record) undoStack.push(edited ? edited.map((o) => ({ ...o })) : null);
  if (undoStack.length > 80) undoStack.shift();
  edited = next;
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage full or blocked */
  }
  for (const fn of listeners) fn();
}

const current = () => (edited ?? defaults).map((o) => ({ ...o }));

export function setOutDefaults(list: OutObj[]) {
  defaults = list;
}
export function getOutObjects(): OutObj[] {
  load();
  return edited ?? defaults;
}
export function subscribeOutdoor(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export const canUndoOutdoor = () => undoStack.length > 0;

export function moveOutObj(id: string, x: number, y: number, record: boolean) {
  const list = current();
  const o = list.find((i) => i.id === id);
  if (!o) return;
  o.x = x;
  o.y = y;
  commit(list, record);
}
export function removeOutObj(id: string) {
  commit(current().filter((o) => o.id !== id));
}
export function flipOutObj(id: string) {
  const list = current();
  const o = list.find((i) => i.id === id);
  if (!o) return;
  o.flip = !o.flip;
  commit(list);
}
export function duplicateOutObj(id: string): string | null {
  const list = current();
  const o = list.find((i) => i.id === id);
  if (!o) return null;
  const copy = { ...o, id: `u${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`, x: o.x + 1, y: o.y + 0.5 };
  list.push(copy);
  commit(list);
  return copy.id;
}
export function undoOutdoor(): boolean {
  if (!undoStack.length) return false;
  commit(undoStack.pop()!, false);
  return true;
}
export function resetOutdoor() {
  undoStack = [];
  commit(null, false);
}
