import {
  Award,
  Coins,
  Compass,
  Crosshair,
  Egg,
  Flame,
  Gem,
  Shield,
  Sparkles,
  Swords,
  Target,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export const UI_ICON_MAP: Record<string, LucideIcon> = {
  attack: Swords,
  crit: Crosshair,
  money: Coins,
  shiny: Sparkles,
  xp: Flame,
  egg: Egg,
  catch: Target,
  dps: Zap,
  badge: Award,
  gem: Gem,
  shield: Shield,
  compass: Compass,
};

export function getUiIconByKeyword(key?: string): LucideIcon {
  if (!key) return Sparkles;
  const k = key.toLowerCase();
  if (k.includes('money') || k.includes('coin') || k.includes('amulet')) return Coins;
  if (k.includes('crit') || k.includes('scope')) return Crosshair;
  if (k.includes('shiny')) return Sparkles;
  if (k.includes('egg')) return Egg;
  if (k.includes('catch') || k.includes('ball')) return Target;
  if (k.includes('dps') || k.includes('speed') || k.includes('auto')) return Zap;
  if (k.includes('xp') || k.includes('evo') || k.includes('fire')) return Flame;
  if (k.includes('click') || k.includes('attack')) return Swords;
  return UI_ICON_MAP[k] || Gem;
}
