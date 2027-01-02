"use client";

import { useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { GALLERY, GALLERY_SLOTS, type Photo } from "@/portfolio/content";

/** Photo wall: real photos from content.ts, then empty frames waiting for more. */
export function GallerySection() {
  const [open, setOpen] = useState<Photo | null>(null);
  const empty = Math.max(0, GALLERY_SLOTS - GALLERY.length);
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-600">
        {GALLERY.length ? "Moments from hackathons, work and the road so far." : "The gallery is being hung. Photos will appear here soon."}
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {GALLERY.map((p) => (
          <button key={p.src} onClick={() => setOpen(p)} className="group g-well overflow-hidden p-1.5 text-left">
            <img src={p.src} alt={p.caption} className="aspect-square w-full rounded object-cover transition group-hover:scale-[1.03]" />
            <div className="mt-1.5 truncate px-0.5 text-xs font-semibold text-ink-800">{p.caption}</div>
            {(p.date || p.place) && <div className="truncate px-0.5 text-[11px] text-ink-500">{[p.place, p.date].filter(Boolean).join(" · ")}</div>}
          </button>
        ))}
        {Array.from({ length: empty }, (_, i) => (
          <div key={i} className="g-well flex aspect-square flex-col items-center justify-center gap-1 border-2 border-dashed border-ink-300 text-ink-400">
            <ImagePlus className="h-5 w-5" />
            <span className="font-game text-[11px]">Photo coming soon</span>
          </div>
        ))}
      </div>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4" onClick={() => setOpen(null)}>
          <figure className="g-panel relative max-h-full max-w-3xl p-2" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setOpen(null)} className="g-btn g-btn-red absolute -right-3 -top-3 p-1.5" aria-label="Close photo">
              <X className="h-4 w-4" />
            </button>
            <img src={open.src} alt={open.caption} className="max-h-[75vh] w-auto rounded" />
            <figcaption className="px-1 pt-2 text-sm text-ink-700">{open.caption}</figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}
