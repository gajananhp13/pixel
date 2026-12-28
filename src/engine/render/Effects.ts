/** Short-lived visual effects: confetti, alert signs, highlights, sparkles. */
import type { Tone, WorldTarget } from "@/animation/types";

export const TONE_COLORS: Record<Tone, string> = {
  info: "#60a5fa",
  success: "#34d399",
  warning: "#fbbf24",
  error: "#f87171",
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  spin: number;
  kind: "confetti" | "spark" | "smoke";
}

export interface AlertFx {
  id: number;
  at: WorldTarget;
  text: string;
  tone: Tone;
  start: number;
  until: number;
}

export interface HighlightFx {
  id: number;
  at: WorldTarget;
  tone: Tone;
  start: number;
  until: number;
}

const CONFETTI = ["#f472b6", "#60a5fa", "#fbbf24", "#34d399", "#a78bfa", "#f87171", "#ffffff"];

export class Effects {
  particles: Particle[] = [];
  alerts: AlertFx[] = [];
  highlights: HighlightFx[] = [];
  reduceMotion = false;
  private seq = 0;

  confetti(x: number, y: number, count = 70) {
    if (this.reduceMotion) count = 12;
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const sp = 80 + Math.random() * 170;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 30,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0,
        max: 1.6 + Math.random() * 1.2,
        color: CONFETTI[i % CONFETTI.length],
        size: 2 + Math.round(Math.random() * 2),
        spin: Math.random() * 10,
        kind: "confetti",
      });
    }
  }

  sparks(x: number, y: number, color: string, count = 10) {
    if (this.reduceMotion) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 30 + Math.random() * 60;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: 0, max: 0.5 + Math.random() * 0.5, color, size: 2, spin: 0, kind: "spark" });
    }
  }

  smoke(x: number, y: number) {
    if (this.reduceMotion) return;
    this.particles.push({ x: x + (Math.random() - 0.5) * 10, y, vx: (Math.random() - 0.5) * 8, vy: -14 - Math.random() * 10, life: 0, max: 2.2, color: "rgba(60,60,70,0.5)", size: 6 + Math.random() * 4, spin: 0, kind: "smoke" });
  }

  /** Little dust puff at a runner's feet. */
  dust(x: number, y: number) {
    this.particles.push({ x: x + (Math.random() - 0.5) * 6, y: y - 2, vx: (Math.random() - 0.5) * 18, vy: -6 - Math.random() * 6, life: 0, max: 0.45, color: "rgba(150,135,120,0.55)", size: 3 + Math.random() * 2, spin: 0, kind: "smoke" });
  }

  alert(at: WorldTarget, text: string, tone: Tone, now: number, ms: number) {
    this.alerts.push({ id: ++this.seq, at, text, tone, start: now, until: now + ms / 1000 });
  }

  highlight(at: WorldTarget, tone: Tone, now: number, ms: number) {
    // replace an existing highlight on the same target
    const key = JSON.stringify(at);
    this.highlights = this.highlights.filter((h) => JSON.stringify(h.at) !== key);
    this.highlights.push({ id: ++this.seq, at, tone, start: now, until: now + ms / 1000 });
  }

  update(dt: number, now: number) {
    for (const p of this.particles) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "confetti") {
        p.vy += 260 * dt;
        p.vx *= 1 - 1.2 * dt;
        p.spin += dt * 8;
      } else if (p.kind === "spark") {
        p.vy += 120 * dt;
      } else {
        p.size += dt * 4;
      }
    }
    this.particles = this.particles.filter((p) => p.life < p.max);
    this.alerts = this.alerts.filter((a) => now < a.until);
    this.highlights = this.highlights.filter((h) => now < h.until);
  }

  drawParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      const fade = 1 - p.life / p.max;
      ctx.globalAlpha = Math.max(0, Math.min(1, fade * 1.4));
      ctx.fillStyle = p.color;
      if (p.kind === "smoke") {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === "confetti") {
        const w = Math.abs(Math.cos(p.spin)) * p.size + 1;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.round(w), p.size);
      } else {
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  clear() {
    this.particles = [];
    this.alerts = [];
    this.highlights = [];
  }
}
