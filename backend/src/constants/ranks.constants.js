const REAPER_RANKS = [
  { id: 'TRAINEE', name: 'Trainee', minLevel: 1, maxLevel: 9, badgeColor: '#94A3B8' },
  { id: 'IRON_INITIATE', name: 'Iron Initiate', minLevel: 10, maxLevel: 24, badgeColor: '#CBD5E1' },
  { id: 'BRONZE_BERSERKER', name: 'Bronze Berserker', minLevel: 25, maxLevel: 49, badgeColor: '#D97706' },
  { id: 'SILVER_SLAYER', name: 'Silver Slayer', minLevel: 50, maxLevel: 74, badgeColor: '#94A3B8' },
  { id: 'GOLD_GLADIATOR', name: 'Gold Gladiator', minLevel: 75, maxLevel: 89, badgeColor: '#FFD166' },
  { id: 'OBSIDIAN_OVERLORD', name: 'Obsidian Overlord', minLevel: 90, maxLevel: 99, badgeColor: '#A855F7' },
  { id: 'GRIM_REAPER', name: 'Grim Reaper', minLevel: 100, maxLevel: 100, badgeColor: '#E63946' },
];

function getRankForLevel(level) {
  const rank = REAPER_RANKS.find((r) => level >= r.minLevel && level <= r.maxLevel);
  return rank ? rank.id : 'TRAINEE';
}

module.exports = {
  REAPER_RANKS,
  getRankForLevel,
};
