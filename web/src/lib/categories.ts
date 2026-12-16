import { BookOpen, Droplets, HeartPulse, Leaf, Sparkles, Utensils, type LucideIcon } from "lucide-react";

export interface CategoryStyle { icon: LucideIcon; from: string; to: string; chip: string }

const MAP: Record<string, CategoryStyle> = {
  Education: { icon: BookOpen, from: "#1F4A80", to: "#2F7AC9", chip: "bg-blue-50 text-blue-700" },
  Environment: { icon: Leaf, from: "#1B6B47", to: "#4FB88A", chip: "bg-emerald-50 text-emerald-700" },
  Hunger: { icon: Utensils, from: "#C2570C", to: "#F6A857", chip: "bg-orange-50 text-orange-700" },
  Water: { icon: Droplets, from: "#0E6E8C", to: "#38BDF8", chip: "bg-sky-50 text-sky-700" },
  Health: { icon: HeartPulse, from: "#BE274A", to: "#F472B6", chip: "bg-rose-50 text-rose-700" },
};
const FALLBACK: CategoryStyle = { icon: Sparkles, from: "#4338CA", to: "#818CF8", chip: "bg-indigo-50 text-indigo-700" };

export const CATEGORIES = ["Education", "Environment", "Hunger", "Water", "Health", "Other"];
export const categoryStyle = (c: string): CategoryStyle => MAP[c] ?? FALLBACK;
