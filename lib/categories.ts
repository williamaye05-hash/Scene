import type { Category } from "./types";

// pin: marker color on the map. bg/fg: soft badge colors.
export const CATEGORIES: Record<Category, { label: string; pin: string; bg: string; fg: string; icon: string }> = {
  sports:   { label: "Sports",    pin: "#3B82F6", bg: "#EFF6FF", fg: "#1D4ED8", icon: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 2.5 3 15.5 0 18M12 3c-3 2.5-3 15.5 0 18"/>' },
  concert:  { label: "Concert",   pin: "#8B5CF6", bg: "#F5F3FF", fg: "#6D28D9", icon: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>' },
  food:     { label: "Food",      pin: "#F97316", bg: "#FFF7ED", fg: "#C2410C", icon: '<path d="M6 3v7a3 3 0 0 0 6 0V3M9 3v18M17 3c-2.5 2-2.5 8 0 10v8"/>' },
  business: { label: "Business",  pin: "#14B8A6", bg: "#F0FDFA", fg: "#0F766E", icon: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>' },
  hangout:  { label: "Hang out",  pin: "#EC4899", bg: "#FDF2F8", fg: "#BE185D", icon: '<path d="M20 11.5a7.5 7.5 0 0 1-10.8 6.7L4 20l1.6-4.6A7.5 7.5 0 1 1 20 11.5z"/>' },
  carshow:  { label: "Car show",  pin: "#EAB308", bg: "#FEFCE8", fg: "#A16207", icon: '<path d="M3 16v-3l2.2-5h13.6L21 13v3z"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/>' },
  coffee:   { label: "Coffee",    pin: "#A47148", bg: "#FAF5F0", fg: "#7C4A24", icon: '<path d="M4 9h13v4a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3"/>' },
  nightlife:{ label: "Nightlife", pin: "#6366F1", bg: "#EEF2FF", fg: "#4338CA", icon: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5l-5.3 2.9 1.2-6-4.5-4.1 6-.7z"/>' },
  other:    { label: "Other",     pin: "#64748B", bg: "#F1F5F9", fg: "#334155", icon: '<circle cx="12" cy="12" r="9"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>' },
};

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[];

export const QUICK_SEARCHES = ["sports", "volleyball", "music", "coffee", "food", "car show", "business", "hang out", "basketball", "nightlife"];
