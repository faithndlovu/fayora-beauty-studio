import { Sparkles, Crown, Droplets, Scissors, Hand, Palette, Flower2, Heart, Gem, Sun } from 'lucide-react';

export const CATEGORY_ICONS = { sparkles: Sparkles, crown: Crown, droplets: Droplets, scissors: Scissors, hand: Hand, palette: Palette, flower: Flower2, heart: Heart, gem: Gem, sun: Sun };

export default function CategoryIcon({ name, className = 'size-5' }) {
  const Icon = CATEGORY_ICONS[name] || Sparkles;
  return <Icon className={className} />;
}
