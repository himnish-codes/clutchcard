import React, { useMemo, useState } from 'react';
import { Award, ChevronRight, Share2, Trophy } from 'lucide-react';
import { Match, Participant, Tournament } from '../types';
import { getMatchCode, getRoundLabel, getTotalRounds } from '../utils/tournament';

interface BracketViewProps {
  tournament: Tournament;
  onSelectMatch: (match: Match) => void;
  onOpenCard: (matchId: string) => void;
}

const BASE_SLOT_HEIGHT = 124; // px per Round 0 match slot
const CARD_HEIGHT = 96; // px
const COL_WIDTH = 264; // px
const CONNECTOR_WIDTH = 44; // px

export const BracketView: React.FC<BracketViewProps> = ({
  tournament,
  onSelectMatch,
  onOpenCard,
}) => {
  const totalRounds = getTotalRounds(tournament.size);
  const [mobileRound, setMobileRound] = useState<number>(() => {
    // Default mobile round to the earliest round that still has playable incomplete matches
    const playable = tournament.matches.find(
      (m) => m.participantAId && m.participantBId && !m.winnerId
    );
    return playable ? playable.round : totalRounds - 1;
  });

  const participantsById = useMemo(
    () => new Map<string, Participant>(tournament.participants.map((p) => [p.id, p])),
    [tournament.participants]
  );

  const rounds = useMemo(() => {
    return Array.from({ length: totalRounds }, (_, r) =>
      tournament.matches
        .filter((m) => m.round === r)
        .sort((a, b) => a.matchIndex - b.matchIndex)
    );
  }, [tournament.matches, totalRounds]);

  const finalMatch = rounds[totalRounds - 1]?.[0];
  const champion = finalMatch?.winnerId ? participantsById.get(finalMatch.winnerId) : null;
  const completedCount = tournament.matches.filter((m) => Boolean(m.winnerId)).length;
  const totalMatches = tournament.matches.length;

  const renderMatchCard = (match: Match, compact = false) => {
    const pA = match.participantAId ? participantsById.get(match.participantAId) ?? null : null;
    const pB = match.participantBId ? participantsById.get(match.participantBId) ?? null : null;
    const isPlayable = Boolean(pA && pB);
    const isComplete = Boolean(match.winnerId);
    const code = getMatchCode(match.round, match.matchIndex, totalRounds);

    return (
      <div
        key={match.id}
        style={compact ? undefined : { height: `${CARD_HEIGHT}px` }}
        className={`group relative rounded-xl border transition-all ${
          isComplete
            ? 'bg-[#101319] border-white/10 hover:border-[#00E5FF]/50'
            : isPlayable
            ? 'bg-[#131822] border-[#00E5FF]/35 hover:border-[#00E5FF]'
            : 'bg-[#0C0E13] border-white/[0.06]'
        }`}
      >
        <button
          type="button"
          disabled={!isPlayable}
          onClick={() => isPlayable && onSelectMatch(match)}
          className={`w-full h-full text-left flex flex-col justify-between p-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-[#00E5FF] ${
            isPlayable ? 'cursor-pointer' : 'cursor-default'
          }`}
        >
          {/* Top micro row */}
          <div className="flex items-center justify-between gap-2 text-[11px] leading-none mb-1.5">
            <span className="font-mono text-zinc-500">{code}</span>
            {isComplete && match.mvpName ? (
              <span className="inline-flex items-center gap-1 text-[#00E5FF] truncate max-w-[155px]">
                <Award className="w-3 h-3 shrink-0" />
                <span className="truncate font-medium">
                  {match.mvpName}
                  {match.mvpStatValue ? ` · ${match.mvpStatValue}` : ''}
                </span>
              </span>
            ) : isPlayable ? (
              <span className="text-[#00E5FF] font-medium">Tap to score</span>
            ) : (
              <span className="text-zinc-600">Pending</span>
            )}
          </div>

          {/* Participant Rows */}
          <div className="space-y-1">
            {[
              { p: pA, score: match.scoreA },
              { p: pB, score: match.scoreB },
            ].map((slot, idx) => {
              const isWinner = Boolean(slot.p && match.winnerId === slot.p.id);
              const isLoser = Boolean(isComplete && slot.p && match.winnerId !== slot.p.id);
              return (
                <div
                  key={idx}
                  className={`flex items-center justify-between gap-2 px-2 py-1 rounded-lg ${
                    isWinner
                      ? 'bg-[#00E5FF]/12 text-white'
                      : isLoser
                      ? 'text-zinc-500'
                      : 'text-zinc-200'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[10px] text-zinc-500 w-4 shrink-0 tabular-nums">
                      {slot.p ? `${slot.p.seed}` : '—'}
                    </span>
                    <span
                      className={`text-xs truncate ${
                        isWinner ? 'font-bold text-white' : slot.p ? 'font-medium' : 'text-zinc-600'
                      }`}
                    >
                      {slot.p ? slot.p.name : 'TBD'}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-xs tabular-nums shrink-0 ${
                      isWinner ? 'font-bold text-[#00E5FF]' : 'text-zinc-400'
                    }`}
                  >
                    {isComplete && slot.score !== null ? slot.score : '–'}
                  </span>
                </div>
              );
            })}
          </div>
        </button>

        {/* Quick Share Card Icon on completed match */}
        {isComplete && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenCard(match.id);
            }}
            title="Open Match MVP Card"
            aria-label={`Open MVP card for match ${code}`}
            className="absolute -top-2.5 -right-2.5 min-h-[32px] min-w-[32px] px-2 rounded-lg bg-[#171B24] border border-white/15 text-zinc-300 hover:text-[#00E5FF] hover:border-[#00E5FF]/60 shadow-md flex items-center gap-1 text-[11px] font-medium transition-colors opacity-100 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100"
          >
            <Share2 className="w-3 h-3" />
            <span className="md:hidden lg:inline">Card</span>
          </button>
        )}
      </div>
    );
  };

  const treeTotalHeight = tournament.size / 2 * BASE_SLOT_HEIGHT;

  return (
    <section className="space-y-6">
      {/* Tournament Overview Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 mb-1.5">
            <span className="text-[#00E5FF] font-semibold">{tournament.game}</span>
            <span aria-hidden="true">·</span>
            <span>{tournament.size}-Team Single Elimination</span>
            <span aria-hidden="true">·</span>
            <span>Stat: {tournament.statLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {completedCount}/{totalMatches} Matches Complete
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-wide text-white text-balance">
            {tournament.name}
          </h1>
        </div>

        {champion && (
          <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#00E5FF]/10 border border-[#00E5FF]/35 shrink-0">
            <Trophy className="w-5 h-5 text-[#00E5FF] shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#00E5FF]">Tournament Champion</p>
              <p className="text-sm font-bold text-white truncate">{champion.name}</p>
            </div>
            {finalMatch && (
              <button
                type="button"
                onClick={() => onOpenCard(finalMatch.id)}
                className="ml-2 px-3 py-1.5 rounded-lg bg-[#00E5FF] text-[#08090C] text-xs font-bold hover:bg-[#33ECFF] transition-colors whitespace-nowrap shrink-0"
              >
                Final Card
              </button>
            )}
          </div>
        )}
      </div>

      {/* Mobile Round Switcher + List (< md) */}
      <div className="md:hidden space-y-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {rounds.map((_, rIdx) => {
            const label = getRoundLabel(rIdx, totalRounds);
            const active = mobileRound === rIdx;
            return (
              <button
                key={rIdx}
                type="button"
                onClick={() => setMobileRound(rIdx)}
                className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#00E5FF] text-[#08090C]'
                    : 'bg-[#101319] border border-white/[0.08] text-zinc-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="space-y-3">
          {rounds[mobileRound]?.map((match) => (
            <div key={match.id}>{renderMatchCard(match, true)}</div>
          ))}
        </div>

        {mobileRound + 1 < totalRounds && (
          <button
            type="button"
            onClick={() => setMobileRound((r) => Math.min(totalRounds - 1, r + 1))}
            className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#101319] text-xs font-medium text-zinc-300 flex items-center justify-center gap-1.5"
          >
            <span>Next: {getRoundLabel(mobileRound + 1, totalRounds)}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Desktop Full Interactive Bracket Tree (md+) */}
      <div className="hidden md:block overflow-x-auto pb-4">
        <div className="inline-flex flex-col min-w-full">
          {/* Round Column Headers */}
          <div className="flex items-center mb-4">
            {rounds.map((_, rIdx) => (
              <React.Fragment key={rIdx}>
                <div
                  style={{ width: `${COL_WIDTH}px` }}
                  className="shrink-0 flex items-center justify-between px-1"
                >
                  <span className="text-xs font-semibold tracking-wide text-zinc-300">
                    {getRoundLabel(rIdx, totalRounds)}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                    {rounds[rIdx].length} {rounds[rIdx].length === 1 ? 'Match' : 'Matches'}
                  </span>
                </div>
                {rIdx < totalRounds - 1 && (
                  <div style={{ width: `${CONNECTOR_WIDTH}px` }} className="shrink-0" />
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Bracket Grid with Geometric SVG Connectors */}
          <div className="flex items-start" style={{ height: `${treeTotalHeight}px` }}>
            {rounds.map((roundMatches, rIdx) => {
              const slotHeight = BASE_SLOT_HEIGHT * Math.pow(2, rIdx);

              return (
                <React.Fragment key={rIdx}>
                  {/* Matches Column */}
                  <div style={{ width: `${COL_WIDTH}px` }} className="shrink-0 flex flex-col">
                    {roundMatches.map((match) => (
                      <div
                        key={match.id}
                        style={{ height: `${slotHeight}px` }}
                        className="flex flex-col justify-center"
                      >
                        {renderMatchCard(match)}
                      </div>
                    ))}
                  </div>

                  {/* SVG Connector Column between Round r and r+1 */}
                  {rIdx < totalRounds - 1 && (
                    <svg
                      width={CONNECTOR_WIDTH}
                      height={treeTotalHeight}
                      className="shrink-0 overflow-visible"
                      aria-hidden="true"
                    >
                      {Array.from({ length: roundMatches.length / 2 }, (_, pairIdx) => {
                        const topMatch = roundMatches[pairIdx * 2];
                        const botMatch = roundMatches[pairIdx * 2 + 1];

                        const yTop = (pairIdx * 2 + 0.5) * slotHeight;
                        const yBot = (pairIdx * 2 + 1.5) * slotHeight;
                        const yMid = (yTop + yBot) / 2;
                        const midX = CONNECTOR_WIDTH / 2;

                        const topDone = Boolean(topMatch?.winnerId);
                        const botDone = Boolean(botMatch?.winnerId);
                        const anyDone = topDone || botDone;

                        return (
                          <g key={pairIdx} fill="none" strokeWidth={1.5}>
                            {/* Top feeder horizontal + vertical to mid */}
                            <path
                              d={`M 0 ${yTop} H ${midX} V ${yMid}`}
                              stroke={topDone ? '#00E5FF' : 'rgba(255,255,255,0.12)'}
                              strokeOpacity={topDone ? 0.65 : 1}
                            />
                            {/* Bottom feeder horizontal + vertical to mid */}
                            <path
                              d={`M 0 ${yBot} H ${midX} V ${yMid}`}
                              stroke={botDone ? '#00E5FF' : 'rgba(255,255,255,0.12)'}
                              strokeOpacity={botDone ? 0.65 : 1}
                            />
                            {/* Combined exit line into next round match */}
                            <path
                              d={`M ${midX} ${yMid} H ${CONNECTOR_WIDTH}`}
                              stroke={anyDone ? '#00E5FF' : 'rgba(255,255,255,0.12)'}
                              strokeOpacity={anyDone ? 0.65 : 1}
                            />
                          </g>
                        );
                      })}
                    </svg>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
