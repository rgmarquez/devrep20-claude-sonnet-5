/**
 * Cosmetic ship skins unlocked by play milestones (Feature 9).
 * Each `isUnlocked` predicate receives the Game instance's persistent managers.
 */
export const SHIP_SKINS = [
  {
    id: 'DEFAULT',
    label: 'DEFAULT',
    color: '#00e5ff',
    isUnlocked: () => true,
  },
  {
    id: 'VIPER',
    label: 'VIPER',
    color: '#ff1744',
    isUnlocked: ({ leaderboard }) => {
      const top = leaderboard.getTop(1);
      return top.length > 0 && top[0].score >= 1000;
    },
  },
  {
    id: 'PHANTOM',
    label: 'PHANTOM',
    color: '#d500f9',
    isUnlocked: ({ achievements }) => achievements.isUnlocked('UFO_HUNTER'),
  },
  {
    id: 'GOLDEN',
    label: 'GOLDEN',
    color: '#ffd700',
    isUnlocked: ({ achievements }) => achievements.unlocked.size >= 3,
  },
];

export function getUnlockedSkins(context) {
  return SHIP_SKINS.filter((skin) => skin.isUnlocked(context));
}

export function getSkinById(id) {
  return SHIP_SKINS.find((s) => s.id === id) || SHIP_SKINS[0];
}
