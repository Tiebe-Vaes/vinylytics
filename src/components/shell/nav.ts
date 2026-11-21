import { Disc3, History, Sparkles } from "lucide-react";

/** The three places you go every visit. Settings and import live behind the gear. */
export const NAV = [
  { href: "/", label: "Crate", icon: Disc3 },
  { href: "/recap", label: "Recap", icon: Sparkles },
  { href: "/history", label: "History", icon: History },
] as const;

export const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" || pathname.startsWith("/eras") || pathname.startsWith("/charts") : pathname.startsWith(href);
