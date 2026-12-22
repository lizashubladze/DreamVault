import { AchievementDef } from './types';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_light',
    title: 'First Light',
    description: 'Clear Level 1: The Forgotten Room.',
  },
  {
    id: 'cloud_drifter',
    title: 'Cloud Drifter',
    description: 'Recover all 3 dream clues on Cloud Island.',
  },
  {
    id: 'dream_reconstructor',
    title: 'Memory Architect',
    description: 'Activate the AI Dream Scanner in Level 3.',
  },
  {
    id: 'community_builder',
    title: 'First 100 Users',
    description: 'Gather all 10 user symbols in Dream Village.',
  },
  {
    id: 'revenue_strategist',
    title: 'Revenue Architect',
    description: 'Select all 3 revenue streams in Dream Treasury.',
  },
  {
    id: 'grant_master',
    title: 'Optimal Grant Plan',
    description: 'Allocate 15k / 9k / 6k GEL inside The DreamVault.',
  },
  {
    id: 'unscathed',
    title: 'Flawless Dreamer',
    description: 'Clear any level with all 3 hearts remaining.',
  },
  {
    id: 'vault_restored',
    title: 'DreamVault Keeper',
    description: 'Complete all 7 realms and restore the DreamVault.',
  },
];

export function getAchievementById(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}
