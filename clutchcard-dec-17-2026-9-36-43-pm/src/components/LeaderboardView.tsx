import React, { useMemo } from 'react';
import { Award, Share2, Trophy } from 'lucide-react';
import { Tournament } from '../types';
import { computeLeaderboard, extractMvpHighlights } from '../utils/tournament';

interface LeaderboardViewProps {
  tournament: Tournament;
  onOpenCard: (matchId: string) => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  tournament,
  onOpenCard,
}) => {
  const standings = useMemo(() => computeLeaderboard(tournament), [tournament]);
  const mvpHighlights = useMemo(() => extractMvpHighlights(tournament), [tournament]);

  const totalMatchesPlayed = tournament.matches.filter((m) => Boolean(m.winnerId)).length;
  const topRated = standings.find((s) => s.rating !== null) ?? null;

  return (
    <section className="space-y-8">
      {/* Header & Summary Strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <p className="text-xs text-zinc-400 mb-1">
            {tournament.game} · {tournament.statLabel} · {totalMatchesPlayed} Matches Scored
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-wide text-white">
            Leaderboard &amp; Ratings
          </h1>
        </div>

        <p className="text-xs text-zinc-400 max-w-sm">
          Match Rating (0–10) combines win ratio, average score margin, and match MVP awards.
        </p>
      </div>

      {/* Top 3 Quick Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-[#101319] border border-white/[0.08]">
          <p className="text-xs text-zinc-400">Highest Match Rating</p>
          <div className="flex items-baseline justify-between gap-2 mt-1.5">
            <p className="text-base font-bold text-white truncate">
              {topRated ? topRated.participant.name : 'Pending Matches'}
            </p>
            <span className="font-display text-3xl font-extrabold text-[#00E5FF] tabular-nums">
              {topRated?.rating !== null && topRated?.rating !== undefined
                ? topRated.rating.toFixed(1)
                : '—'}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#101319] border border-white/[0.08]">
          <p className="text-xs text-zinc-400">Top {tournament.statLabel} Performance</p>
          <div className="flex items-baseline justify-between gap-2 mt-1.5">
            <p className="text-base font-bold text-white truncate">
              {mvpHighlights[0] ? mvpHighlights[0].name : 'No MVPs Yet'}
            </p>
            <span className="font-display text-3xl font-extrabold text-[#00E5FF] tabular-nums">
              {mvpHighlights[0] ? mvpHighlights[0].statValue : '—'}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#101319] border border-white/[0.08]">
          <p className="text-xs text-zinc-400">Entrants Remaining</p>
          <div className="flex items-baseline justify-between gap-2 mt-1.5">
            <p className="text-base font-bold text-white">Active Bracket</p>
            <span className="font-display text-3xl font-extrabold text-white tabular-nums">
              {standings.filter((s) => !s.isEliminated).length}/{tournament.size}
            </span>
          </div>
        </div>
      </div>

      {/* Main Standings Table */}
      <div className="rounded-2xl bg-[#101319] border border-white/[0.08] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-zinc-400">
                <th className="py-3.5 pl-5 pr-3 w-14">Rank</th>
                <th className="py-3.5 px-3">Player / Team</th>
                <th className="py-3.5 px-3 text-right">W</th>
                <th className="py-3.5 px-3 text-right">L</th>
                <th className="py-3.5 px-3 text-right">MVPs</th>
                <th className="py-3.5 px-3 text-right hidden sm:table-cell">Diff</th>
                <th className="py-3.5 pl-3 pr-5 text-right">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {standings.map((entry, idx) => {
                const statusText = entry.isChampion
                  ? 'Champion'
                  : entry.isEliminated
                  ? 'Eliminated'
                  : 'In Contention';

                return (
                  <tr
                    key={entry.participant.id}
                    className="hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="py-3.5 pl-5 pr-3 font-mono text-xs text-zinc-500 tabular-nums">
                      #{idx + 1}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {entry.isChampion && (
                          <Trophy className="w-4 h-4 text-[#00E5FF] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate max-w-[160px] sm:max-w-xs">
                            {entry.participant.name}
                          </p>
                          <p
                            className={`text-[11px] ${
                              entry.isChampion
                                ? 'text-[#00E5FF] font-medium'
                                : entry.isEliminated
                                ? 'text-zinc-500'
                                : 'text-zinc-400'
                            }`}
                          >
                            Seed {entry.participant.seed} · {statusText}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-zinc-100 tabular-nums">
                      {entry.wins}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-zinc-400 tabular-nums">
                      {entry.losses}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-zinc-200 tabular-nums">
                      {entry.mvpCount}
                    </td>
                    <td
                      className={`py-3.5 px-3 text-right font-mono tabular-nums hidden sm:table-cell ${
                        entry.differential > 0
                          ? 'text-emerald-400'
                          : entry.differential < 0
                          ? 'text-rose-400'
                          : 'text-zinc-500'
                      }`}
                    >
                      {entry.differential > 0 ? `+${entry.differential}` : entry.differential}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right">
                      <span
                        className={`font-mono text-sm font-bold tabular-nums ${
                          entry.rating !== null && entry.rating >= 8.0
                            ? 'text-[#00E5FF]'
                            : entry.rating !== null
                            ? 'text-white'
                            : 'text-zinc-600'
                        }`}
                      >
                        {entry.rating !== null ? entry.rating.toFixed(1) : '—'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Match MVP Leaders */}
      {mvpHighlights.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-display text-2xl font-bold tracking-wide text-white">
            Match MVP Log
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {mvpHighlights.map((item) => (
              <button
                key={item.matchId}
                type="button"
                onClick={() => onOpenCard(item.matchId)}
                className="p-4 rounded-xl bg-[#101319] border border-white/[0.08] hover:border-[#00E5FF]/50 text-left flex items-center justify-between gap-3 transition-colors group"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                    <Award className="w-3.5 h-3.5 text-[#00E5FF] shrink-0" />
                    <span className="truncate">{item.roundLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{item.teamName}</span>
                  </div>
                  <p className="text-base font-bold text-white truncate mt-1">{item.name}</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-right">
                    <p className="font-display text-2xl font-extrabold text-[#00E5FF] leading-none tabular-nums">
                      {item.statValue}
                    </p>
                    <p className="text-[10px] text-zinc-400 uppercase mt-0.5">
                      {tournament.statLabel}
                    </p>
                  </div>
                  <Share2 className="w-4 h-4 text-zinc-500 group-hover:text-[#00E5FF] transition-colors" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
