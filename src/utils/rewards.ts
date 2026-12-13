import { ThemeMode } from '../theme/tokens';

export type CompanionSpecies = 'moon-fox' | 'cloud-owl' | 'sprout-cat';
export type CompanionMood = 'idle' | 'studying' | 'cheering' | 'resting';
export type CompanionAccessory = 'none' | 'study-spectacles' | 'starlight-scarf' | 'leaf-beret';
export type TreeStyle = 'starlight-banyan' | 'sakura' | 'willow';
export type SanctuaryBackdrop = 'aurora-glade' | 'sunlit-clover' | 'lavender-mist';

export interface MilestoneEvaluation {
  newlyAwardedPoints: number;
  nextMask: number;
  crossedMilestones: number[];
}

const MILESTONE_TIERS: ReadonlyArray<{ threshold: number; bit: number; reward: number }> = [
  { threshold: 25, bit: 1, reward: 5 },
  { threshold: 50, bit: 2, reward: 8 },
  { threshold: 75, bit: 4, reward: 12 },
  { threshold: 100, bit: 8, reward: 20 },
];

export const POMODORO_CURRENCY_REWARD = 15;
export const WELLNESS_CURRENCY_REWARD = 5;

/**
 * Awards Stardust / Dewdrops exactly once per threshold (25/50/75/100) per item
 * so sliding back and forth never double-farms currency.
 */
export function evaluateMilestoneRewards(
  previousMask: number,
  newProgress: number
): MilestoneEvaluation {
  let nextMask = previousMask;
  let newlyAwardedPoints = 0;
  const crossedMilestones: number[] = [];

  for (const tier of MILESTONE_TIERS) {
    if (newProgress >= tier.threshold && (previousMask & tier.bit) === 0) {
      nextMask |= tier.bit;
      newlyAwardedPoints += tier.reward;
      crossedMilestones.push(tier.threshold);
    }
  }

  return { newlyAwardedPoints, nextMask, crossedMilestones };
}

export function getCurrencyName(mode: ThemeMode): string {
  return mode === 'dark-dreamy' ? 'Stardust' : 'Dewdrops';
}

export function getCurrencyGlyph(mode: ThemeMode): string {
  return mode === 'dark-dreamy' ? '✨' : '💧';
}

export interface ShopCatalogItem {
  id: string;
  category: 'accessory' | 'tree_style' | 'backdrop';
  itemKey: CompanionAccessory | TreeStyle | SanctuaryBackdrop;
  displayName: string;
  description: string;
  cost: number;
  icon: string;
}

export const COZY_NOOK_CATALOG: ReadonlyArray<ShopCatalogItem> = [
  {
    id: 'acc_study_spectacles',
    category: 'accessory',
    itemKey: 'study-spectacles',
    displayName: 'Round Study Spectacles',
    description: 'Tiny brass frames for cozy reading focus.',
    cost: 25,
    icon: '👓',
  },
  {
    id: 'acc_starlight_scarf',
    category: 'accessory',
    itemKey: 'starlight-scarf',
    displayName: 'Starlight Scarf',
    description: 'Soft woven scarf warmed by evening fireflies.',
    cost: 35,
    icon: '🧣',
  },
  {
    id: 'acc_leaf_beret',
    category: 'accessory',
    itemKey: 'leaf-beret',
    displayName: 'Sprout Beret',
    description: 'A gentle botanical cap topped with a fresh leaf.',
    cost: 40,
    icon: '🌿',
  },
  {
    id: 'tree_starlight_banyan',
    category: 'tree_style',
    itemKey: 'starlight-banyan',
    displayName: 'Starlight Banyan',
    description: 'Balanced sweeping branches built for serene study.',
    cost: 0,
    icon: '🌳',
  },
  {
    id: 'tree_sakura',
    category: 'tree_style',
    itemKey: 'sakura',
    displayName: 'Sakura Blossom',
    description: 'Airy spring boughs with soft petal canopies.',
    cost: 55,
    icon: '🌸',
  },
  {
    id: 'tree_willow',
    category: 'tree_style',
    itemKey: 'willow',
    displayName: 'Moonlit Willow',
    description: 'Graceful cascading fronds swaying in the breeze.',
    cost: 65,
    icon: '🌾',
  },
  {
    id: 'bg_aurora_glade',
    category: 'backdrop',
    itemKey: 'aurora-glade',
    displayName: 'Aurora Glade',
    description: 'Default twilight and warm meadow glow.',
    cost: 0,
    icon: '🌌',
  },
  {
    id: 'bg_sunlit_clover',
    category: 'backdrop',
    itemKey: 'sunlit-clover',
    displayName: 'Golden Clover Clearing',
    description: 'Soft honey sunlight across the sanctuary floor.',
    cost: 45,
    icon: '🍀',
  },
  {
    id: 'bg_lavender_mist',
    category: 'backdrop',
    itemKey: 'lavender-mist',
    displayName: 'Lavender Mist',
    description: 'Dreamy violet fog drifting beneath the canopy.',
    cost: 50,
    icon: '🪻',
  },
];

export const COMPANION_SPECIES_INFO: Record<
  CompanionSpecies,
  { label: string; tagline: string; emoji: string }
> = {
  'moon-fox': {
    label: 'Moon-Fox',
    tagline: 'Curious & warm-hearted stargazer',
    emoji: '🦊',
  },
  'cloud-owl': {
    label: 'Cloud-Owl',
    tagline: 'Calm night-library guardian',
    emoji: '🦉',
  },
  'sprout-cat': {
    label: 'Sprout-Cat',
    tagline: 'Gentle sunlit napper & tea lover',
    emoji: '🐱',
  },
};
