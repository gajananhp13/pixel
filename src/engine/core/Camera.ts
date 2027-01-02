import { WORLD_H, WORLD_W } from "../world/officeLayout";

/** 2D camera: center + zoom, with smooth focus and follow. */
export class Camera {
  x = WORLD_W / 2;
  y = WORLD_H / 2;
  zoom = 1;
  viewW = 800;
  viewH = 600;
  minZoom = 0.4;
  maxZoom = 4;
  private target: { x: number; y: number; zoom: number } | null = null;
  followId: string | null = null;

  resize(w: number, h: number) {
    this.viewW = Math.max(1, w);
    this.viewH = Math.max(1, h);
    // never zoom out past the painted neighbourhood (no blank edges)
    this.minZoom = Math.min(Math.max(this.viewW / (WORLD_W + 2 * 34 * 32), this.viewH / (WORLD_H + 2 * 18 * 32)), 1);
  }

  /** Overview frames the office plus the mountains and the sun or moon above it. */
  static readonly SKY = 17 * 32;

  fitZoom() {
    return Math.min(this.viewW / WORLD_W, this.viewH / (WORLD_H + Camera.SKY));
  }

  fit(animate = true) {
    const z = Math.max(this.fitZoom() * 0.98, this.minZoom);
    this.followId = null;
    const cy = (WORLD_H - Camera.SKY) / 2;
    if (animate) this.target = { x: WORLD_W / 2, y: cy, zoom: z };
    else {
      this.x = WORLD_W / 2;
      this.y = cy;
      this.zoom = z;
      this.target = null;
    }
  }

  focus(x: number, y: number, zoom?: number) {
    this.target = { x, y, zoom: this.clampZoom(zoom ?? Math.max(this.zoom, 1.6)) };
  }

  clampZoom(z: number) {
    return Math.max(this.minZoom, Math.min(this.maxZoom, z));
  }

  /** Zoom keeping the world point under (sx, sy) fixed. */
  zoomAt(sx: number, sy: number, factor: number) {
    const before = this.screenToWorld(sx, sy);
    this.zoom = this.clampZoom(this.zoom * factor);
    const after = this.screenToWorld(sx, sy);
    this.x += before.x - after.x;
    this.y += before.y - after.y;
    this.target = null;
    this.clamp();
  }

  zoomBy(factor: number) {
    const z = this.clampZoom((this.target?.zoom ?? this.zoom) * factor);
    this.target = { x: this.target?.x ?? this.x, y: this.target?.y ?? this.y, zoom: z };
  }

  pan(dxScreen: number, dyScreen: number) {
    this.x -= dxScreen / this.zoom;
    this.y -= dyScreen / this.zoom;
    this.target = null;
    this.followId = null;
    this.clamp();
  }

  worldToScreen(wx: number, wy: number) {
    return { x: (wx - this.x) * this.zoom + this.viewW / 2, y: (wy - this.y) * this.zoom + this.viewH / 2 };
  }

  screenToWorld(sx: number, sy: number) {
    return { x: (sx - this.viewW / 2) / this.zoom + this.x, y: (sy - this.viewH / 2) / this.zoom + this.y };
  }

  update(dt: number, followPoint: { x: number; y: number } | null, reduceMotion: boolean) {
    if (followPoint) {
      this.target = { x: followPoint.x, y: followPoint.y, zoom: this.target?.zoom ?? this.zoom };
    }
    if (this.target) {
      const k = reduceMotion ? 1 : 1 - Math.exp(-dt * 6);
      this.x += (this.target.x - this.x) * k;
      this.y += (this.target.y - this.y) * k;
      this.zoom += (this.target.zoom - this.zoom) * k;
      if (!followPoint && Math.abs(this.target.x - this.x) < 0.3 && Math.abs(this.target.y - this.y) < 0.3 && Math.abs(this.target.zoom - this.zoom) < 0.002) {
        this.x = this.target.x;
        this.y = this.target.y;
        this.zoom = this.target.zoom;
        this.target = null;
      }
    }
    this.clamp();
  }

  private clamp() {
    const halfW = this.viewW / 2 / this.zoom;
    const halfH = this.viewH / 2 / this.zoom;
    // the Pune neighbourhood around the office can be explored too
    const margin = 34 * 32;
    const marginY = 18 * 32;
    if (halfW * 2 >= WORLD_W + margin * 2) this.x = WORLD_W / 2;
    else this.x = Math.max(halfW - margin, Math.min(WORLD_W - halfW + margin, this.x));
    // extra room above the office for the sky, sun and mountains
    const top = 18 * 32;
    if (halfH * 2 >= WORLD_H + marginY + top) this.y = WORLD_H / 2 - (top - marginY) / 2;
    else this.y = Math.max(halfH - top, Math.min(WORLD_H - halfH + marginY, this.y));
  }
}
