export type BracketSize = 4 | 8 | 16;

export interface Participant {
  id: string;
  name: string;
  seed: number;
  userId?: string;
}

export interface Match {
  id: string;
  round: number;
  matchIndex: number;
  participantAId: string | null;
  participantBId: string | null;
  scoreA: number | null;
  scoreB: number | null;
  winnerId: string | null;
  mvpName: string;
  mvpStatValue: string;
  mvpParticipantId: string | null;
  updatedAt?: number;
}

export interface Tournament {
  id: string;
  name: string;
  game: string;
  statLabel: string;
  size: BracketSize;
  participants: Participant[];
  matches: Match[];
  createdAt: number;
  updatedAt: number;
  isPublic?: boolean;
  lobbyCode?: string;
  hostName?: string;
  hostUserId?: string;
}

export interface LeaderboardEntry {
  participant: Participant;
  wins: number;
  losses: number;
  matchesPlayed: number;
  mvpCount: number;
  pointsFor: number;
  pointsAgainst: number;
  differential: number;
  rating: number | null;
  isChampion: boolean;
  isEliminated: boolean;
}

export interface MvpHighlight {
  name: string;
  teamName: string;
  statValue: string;
  numericStat: number;
  roundLabel: string;
  matchId: string;
}

export type CardAspect = 'post' | 'story';
export type MainNavTab = 'home' | 'tournaments' | 'leaderboard' | 'profile';
export type ActiveTab = 'bracket' | 'card' | 'leaderboard';
