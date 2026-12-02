"use client";
import { useEffect, useState } from "react";

const fmt = (d: Date, mode: "time" | "range-day" | "day") =>
  mode === "time"
    ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });

function isToday(d: Date) {
  const n = new Date();
  return d.toDateString() === n.toDateString();
}

// Times render in the viewer's own time zone, so they are formatted in the browser.
export function LocalTime({ iso, mode = "time" }: { iso: string; mode?: "time" | "day" }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    const d = new Date(iso);
    setText(mode === "day" ? (isToday(d) ? "Today" : fmt(d, "day")) : fmt(d, "time"));
  }, [iso, mode]);
  return <time dateTime={iso} suppressHydrationWarning>{text ?? "  :  "}</time>;
}

export function TimeRange({ start, end, withDay = false }: { start: string; end: string; withDay?: boolean }) {
  return (
    <span className="tabular-nums">
      {withDay && <><LocalTime iso={start} mode="day" />{", "}</>}
      <LocalTime iso={start} />{" – "}<LocalTime iso={end} />
    </span>
  );
}
