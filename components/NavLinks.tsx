"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";

const LINKS = [
  { href: "/", label: "Discover", icon: "home" },
  { href: "/map", label: "Map", icon: "map" },
  { href: "/plans", label: "My plans", icon: "ticket" },
  { href: "/host", label: "Hosting", icon: "host" },
] as const;

function active(path: string, href: string) {
  return href === "/" ? path === "/" : path.startsWith(href);
}

export function TopNav({ badge }: { badge: number }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={active(path, l.href) ? "page" : undefined}
          className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:bg-canvas hover:text-ink aria-[current=page]:bg-canvas aria-[current=page]:text-ink">
          {l.label}
          {l.href === "/host" && badge > 0 && <span className="rounded-full bg-brand-600 px-1.5 text-[11px] font-semibold text-white">{badge}</span>}
        </Link>
      ))}
    </nav>
  );
}

export function BottomNav({ badge }: { badge: number }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-[1100] grid grid-cols-4 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={active(path, l.href) ? "page" : undefined}
          className="relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-ink-muted aria-[current=page]:text-brand-600">
          <Icon name={l.icon} size={22} stroke={1.8} />
          {l.label}
          {l.href === "/host" && badge > 0 && <span className="absolute right-[calc(50%-20px)] top-1 rounded-full bg-brand-600 px-1.5 text-[10px] font-semibold text-white">{badge}</span>}
        </Link>
      ))}
    </nav>
  );
}
