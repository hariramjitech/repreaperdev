/**
 * Frontend catalog of the 42 RepReaper Warrior & Crucible Badges
 */
export const WARRIOR_BADGES = [
  { id: 'FIRST_BLOOD_EFFORT', name: 'First Blood Effort', category: 'INTENSITY', tier: 'BRONZE', targetLabel: '3 working sets in 1 session', description: 'Completed a valid workout with at least 3 working sets.' },
  { id: 'IRON_PUSH', name: 'Iron Pusher', category: 'INTENSITY', tier: 'SILVER', targetLabel: '1.5x effort or RPE ≥ 8.5', description: 'Trained at 1.5x Hard Effort or averaged RPE 8.5+.' },
  { id: 'ABYSS_BREAKER', name: 'Abyss Breaker', category: 'INTENSITY', tier: 'GOLD', targetLabel: '2.0x Max Effort or RPE 10', description: 'Pushed to 2.0x Max Effort / RPE 10 in a completed session.' },
  { id: 'RPE_EXECUTIONER', name: 'Edge Executioner', category: 'INTENSITY', tier: 'GOLD', targetLabel: '5+ high-RPE sets in 1 session', description: 'Logged 5+ working sets at high intensity (RPE ≥ 8.5).' },
  { id: 'DROPSET_DESTROYER', name: 'Drop-Set Destroyer', category: 'INTENSITY', tier: 'SILVER', targetLabel: 'Log a Dropset or Failure set', description: 'Pushed past mechanical fatigue with a Drop Set or Failure Set.' },
  { id: 'RELENTLESS_DRIVE', name: 'Relentless Drive', category: 'INTENSITY', tier: 'GOLD', targetLabel: '15 working sets in 1 session', description: 'Completed 15+ working sets in a single workout.' },
  { id: 'SET_CENTURION', name: 'Set Warlord', category: 'INTENSITY', tier: 'CRIMSON', targetLabel: '25 working sets in 1 session', description: 'Completed 25+ working sets in one grueling session.' },
  { id: 'IRON_MARATHON', name: 'Crucible Marathoner', category: 'INTENSITY', tier: 'SILVER', targetLabel: '60+ min workout duration', description: 'Sustained intense training for 60+ minutes.' },
  { id: 'SPRINT_BERSERKER', name: 'Blitz Berserker', category: 'INTENSITY', tier: 'CRIMSON', targetLabel: '3,000 kg in ≤ 35 mins', description: 'Moved 3,000+ kg in under 35 minutes — pure work density.' },
  { id: 'PAIN_FORGE', name: 'Pain Forge Sovereign', category: 'INTENSITY', tier: 'MYTHIC', targetLabel: '3 Max-Effort workouts', description: 'Completed 3+ sessions at 2.0x Max Effort.' },

  { id: 'TON_BREAKER', name: '1-Ton Breaker', category: 'VOLUME', tier: 'BRONZE', targetLabel: '1,000 kg in 1 session', description: 'Moved at least 1,000 kg total volume in a single session.' },
  { id: 'IRON_TOLL_2500', name: 'Iron Toll Collector', category: 'VOLUME', tier: 'BRONZE', targetLabel: '2,500 kg in 1 session', description: 'Paid the 2,500 kg iron toll in a single session.' },
  { id: 'FIVE_TON_TITAN', name: '5-Ton Titan', category: 'VOLUME', tier: 'SILVER', targetLabel: '5,000 kg in 1 session', description: 'Moved 5,000+ kg total volume in one workout.' },
  { id: 'TEN_TON_JUGGERNAUT', name: '10-Ton Juggernaut', category: 'VOLUME', tier: 'GOLD', targetLabel: '10,000 kg in 1 session', description: 'Moved 10,000+ kg total volume in one workout.' },
  { id: 'TWENTY_TON_COLOSSUS', name: '20-Ton Colossus', category: 'VOLUME', tier: 'CRIMSON', targetLabel: '20,000 kg in 1 session', description: 'Moved a staggering 20,000+ kg in a single session.' },
  { id: 'CUMULATIVE_25T', name: 'Steel Harvester', category: 'VOLUME', tier: 'SILVER', targetLabel: '25,000 kg lifetime volume', description: 'Lifted 25,000+ kg cumulative lifetime tonnage.' },
  { id: 'CUMULATIVE_100T', name: '100-Ton Warlord', category: 'VOLUME', tier: 'GOLD', targetLabel: '100,000 kg lifetime volume', description: 'Lifted 100,000+ kg cumulative lifetime tonnage.' },
  { id: 'CUMULATIVE_500T', name: '500-Ton Overlord', category: 'VOLUME', tier: 'CRIMSON', targetLabel: '500,000 kg lifetime volume', description: 'Lifted 500,000+ kg cumulative lifetime tonnage.' },
  { id: 'MILLION_KG_MYTH', name: 'Million-Kilo Myth', category: 'VOLUME', tier: 'MYTHIC', targetLabel: '1,000,000 kg lifetime volume', description: 'Crossed 1,000,000 kg of lifetime iron moved.' },
  { id: 'HEAVY_IRON_100', name: 'Triple-Digit Club', category: 'VOLUME', tier: 'GOLD', targetLabel: '100+ kg working set', description: 'Completed a working set at 100 kg or heavier.' },

  { id: 'RECORD_BREAKER', name: 'Record Breaker', category: 'STRENGTH', tier: 'BRONZE', targetLabel: 'Set 1 Personal Record', description: 'Shattered your first all-time exercise Personal Record.' },
  { id: 'DOUBLE_PR_STRIKE', name: 'Double Strike', category: 'STRENGTH', tier: 'SILVER', targetLabel: '2+ PRs in 1 session', description: 'Set 2+ Personal Records in a single workout.' },
  { id: 'TRIPLE_CROWN_PR', name: 'Triple Crown', category: 'STRENGTH', tier: 'GOLD', targetLabel: '3+ PRs in 1 session', description: 'Broke 3+ Personal Records in the same training session.' },
  { id: 'FIVE_PR_LEGEND', name: 'Vault Conqueror', category: 'STRENGTH', tier: 'SILVER', targetLabel: '5+ exercise PRs', description: 'Hold Personal Records across 5+ distinct exercises.' },
  { id: 'TEN_PR_MASTER', name: 'Hall of Strength', category: 'STRENGTH', tier: 'GOLD', targetLabel: '10+ exercise PRs', description: 'Hold Personal Records across 10+ distinct exercises.' },
  { id: 'PLATE_140', name: '140kg Iron Guard', category: 'STRENGTH', tier: 'CRIMSON', targetLabel: '140+ kg working set', description: 'Completed a working set at 140 kg (3 plates) or heavier.' },
  { id: 'PLATE_180', name: '180kg Apex Lifter', category: 'STRENGTH', tier: 'MYTHIC', targetLabel: '180+ kg working set', description: 'Completed a working set at 180 kg (4 plates) or heavier.' },
  { id: 'OVERLOAD_ARCHITECT', name: 'Overload Architect', category: 'STRENGTH', tier: 'SILVER', targetLabel: 'PR + RPE ≥ 8 in 1 session', description: 'Logged progressive overload PRs with high RPE precision.' },

  { id: 'WARRIOR_AWAKENED', name: 'Warrior Awakened', category: 'DISCIPLINE', tier: 'BRONZE', targetLabel: '1 completed workout', description: 'Completed your very first workout in the RepReaper Crucible.' },
  { id: 'FIVE_BATTLES', name: 'Battle Tested', category: 'DISCIPLINE', tier: 'BRONZE', targetLabel: '5 completed workouts', description: 'Completed 5 full workout sessions.' },
  { id: 'TEN_BATTLES', name: 'Iron Legionnaire', category: 'DISCIPLINE', tier: 'SILVER', targetLabel: '10 completed workouts', description: 'Completed 10 workout sessions with logged work.' },
  { id: 'TWENTY_FIVE_BATTLES', name: 'Crucible Veteran', category: 'DISCIPLINE', tier: 'GOLD', targetLabel: '25 completed workouts', description: 'Completed 25 workout sessions.' },
  { id: 'FIFTY_BATTLES', name: 'Centurion of Iron', category: 'DISCIPLINE', tier: 'CRIMSON', targetLabel: '50 completed workouts', description: 'Completed 50 workout sessions — unshakeable consistency.' },
  { id: 'HUNDRED_BATTLES', name: 'Immortal Spartan', category: 'DISCIPLINE', tier: 'MYTHIC', targetLabel: '100 completed workouts', description: 'Completed 100 workout sessions in the crucible.' },
  { id: 'DAWN_WARRIOR', name: 'Dawn Raider', category: 'DISCIPLINE', tier: 'SILVER', targetLabel: 'Finish session 04:00–08:30', description: 'Completed a workout early in the morning (before 8:30 AM).' },
  { id: 'MIDNIGHT_REAPER', name: 'Midnight Reaper', category: 'DISCIPLINE', tier: 'SILVER', targetLabel: 'Finish session after 21:00', description: 'Finished an iron session late at night (after 9:00 PM).' },
  { id: 'WEEKEND_WARRIOR', name: 'Weekend Berserker', category: 'DISCIPLINE', tier: 'BRONZE', targetLabel: 'Train on Saturday or Sunday', description: 'Showed up on Saturday or Sunday when others rested.' },
  { id: 'VARIETY_MASTER', name: 'Arsenal Master', category: 'DISCIPLINE', tier: 'SILVER', targetLabel: '5+ exercises in 1 session', description: 'Trained 5+ distinct exercises in a single workout.' },
  { id: 'MINIMALIST_SNIPER', name: 'Precision Sniper', category: 'DISCIPLINE', tier: 'SILVER', targetLabel: '8+ sets on 1–2 exercises', description: 'Completed 8+ working sets focused on 1–2 compound lifts.' },
  { id: 'COMPOUND_KING', name: 'Compound Sovereign', category: 'DISCIPLINE', tier: 'SILVER', targetLabel: 'Log a core barbell/compound lift', description: 'Executed Squats, Deadlifts, Bench Press, or Overhead Press.' },
  { id: 'BLOOD_ASCENDANT', name: 'Blood Ascendant', category: 'DISCIPLINE', tier: 'MYTHIC', targetLabel: 'Reach 7,440 XP', description: 'Reached 7,440 Max XP and entered the Blood Ascendance Realm.' },
  { id: 'PARAGON_ETERNAL', name: 'Eternal Paragon', category: 'DISCIPLINE', tier: 'MYTHIC', targetLabel: 'Reach 7,000 Blood', description: 'Maxed all 7 Blood Tiers (7,000 Blood) and entered Eternal Paragon.' },
];

export const BADGE_TIER_STYLES = {
  BRONZE: 'border-amber-700/40 bg-amber-900/10 text-amber-300',
  SILVER: 'border-slate-400/40 bg-slate-500/10 text-slate-200',
  GOLD: 'border-yellow-500/45 bg-yellow-500/10 text-yellow-300',
  CRIMSON: 'border-brand/50 bg-[var(--accent-soft)] text-brand-ink',
  MYTHIC: 'border-purple-500/50 bg-purple-500/10 text-purple-300',
};
