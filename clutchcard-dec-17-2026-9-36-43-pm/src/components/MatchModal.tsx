import React, { useEffect, useState } from 'react';
import { Award, Check, Minus, Plus, RotateCcw, Share2, X } from 'lucide-react';
import { Match, Participant } from '../types';
import { getMatchCode, getRoundLabel } from '../utils/tournament';

interface MatchModalProps {
  match: Match | null;
  totalRounds: number;
  statLabel: string;
  participantA: Participant | null;
  participantB: Participant | null;
  onClose: () => void;
  onSave: (
    matchId: string,
    payload: {
      scoreA: number;
      scoreB: number;
      winnerId: string;
      mvpName: string;
      mvpStatValue: string;
      mvpParticipantId: string | null;
    }
  ) => void;
  onReset: (matchId: string) => void;
  onOpenCard: (matchId: string) => void;
}

export const MatchModal: React.FC<MatchModalProps> = ({
  match,
  totalRounds,
  statLabel,
  participantA,
  participantB,
  onClose,
  onSave,
  onReset,
  onOpenCard,
}) => {
  const [scoreA, setScoreA] = useState<number>(0);
  const [scoreB, setScoreB] = useState<number>(0);
  const [winnerId, setWinnerId] = useState<string | null>(null);
  const [mvpName, setMvpName] = useState<string>('');
  const [mvpStatValue, setMvpStatValue] = useState<string>('');
  const [mvpParticipantId, setMvpParticipantId] = useState<string | null>(null);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!match) return;
    setScoreA(match.scoreA ?? 0);
    setScoreB(match.scoreB ?? 0);
    setWinnerId(match.winnerId);
    setMvpName(match.mvpName ?? '');
    setMvpStatValue(match.mvpStatValue ?? '');
    setMvpParticipantId(match.mvpParticipantId ?? match.winnerId ?? null);
    setError('');
  }, [match]);

  if (!match || !participantA || !participantB) return null;

  const roundLabel = getRoundLabel(match.round, totalRounds);
  const matchCode = getMatchCode(match.round, match.matchIndex, totalRounds);

  const handleScoreChange = (side: 'A' | 'B', nextValue: number) => {
    const safeVal = Math.max(0, Number.isFinite(nextValue) ? nextValue : 0);
    const nextA = side === 'A' ? safeVal : scoreA;
    const nextB = side === 'B' ? safeVal : scoreB;

    if (side === 'A') setScoreA(safeVal);
    else setScoreB(safeVal);

    if (nextA > nextB) {
      setWinnerId(participantA.id);
      if (!mvpParticipantId) setMvpParticipantId(participantA.id);
    } else if (nextB > nextA) {
      setWinnerId(participantB.id);
      if (!mvpParticipantId) setMvpParticipantId(participantB.id);
    }
    setError('');
  };

  const handleQuickMvp = (participant: Participant) => {
    setMvpName(participant.name);
    setMvpParticipantId(participant.id);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!winnerId) {
      setError('Select the match winner to advance them to the next round.');
      return;
    }

    const resolvedTeamId = mvpParticipantId ?? winnerId;

    onSave(match.id, {
      scoreA,
      scoreB,
      winnerId,
      mvpName: mvpName.trim(),
      mvpStatValue: mvpStatValue.trim(),
      mvpParticipantId: resolvedTeamId,
    });
    onClose();
  };

  const handleSaveAndPreview = () => {
    if (!winnerId) {
      setError('Select the match winner before generating the MVP card.');
      return;
    }
    const resolvedTeamId = mvpParticipantId ?? winnerId;
    onSave(match.id, {
      scoreA,
      scoreB,
      winnerId,
      mvpName: mvpName.trim(),
      mvpStatValue: mvpStatValue.trim(),
      mvpParticipantId: resolvedTeamId,
    });
    onOpenCard(match.id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-modal-title"
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] flex flex-col bg-[#101319] border border-white/10 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden">
        <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-zinc-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-white/[0.08] shrink-0">
          <div>
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <span>{roundLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#00E5FF]">{matchCode}</span>
            </div>
            <h2
              id="match-modal-title"
              className="font-display text-2xl font-bold tracking-wide text-white mt-0.5"
            >
              Match Score &amp; MVP
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* Scores Grid */}
          <div className="grid grid-cols-2 gap-3">
            {/* Participant A */}
            <div
              className={`p-3.5 rounded-xl border transition-colors ${
                winnerId === participantA.id
                  ? 'bg-[#00E5FF]/[0.07] border-[#00E5FF]/50'
                  : 'bg-[#08090C] border-white/[0.08]'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-3">
                <span className="text-xs font-mono text-zinc-500">#{participantA.seed}</span>
                {winnerId === participantA.id && (
                  <span className="text-[11px] font-semibold text-[#00E5FF]">Winner</span>
                )}
              </div>
              <p className="text-sm font-semibold text-white truncate mb-3">{participantA.name}</p>
              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={() => handleScoreChange('A', scoreA - 1)}
                  aria-label={`Decrease ${participantA.name} score`}
                  className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg bg-[#171B24] border border-white/10 text-zinc-300 hover:text-white active:scale-95 transition-all"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={0}
                  value={scoreA}
                  onChange={(e) => handleScoreChange('A', parseInt(e.target.value, 10))}
                  aria-label={`${participantA.name} score`}
                  className="w-full h-11 text-center font-display text-3xl font-bold text-white bg-transparent focus:outline-none tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => handleScoreChange('A', scoreA + 1)}
                  aria-label={`Increase ${participantA.name} score`}
                  className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg bg-[#171B24] border border-white/10 text-zinc-300 hover:text-white active:scale-95 transition-all"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Participant B */}
            <div
              className={`p-3.5 rounded-xl border transition-colors ${
                winnerId === participantB.id
                  ? 'bg-[#00E5FF]/[0.07] border-[#00E5FF]/50'
                  : 'bg-[#08090C] border-white/[0.08]'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-3">
                <span className="text-xs font-mono text-zinc-500">#{participantB.seed}</span>
                {winnerId === participantB.id && (
                  <span className="text-[11px] font-semibold text-[#00E5FF]">Winner</span>
                )}
              </div>
              <p className="text-sm font-semibold text-white truncate mb-3">{participantB.name}</p>
              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={() => handleScoreChange('B', scoreB - 1)}
                  aria-label={`Decrease ${participantB.name} score`}
                  className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg bg-[#171B24] border border-white/10 text-zinc-300 hover:text-white active:scale-95 transition-all"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={0}
                  value={scoreB}
                  onChange={(e) => handleScoreChange('B', parseInt(e.target.value, 10))}
                  aria-label={`${participantB.name} score`}
                  className="w-full h-11 text-center font-display text-3xl font-bold text-white bg-transparent focus:outline-none tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => handleScoreChange('B', scoreB + 1)}
                  aria-label={`Increase ${participantB.name} score`}
                  className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg bg-[#171B24] border border-white/10 text-zinc-300 hover:text-white active:scale-95 transition-all"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Winner Selection */}
          <div>
            <span className="block text-xs font-medium text-zinc-300 mb-2">
              Match Winner (Auto-advances)
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              {[participantA, participantB].map((p) => {
                const selected = winnerId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setWinnerId(p.id);
                      if (!mvpParticipantId) setMvpParticipantId(p.id);
                      setError('');
                    }}
                    className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                      selected
                        ? 'bg-[#00E5FF] border-[#00E5FF] text-[#08090C] font-bold'
                        : 'bg-[#08090C] border-white/10 text-zinc-300 hover:text-white hover:border-white/25'
                    }`}
                  >
                    <span className="text-sm truncate">{p.name}</span>
                    {selected && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* MVP Section */}
          <div className="pt-2 border-t border-white/[0.08] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#00E5FF]" />
                <span className="text-sm font-semibold text-white">Match MVP</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleQuickMvp(participantA)}
                  className="px-2.5 py-1 text-xs rounded-lg bg-white/[0.04] border border-white/10 text-zinc-300 hover:text-white hover:border-[#00E5FF]/40 transition-colors max-w-[110px] truncate"
                >
                  {participantA.name}
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickMvp(participantB)}
                  className="px-2.5 py-1 text-xs rounded-lg bg-white/[0.04] border border-white/10 text-zinc-300 hover:text-white hover:border-[#00E5FF]/40 transition-colors max-w-[110px] truncate"
                >
                  {participantB.name}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="mvp-name" className="block text-xs font-medium text-zinc-400 mb-1.5">
                  MVP Player / Entrant Name
                </label>
                <input
                  id="mvp-name"
                  type="text"
                  value={mvpName}
                  onChange={(e) => setMvpName(e.target.value)}
                  placeholder="e.g. Kaze or Apex Syndicate"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#08090C] border border-white/10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#00E5FF] transition-colors"
                />
              </div>

              <div>
                <label htmlFor="mvp-stat" className="block text-xs font-medium text-zinc-400 mb-1.5">
                  {statLabel}
                </label>
                <input
                  id="mvp-stat"
                  type="text"
                  value={mvpStatValue}
                  onChange={(e) => setMvpStatValue(e.target.value)}
                  placeholder={`e.g. 24`}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#08090C] border border-white/10 text-sm font-mono text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#00E5FF] transition-colors tabular-nums"
                />
              </div>
            </div>

            {/* Credit MVP to Team/Entrant for Leaderboard tracking */}
            <div>
              <span className="block text-xs text-zinc-400 mb-1.5">
                Credit MVP Award to Entrant (Leaderboard)
              </span>
              <div className="grid grid-cols-2 gap-2">
                {[participantA, participantB].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setMvpParticipantId(p.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium truncate transition-colors ${
                      mvpParticipantId === p.id
                        ? 'bg-[#00E5FF]/15 border-[#00E5FF]/50 text-[#00E5FF]'
                        : 'bg-[#08090C] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}
        </form>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 sm:px-6 py-4 border-t border-white/[0.08] bg-[#101319] shrink-0">
          {match.winnerId ? (
            <button
              type="button"
              onClick={() => {
                onReset(match.id);
                onClose();
              }}
              className="min-h-[44px] px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleSaveAndPreview}
              className="min-h-[44px] px-4 rounded-xl border border-white/15 bg-white/[0.04] text-xs font-semibold text-white hover:border-[#00E5FF]/50 hover:text-[#00E5FF] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5" />
              Save &amp; Card
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="min-h-[44px] px-5 rounded-xl bg-[#00E5FF] text-[#08090C] text-sm font-bold hover:bg-[#33ECFF] active:scale-[0.98] transition-all whitespace-nowrap"
            >
              Save Match
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
