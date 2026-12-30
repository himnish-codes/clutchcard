import React, { useState } from 'react';
import { ChevronRight, Globe, Plus, Trash2, Trophy } from 'lucide-react';
import { Tournament } from '../types';
import { PublicLobbiesView } from './PublicLobbiesView';

interface TournamentsListViewProps {
  tournaments: Tournament[];
  currentUserId?: string | null;
  onOpenTournament: (id: string) => void;
  onDeleteTournament: (id: string) => void;
  onCreateTournament: () => void;
  onJoinedPublicTournament?: (tournament: Tournament) => void;
}

export const TournamentsListView: React.FC<TournamentsListViewProps> = ({
  tournaments,
  currentUserId = null,
  onOpenTournament,
  onDeleteTournament,
  onCreateTournament,
  onJoinedPublicTournament,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [listMode, setListMode] = useState<'mine' | 'public'>('mine');

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-wide text-white">
            Tournaments
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            {listMode === 'mine'
              ? 'Open a saved bracket to score matches and export MVP cards.'
              : 'Browse public online lobbies, search by Join Code, and claim an open slot.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* My Brackets vs Open Lobbies Switcher */}
          <div className="flex p-1 rounded-xl bg-[#101319] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setListMode('mine')}
              className={
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ' +
                (listMode === 'mine' ? 'bg-[#00E5FF] text-[#08090C]' : 'text-zinc-400 hover:text-white')
              }
            >
              My Brackets
            </button>
            <button
              type="button"
              onClick={() => setListMode('public')}
              className={
                'px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ' +
                (listMode === 'public'
                  ? 'bg-[#00E5FF] text-[#08090C]'
                  : 'text-zinc-400 hover:text-white')
              }
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Open Lobbies</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onCreateTournament}
            className="min-h-[42px] px-4 rounded-xl bg-[#00E5FF] text-[#08090C] text-xs font-bold hover:bg-[#33ECFF] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>New Tournament</span>
          </button>
        </div>
      </div>

      {listMode === 'public' ? (
        <PublicLobbiesView
          currentUserId={currentUserId}
          onJoinedTournament={(joined) => {
            if (onJoinedPublicTournament) onJoinedPublicTournament(joined);
          }}
        />
      ) : tournaments.length === 0 ? (
        <div className="py-16 px-6 text-center rounded-2xl bg-[#101319] border border-white/[0.08]">
          <div className="w-12 h-12 rounded-2xl bg-[#00E5FF]/10 border border-[#00E5FF]/25 text-[#00E5FF] flex items-center justify-center mx-auto mb-4">
            <Trophy className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-bold text-white">No tournaments yet</h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto mt-1.5 mb-6">
            Create a 4, 8, or 16-entrant bracket to track scores, MVPs, and shareable match cards.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onCreateTournament}
              className="min-h-[44px] px-5 rounded-xl bg-[#00E5FF] text-[#08090C] text-sm font-bold hover:bg-[#33ECFF] transition-colors"
            >
              Create Tournament
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tournaments.map((trn) => {
            const totalMatches = trn.matches.length;
            const completedMatches = trn.matches.filter((m) => Boolean(m.winnerId)).length;
            const finalRound = Math.log2(trn.size) - 1;
            const finalMatch = trn.matches.find((m) => m.round === finalRound);
            const champion = finalMatch?.winnerId
              ? trn.participants.find((p) => p.id === finalMatch.winnerId)
              : null;
            const isConfirming = confirmDeleteId === trn.id;

            return (
              <div
                key={trn.id}
                className="rounded-2xl bg-[#101319] border border-white/[0.08] hover:border-[#00E5FF]/40 transition-colors flex flex-col justify-between p-5 gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                    <span className="font-semibold text-[#00E5FF] truncate">{trn.game}</span>
                    <span className="font-mono tabular-nums shrink-0">
                      {trn.lobbyCode ? trn.lobbyCode + ' · ' : ''}
                      {completedMatches}/{totalMatches} Matches
                    </span>
                  </div>

                  <h2 className="font-display text-2xl font-bold tracking-wide text-white leading-tight truncate">
                    {trn.name}
                  </h2>

                  <p className="text-xs text-zinc-400">
                    {trn.size} Entrants · Stat: {trn.statLabel}
                  </p>

                  {champion && (
                    <div className="pt-1 flex items-center gap-1.5 text-xs font-medium text-[#00E5FF]">
                      <Trophy className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Champion: {champion.name}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/[0.06]">
                  {isConfirming ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteTournament(trn.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[38px] px-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs font-semibold text-rose-400 hover:text-rose-300 transition-colors"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[38px] px-2.5 text-xs text-zinc-400 hover:text-white"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(trn.id)}
                      aria-label={'Delete ' + trn.name}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenTournament(trn.id)}
                    className="min-h-[40px] px-4 rounded-xl bg-white/[0.06] hover:bg-[#00E5FF] text-white hover:text-[#08090C] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <span>Open Bracket</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
