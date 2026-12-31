import { Tournament } from '../types';

export interface RingStyle {
  id: string;
  name: string;
  className: string;
  badgeText?: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  criteria: string;
  rewardTitle?: string;
  rewardRingId?: string;
  isUnlocked: (stats: PlayerProgressionStats) => boolean;
}

export interface PlayerProgressionStats {
  tournamentsCreated: number;
  tournamentsJoined: number;
  matchesScored: number;
  tournamentsWon: number;
  mvpsWon: number;
  tenRatingsCount: number;
  isOgTester: boolean;
  vipRole: 'owner' | 'owners_fren' | string | null;
}

export const AVATAR_RINGS: Record<string, RingStyle> = {
  none: {
    id: 'none',
    name: 'Standard Cyan',
    className: 'ring-2 ring-[#00E5FF]/50',
  },
  genesis_holo: {
    id: 'genesis_holo',
    name: 'Genesis Holo',
    className:
      'p-[3px] bg-gradient-to-tr from-[#00E5FF] via-purple-500 to-pink-500 shadow-[0_0_18px_rgba(0,229,255,0.45)]',
  },
  cyan_pulse: {
    id: 'cyan_pulse',
    name: 'Cyan Pulse',
    className:
      'p-[3px] bg-gradient-to-r from-[#00E5FF] to-blue-500 shadow-[0_0_16px_rgba(0,229,255,0.5)] animate-pulse',
  },
  emerald_surge: {
    id: 'emerald_surge',
    name: 'Emerald Surge',
    className:
      'p-[3px] bg-gradient-to-tr from-emerald-400 via-teal-300 to-green-500 shadow-[0_0_16px_rgba(52,211,153,0.45)]',
  },
  gold_crown: {
    id: 'gold_crown',
    name: 'Gold Crown',
    className:
      'p-[3px] bg-gradient-to-tr from-amber-500 via-yellow-300 to-amber-600 shadow-[0_0_18px_rgba(251,191,36,0.5)]',
  },
  solar_flare: {
    id: 'solar_flare',
    name: 'Solar Flare',
    className:
      'p-[3px] bg-gradient-to-tr from-orange-600 via-amber-400 to-yellow-200 shadow-[0_0_22px_rgba(245,158,11,0.6)]',
  },
  crimson_clutch: {
    id: 'crimson_clutch',
    name: 'Crimson Clutch',
    className:
      'p-[3px] bg-gradient-to-tr from-rose-600 via-red-500 to-orange-500 shadow-[0_0_18px_rgba(244,63,94,0.5)]',
  },
  electric_violet: {
    id: 'electric_violet',
    name: 'Electric Violet',
    className:
      'p-[3px] bg-gradient-to-tr from-violet-600 via-fuchsia-500 to-indigo-400 shadow-[0_0_20px_rgba(168,85,247,0.55)]',
  },
  prismatic_apex: {
    id: 'prismatic_apex',
    name: 'Prismatic Apex',
    className:
      'p-[3px] bg-gradient-to-r from-[#00E5FF] via-fuchsia-500 to-amber-400 shadow-[0_0_22px_rgba(0,229,255,0.6)]',
  },
  owners_fren: {
    id: 'owners_fren',
    name: 'Royal Inner Circle',
    className:
      'p-[3px] bg-gradient-to-tr from-emerald-400 via-[#00E5FF] to-indigo-500 shadow-[0_0_20px_rgba(0,229,255,0.6)]',
  },
  emperor: {
    id: 'emperor',
    name: 'Imperial Sovereign',
    className:
      'p-[3.5px] bg-gradient-to-tr from-amber-400 via-rose-500 to-[#00E5FF] shadow-[0_0_26px_rgba(251,191,36,0.75)]',
  },
};

