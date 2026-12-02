"use client";
import { useState } from "react";
import { CATEGORIES } from "@/lib/categories";
import { EVENT_ICONS, iconByKey, suggestIcon } from "@/lib/eventIcons";
import type { Category } from "@/lib/types";
import { EventCover } from "./bits";
import { Icon } from "./Icon";

// Shows the picture people will see for this event, picked from the title and keywords,
// and lets the host choose a different one.
export function IconPicker({ title, tags, category, value, onChange }: {
  title: string; tags: string[]; category: Category; value: string | null; onChange: (key: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const auto = suggestIcon({ title, tags, category });
  const current = (value && iconByKey(value)) || auto;
  const c = CATEGORIES[category];

  return (
    <div>
      <span className="label">Picture</span>
      <div className="card overflow-hidden sm:flex">
        <EventCover e={{ category, icon: current.key }} height="h-28 sm:h-auto sm:w-44 sm:flex-none" />
        <div className="flex flex-1 flex-col justify-center gap-1 p-4">
          <p className="font-semibold">{current.label}</p>
          <p className="text-sm text-ink-muted">
            {value ? "You picked this picture." : title.trim() ? "Picked automatically from your event name and keywords." : "Type a name and we’ll pick a matching picture."}
          </p>
          <div className="mt-1 flex flex-wrap gap-2">
            <button type="button" className="btn-secondary btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? "Done" : "Choose a different picture"}
            </button>
            {value && <button type="button" className="btn-quiet btn-sm" onClick={() => onChange(null)}>Pick automatically</button>}
          </div>
        </div>
      </div>
      {open && (
        <div role="radiogroup" aria-label="Event picture" className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {EVENT_ICONS.map((d) => {
            const on = d.key === current.key;
            return (
              <button key={d.key} type="button" role="radio" aria-checked={on} title={d.label}
                onClick={() => { onChange(d.key === auto.key ? null : d.key); }}
                className={`flex flex-col items-center gap-1 rounded-lg border px-1 py-2.5 text-[11px] font-medium leading-tight transition-colors ${on ? "border-brand-500 bg-brand-50 text-brand-700 ring-2 ring-brand-100" : "border-line bg-white text-ink-soft hover:bg-canvas"}`}>
                <span className="grid h-9 w-9 place-items-center rounded-lg" style={{ background: c.bg, color: c.fg }}><Icon path={d.path} size={20} stroke={1.8} /></span>
                <span className="line-clamp-2 text-center">{d.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
