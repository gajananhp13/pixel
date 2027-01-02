"use client";

import { useState } from "react";
import { Film } from "lucide-react";
import { DEMOS } from "@/portfolio/content";

/** Seminar Hall panel: pick a project demo; plays self-hosted mp4 or an embed. */
export function DemosSection({ focus }: { focus?: string }) {
  const [id, setId] = useState(focus && DEMOS.some((d) => d.id === focus) ? focus : DEMOS[0].id);
  const demo = DEMOS.find((d) => d.id === id) ?? DEMOS[0];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {DEMOS.map((d) => (
          <button key={d.id} onClick={() => setId(d.id)} className={`g-btn ${d.id === id ? "g-btn-gold" : "g-btn-stone"} px-3 py-1.5 text-sm`}>
            <Film className="h-4 w-4" /> {d.title}
          </button>
        ))}
      </div>
      <p className="text-sm text-ink-600">{demo.tagline}</p>
      <div className="aspect-video w-full overflow-hidden rounded border-2 border-[#2a2350] bg-black">
        {demo.embed ? (
          <iframe src={demo.embed} title={demo.title} className="h-full w-full" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        ) : demo.mp4 ? (
          <video src={demo.mp4} controls playsInline muted className="h-full w-full" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-sm text-slate-300">
            <Film className="h-8 w-8" />
            <div className="font-game text-base text-white">{demo.title}: demo coming soon</div>
            <div className="text-xs text-slate-400">Add an <code>mp4</code> (in public/videos) or an <code>embed</code> URL to this demo in content.ts.</div>
          </div>
        )}
      </div>
      <p className="text-xs text-ink-500">Videos start muted: use the player controls to unmute or go fullscreen.</p>
    </div>
  );
}
