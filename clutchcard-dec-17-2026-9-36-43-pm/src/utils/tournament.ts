import {
  BracketSize,
  LeaderboardEntry,
  Match,
  MvpHighlight,
  Participant,
  Tournament,
} from '../types';

export function createId(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export function getTotalRounds(size: BracketSize): number {
  return Math.log2(size);
}

export function getRoundLabel(round: number, totalRounds: number): string {
  const remaining = totalRounds - round;
  if (remaining === 1) return 'Grand Final';
  if (remaining === 2) return 'Semifinals';
  if (remaining === 3) return 'Quarterfinals';
  return `Round ${round + 1}`;
}

export function getMatchCode(round: number, matchIndex: number, totalRounds: number): string {
  const remaining = totalRounds - round;
  if (remaining === 1) return 'GF';
  if (remaining === 2) return `SF${matchIndex + 1}`;
  if (remaining === 3) return `QF${matchIndex + 1}`;
  return `R${round + 1}M${matchIndex + 1}`;
}

export function createTournamentRecord(params: {
  name: string;
  game: string;
  statLabel: string;
  size: BracketSize;
  participantNames: string[];
}): Tournament {
  const now = Date.now();
  const participants: Participant[] = params.participantNames
    .slice(0, params.size)
    .map((rawName, idx) => ({
      id: createId('p'),
      name: rawName.trim() || `Team ${idx + 1}`,
      seed: idx + 1,
    }));

  const totalRounds = getTotalRounds(params.size);
  const matches: Match[] = [];

  for (let round = 0; round < totalRounds; round++) {
    const matchCount = params.size / Math.pow(2, round + 1);
    for (let matchIndex = 0; matchIndex < matchCount; matchIndex++) {
      const participantAId = round === 0 ? participants[matchIndex * 2]?.id ?? null : null;
      const participantBId = round === 0 ? participants[matchIndex * 2 + 1]?.id ?? null : null;

      matches.push({
        id: `r${round}_m${matchIndex}`,
        round,
        matchIndex,
        participantAId,
        participantBId,
        scoreA: null,
        scoreB: null,
        winnerId: null,
        mvpName: '',
        mvpStatValue: '',
        mvpParticipantId: null,
      });
    }
  }

  return {
    id: createId('trn'),
    name: params.name.trim(),
    game: params.game.trim(),
    statLabel: params.statLabel.trim(),
    size: params.size,
    participants,
    matches,
    createdAt: now,
    updatedAt: now,
  };
}

function clearDownstreamFrom(matches: Match[], round: number, matchIndex: number, totalRounds: number) {
  let currRound = round;
  let currIdx = matchIndex;

  while (currRound + 1 < totalRounds) {
    const nextRound = currRound + 1;
    const nextIdx = Math.floor(currIdx / 2);
    const isSlotA = currIdx % 2 === 0;

    const target = matches.find((m) => m.round === nextRound && m.matchIndex === nextIdx);
    if (!target) break;

    const currMatch = matches.find((m) => m.round === currRound && m.matchIndex === currIdx);
    const nextParticipantId = currMatch?.winnerId ?? null;

    const previousSlotId = isSlotA ? target.participantAId : target.participantBId;
    if (isSlotA) {
      target.participantAId = nextParticipantId;
    } else {
      target.participantBId = nextParticipantId;
    }

    // If the advancing participant changed, reset downstream result so bracket stays consistent
    if (previousSlotId !== nextParticipantId) {
      target.scoreA = null;
      target.scoreB = null;
      target.winnerId = null;
      target.mvpName = '';
      target.mvpStatValue = '';
      target.mvpParticipantId = null;
    }

    currRound = nextRound;
    currIdx = nextIdx;
  }
}

export function updateMatchResult(
  tournament: Tournament,
  matchId: string,
  payload: {
    scoreA: number;
    scoreB: number;
    winnerId: string;
    mvpName: string;
    mvpStatValue: string;
    mvpParticipantId: string | null;
  }
): Tournament {
  const totalRounds = getTotalRounds(tournament.size);
  const nextMatches = tournament.matches.map((m) => ({ ...m }));
  const target = nextMatches.find((m) => m.id === matchId);

  if (!target) return tournament;

  const previousWinnerId = target.winnerId;

  target.scoreA = payload.scoreA;
  target.scoreB = payload.scoreB;
  target.winnerId = payload.winnerId;
  target.mvpName = payload.mvpName.trim();
  target.mvpStatValue = payload.mvpStatValue.trim();
  target.mvpParticipantId = payload.mvpParticipantId;
  target.updatedAt = Date.now();

  if (previousWinnerId !== payload.winnerId) {
    clearDownstreamFrom(nextMatches, target.round, target.matchIndex, totalRounds);
  } else if (target.round + 1 < totalRounds) {
    // Ensure winner is placed in next round slot
    const nextIdx = Math.floor(target.matchIndex / 2);
    const isSlotA = target.matchIndex % 2 === 0;
    const nextMatch = nextMatches.find((m) => m.round === target.round + 1 && m.matchIndex === nextIdx);
    if (nextMatch) {
      if (isSlotA) nextMatch.participantAId = payload.winnerId;
      else nextMatch.participantBId = payload.winnerId;
    }
  }

  return {
    ...tournament,
    matches: nextMatches,
    updatedAt: Date.now(),
  };
}

export function resetMatchResult(tournament: Tournament, matchId: string): Tournament {
  const totalRounds = getTotalRounds(tournament.size);
  const nextMatches = tournament.matches.map((m) => ({ ...m }));
  const target = nextMatches.find((m) => m.id === matchId);
  if (!target) return tournament;

  target.scoreA = null;
  target.scoreB = null;
  target.winnerId = null;
  target.mvpName = '';
  target.mvpStatValue = '';
  target.mvpParticipantId = null;
  target.updatedAt = Date.now();

  clearDownstreamFrom(nextMatches, target.round, target.matchIndex, totalRounds);

  return {
    ...tournament,
    matches: nextMatches,
    updatedAt: Date.now(),
  };
}

export function computeLeaderboard(tournament: Tournament): LeaderboardEntry[] {
  const totalRounds = getTotalRounds(tournament.size);
  const finalMatch = tournament.matches.find((m) => m.round === totalRounds - 1);
  const championId = finalMatch?.winnerId ?? null;

  const entries: LeaderboardEntry[] = tournament.participants.map((participant) => {
    let wins = 0;
    let losses = 0;
    let mvpCount = 0;
    let pointsFor = 0;
    let pointsAgainst = 0;
    let marginSum = 0;

    for (const match of tournament.matches) {
      if (!match.winnerId) continue;
      const isA = match.participantAId === participant.id;
      const isB = match.participantBId === participant.id;
      if (!isA && !isB) continue;

      const myScore = (isA ? match.scoreA : match.scoreB) ?? 0;
      const oppScore = (isA ? match.scoreB : match.scoreA) ?? 0;

      pointsFor += myScore;
      pointsAgainst += oppScore;

      const denom = Math.max(myScore, oppScore, 1);
      marginSum += (myScore - oppScore) / denom;

      if (match.winnerId === participant.id) {
        wins += 1;
      } else {
        losses += 1;
      }

      const nameMatches =
        match.mvpName.trim().toLowerCase() === participant.name.trim().toLowerCase();
      if (match.mvpParticipantId === participant.id || (!match.mvpParticipantId && nameMatches)) {
        mvpCount += 1;
      }
    }

    const matchesPlayed = wins + losses;
    let rating: number | null = null;

    if (matchesPlayed > 0) {
      const winRateScore = (wins / matchesPlayed) * 2.5;
      const avgMarginScore = (marginSum / matchesPlayed) * 1.2;
      const mvpBonus = Math.min(1.3, (mvpCount / matchesPlayed) * 1.0 + (mvpCount > 0 ? 0.3 : 0));
      const raw = 5.5 + winRateScore + avgMarginScore + mvpBonus;
      rating = Math.round(Math.max(1.0, Math.min(10.0, raw)) * 10) / 10;
    }

    return {
      participant,
      wins,
      losses,
      matchesPlayed,
      mvpCount,
      pointsFor,
      pointsAgainst,
      differential: pointsFor - pointsAgainst,
      rating,
      isChampion: championId === participant.id,
      isEliminated: losses > 0,
    };
  });

  return entries.sort((a, b) => {
    if (a.isChampion !== b.isChampion) return a.isChampion ? -1 : 1;
    if (b.wins !== a.wins) return b.wins - a.wins;
    const rA = a.rating ?? -1;
    const rB = b.rating ?? -1;
    if (rB !== rA) return rB - rA;
    if (b.mvpCount !== a.mvpCount) return b.mvpCount - a.mvpCount;
    if (b.differential !== a.differential) return b.differential - a.differential;
    return a.participant.seed - b.participant.seed;
  });
}

export function extractMvpHighlights(tournament: Tournament): MvpHighlight[] {
  const totalRounds = getTotalRounds(tournament.size);
  const byId = new Map(tournament.participants.map((p) => [p.id, p]));

  return tournament.matches
    .filter((m) => Boolean(m.winnerId && m.mvpName.trim()))
    .map((m) => {
      const team =
        (m.mvpParticipantId ? byId.get(m.mvpParticipantId) : null) ??
        (m.winnerId ? byId.get(m.winnerId) : null);
      const numericMatch = m.mvpStatValue.match(/-?\d+(\.\d+)?/);
      const numericStat = numericMatch ? parseFloat(numericMatch[0]) : 0;

      return {
        name: m.mvpName,
        teamName: team?.name ?? 'Squad',
        statValue: m.mvpStatValue || '—',
        numericStat,
        roundLabel: getRoundLabel(m.round, totalRounds),
        matchId: m.id,
      };
    })
    .sort((a, b) => b.numericStat - a.numericStat);
}

export function createStarterTournament(): Tournament {
  let trn = createTournamentRecord({
    name: 'Neon Circuit Invitational',
    game: 'Valorant',
    statLabel: 'Kills',
    size: 8,
    participantNames: [
      'Apex Syndicate',
      'Kuro Gaming',
      'Vanguard Five',
      'Orbit Zero',
      'Pulse Esports',
      'Nova Phantoms',
      'Ironclad',
      'Volt Esports',
    ],
  });

  const p = trn.participants;

  // Quarterfinals
  trn = updateMatchResult(trn, 'r0_m0', {
    scoreA: 13,
    scoreB: 7,
    winnerId: p[0].id,
    mvpName: 'Kaze',
    mvpStatValue: '26',
    mvpParticipantId: p[0].id,
  });

  trn = updateMatchResult(trn, 'r0_m1', {
    scoreA: 11,
    scoreB: 13,
    winnerId: p[3].id,
    mvpName: 'Riven',
    mvpStatValue: '24',
    mvpParticipantId: p[3].id,
  });

  trn = updateMatchResult(trn, 'r0_m2', {
    scoreA: 13,
    scoreB: 9,
    winnerId: p[4].id,
    mvpName: 'Zeph',
    mvpStatValue: '22',
    mvpParticipantId: p[4].id,
  });

  trn = updateMatchResult(trn, 'r0_m3', {
    scoreA: 8,
    scoreB: 13,
    winnerId: p[7].id,
    mvpName: 'Sora',
    mvpStatValue: '25',
    mvpParticipantId: p[7].id,
  });

  // Semifinal 1 completed, Semifinal 2 ready to play or completed so Grand Final is ready!
  trn = updateMatchResult(trn, 'r1_m0', {
    scoreA: 13,
    scoreB: 10,
    winnerId: p[0].id,
    mvpName: 'Kaze',
    mvpStatValue: '29',
    mvpParticipantId: p[0].id,
  });

  trn = updateMatchResult(trn, 'r1_m1', {
    scoreA: 9,
    scoreB: 13,
    winnerId: p[7].id,
    mvpName: 'Sora',
    mvpStatValue: '27',
    mvpParticipantId: p[7].id,
  });

  return trn;
}