export const DEFAULT_AVATAR_PRESETS = [
  { id: 'preset:trophy', label: 'Champion', emoji: '🏆', bg: 'from-amber-500/30 to-yellow-600/20' },
  { id: 'preset:controller', label: 'Gamer', emoji: '🎮', bg: 'from-[#00E5FF]/30 to-blue-600/20' },
  { id: 'preset:flame', label: 'Clutch', emoji: '🔥', bg: 'from-rose-500/30 to-orange-600/20' },
  { id: 'preset:crown', label: 'Royalty', emoji: '👑', bg: 'from-purple-500/30 to-amber-500/20' },
  { id: 'preset:bolt', label: 'Striker', emoji: '⚡', bg: 'from-cyan-400/30 to-emerald-500/20' },
  { id: 'preset:shield', label: 'Tactician', emoji: '🛡️', bg: 'from-indigo-500/30 to-slate-600/20' },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'og_tester',
    title: 'Season 0 Pioneer',
    criteria: 'Sign up before v2.3 New Year Launch (Jan 1, 2027)',
    rewardTitle: 'OG Tester',
    rewardRingId: 'genesis_holo',
    isUnlocked: (s) => s.vipRole === 'owner' || s.isOgTester,
  },
  {
    id: 'first_kickoff',
    title: 'First Kickoff',
    criteria: 'Create & host your 1st tournament',
    rewardTitle: 'Bracket Rookie',
    isUnlocked: (s) => s.vipRole === 'owner' || s.tournamentsCreated >= 1,
  },
  {
    id: 'league_commissioner',
    title: 'League Commissioner',
    criteria: 'Create & host 5 tournaments',
    rewardTitle: 'Bracket Architect',
    rewardRingId: 'cyan_pulse',
    isUnlocked: (s) => s.vipRole === 'owner' || s.tournamentsCreated >= 5,
  },
  {
    id: 'arena_challenger',
    title: 'Arena Challenger',
    criteria: 'Join your 1st online tournament',
    rewardTitle: 'Contender',
    isUnlocked: (s) => s.vipRole === 'owner' || s.tournamentsJoined >= 1,
  },
  {
    id: 'scorekeeper',
    title: 'Scorekeeper',
    criteria: 'Score 10 total matches across brackets',
    rewardTitle: 'Match Official',
    rewardRingId: 'emerald_surge',
    isUnlocked: (s) => s.vipRole === 'owner' || s.matchesScored >= 10,
  },
  {
    id: 'taste_of_victory',
    title: 'Taste of Victory',
    criteria: 'Complete & crown a champion in 1 tournament',
    rewardTitle: 'First Champion',
    rewardRingId: 'gold_crown',
    isUnlocked: (s) => s.vipRole === 'owner' || s.tournamentsWon >= 1,
  },
  {
    id: 'dynasty_builder',
    title: 'Dynasty Builder',
    criteria: 'Complete & crown champions in 10 tournaments',
    rewardTitle: 'Unstoppable',
    rewardRingId: 'solar_flare',
    isUnlocked: (s) => s.vipRole === 'owner' || s.tournamentsWon >= 10,
  },
  {
    id: 'clutch_factor',
    title: 'Clutch Factor',
    criteria: 'Award or earn your 1st Match MVP',
    rewardTitle: 'Clutch Player',
    isUnlocked: (s) => s.vipRole === 'owner' || s.mvpsWon >= 1,
  },
  {
    id: 'highlight_reel',
    title: 'Highlight Reel',
    criteria: 'Award or earn 5 Match MVPs',
    rewardTitle: 'MVP Machine',
    rewardRingId: 'crimson_clutch',
    isUnlocked: (s) => s.vipRole === 'owner' || s.mvpsWon >= 5,
  },
  {
    id: 'hall_of_fame',
    title: 'Hall of Fame',
    criteria: 'Award or earn 10 Match MVPs',
    rewardTitle: 'Clutch Legend',
    rewardRingId: 'electric_violet',
    isUnlocked: (s) => s.vipRole === 'owner' || s.mvpsWon >= 10,
  },
  {
    id: 'flawless_form',
    title: 'Flawless Form',
    criteria: 'Record a 10.0 match rating performance once',
    rewardTitle: 'Perfectionist',
    isUnlocked: (s) => s.vipRole === 'owner' || s.tenRatingsCount >= 1,
  },
  {
    id: 'untouchable',
    title: 'Untouchable',
    criteria: 'Record 10.0 match rating performances 10 times',
    rewardTitle: 'GOAT Status',
    rewardRingId: 'prismatic_apex',
    isUnlocked: (s) => s.vipRole === 'owner' || s.tenRatingsCount >= 10,
  },
];

export function computeProgressionStats(
  tournaments: Tournament[],
  userCreatedAt: string | undefined,
  vipRole: string | null
): PlayerProgressionStats {
  let matchesScored = 0;
  let tournamentsWon = 0;
  let mvpsWon = 0;
  let tenRatingsCount = 0;

  for (const t of tournaments) {
    const finalRound = Math.log2(t.size);
    for (const m of t.matches) {
      if (m.winnerId) {
        matchesScored += 1;
        if (m.round === finalRound) {
          tournamentsWon += 1;
        }
      }
      if (m.mvpName && m.mvpName.trim() !== '') {
        mvpsWon += 1;
      }
      const numericVal = parseFloat(m.mvpStatValue);
      if (!Number.isNaN(numericVal) && numericVal >= 10) {
        tenRatingsCount += 1;
      }
    }
  }

  const tournamentsJoined = tournaments.filter(
    (t) => t.isPublic && t.participants.some((p) => Boolean(p.userId))
  ).length;

  const signupTime = userCreatedAt ? new Date(userCreatedAt).getTime() : Date.now();
  const v23Cutoff = new Date('2027-01-01T00:00:00Z').getTime();

  return {
    tournamentsCreated: tournaments.length,
    tournamentsJoined,
    matchesScored,
    tournamentsWon,
    mvpsWon,
    tenRatingsCount,
    isOgTester: signupTime < v23Cutoff,
    vipRole,
  };
}
