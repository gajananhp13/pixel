"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { eventManager } from "@/events/EventManager";
import { devFor, repoShort } from "@/data/workspace";
import { focusEvent } from "@/runtime/actions";
import { useApp, type AppNotification } from "@/store/appStore";
import { Avatar, EventIcon, SEVERITY_TEXT, cx } from "@/components/ui/primitives";

const BORDER: Record<AppNotification["severity"], string> = {
  info: "border-sky-500/40",
  success: "border-emerald-500/40",
  warning: "border-amber-500/40",
  error: "border-red-500/60",
};

function Toast({ n }: { n: AppNotification }) {
  const dismiss = useApp((s) => s.dismissToast);
  const markRead = useApp((s) => s.markRead);
  useEffect(() => {
    const t = setTimeout(() => dismiss(n.id), n.severity === "error" ? 9000 : 6000);
    return () => clearTimeout(t);
  }, [n.id, n.severity, dismiss]);

  return (
    <div role="status" className={cx("animate-toast-in pointer-events-auto flex w-[320px] max-w-full items-start gap-2.5 rounded-xl border bg-ink-900/95 p-3 shadow-xl shadow-black/50 backdrop-blur", BORDER[n.severity])}>
      <span className="relative">
        <Avatar dev={devFor(n.actorId)} size={32} />
        <span className="absolute -bottom-1 -right-1 rounded-full bg-ink-900 p-[2px]">
          <EventIcon type={n.type} className="h-3.5 w-3.5" />
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <div className={cx("text-xs font-semibold", SEVERITY_TEXT[n.severity])}>
          {n.title} <span className="font-normal text-ink-500">· {repoShort(n.repoId)}</span>
        </div>
        <div className="line-clamp-2 text-[13px] text-ink-200">{n.message}</div>
        <button
          type="button"
          onClick={() => {
            const e = eventManager.getHistory().find((h) => h.id === n.eventId);
            markRead(n.id);
            dismiss(n.id);
            if (e) focusEvent(e);
          }}
          className="mt-1.5 rounded-md bg-ink-700 px-2 py-1 text-[11px] font-semibold text-ink-100 hover:bg-ink-600"
        >
          Show in office
        </button>
      </div>
      <button type="button" onClick={() => dismiss(n.id)} aria-label="Dismiss" className="rounded-md p-0.5 text-ink-500 hover:bg-ink-700 hover:text-white">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/** Toast stack for important events. The bell menu in the top bar keeps the full list. */
export function NotificationSystem() {
  const toasts = useApp((s) => s.toasts);
  const view = useApp((s) => s.view);
  return (
    <div className={cx("pointer-events-none absolute z-40 flex flex-col items-end gap-2", view === "world" ? "right-16 top-3" : "right-3 top-3")} aria-live="polite">
      {toasts.map((n) => (
        <Toast key={n.id} n={n} />
      ))}
    </div>
  );
}
