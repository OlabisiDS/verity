import {
  Wallet,
  ShoppingCart,
  Users,
  Megaphone,
  Zap,
  Terminal,
  HeartPulse,
  GraduationCap,
  PiggyBank,
  CalendarCheck,
  type LucideIcon,
} from "lucide-react";

/**
 * Maps the `icon` string stored on each Niche (see app/niches.ts) to the actual
 * Lucide component to render. Keyed by name rather than importing icons inline at
 * each call site, so NicheCarousel.tsx and NicheDetail.tsx (and any future call
 * site rendering a niche emblem) all resolve the same icon for the same niche.
 */
export const NICHE_ICONS: Record<string, LucideIcon> = {
  Wallet,
  ShoppingCart,
  Users,
  Megaphone,
  Zap,
  Terminal,
  HeartPulse,
  GraduationCap,
  PiggyBank,
  CalendarCheck,
};
