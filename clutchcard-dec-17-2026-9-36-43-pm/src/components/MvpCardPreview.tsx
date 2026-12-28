import React, { useMemo, useState } from 'react';
import { Award, Check, Copy, Download, Image as ImageIcon, Trophy } from 'lucide-react';
import { CardAspect, Match, Participant, Tournament } from '../types';
import { CardRenderData, renderMatchCardBlob } from '../utils/cardCanvas';
import { getMatchCode, getRoundLabel, getTotalRounds } from '../utils/tournament';

interface MvpCardPreviewProps {
  tournament: Tournament;
  selectedMatchId: string | null;
  onSelectMatchId: (matchId: string) => void;
  onJumpToBracket: () => void;
}

export const MvpCardPreview: React.FC<MvpCardPreviewProps> = ({
  tournament,
  selectedMatchId,
  onSelectMatchId,
  onJumpToBracket,
}) => {
  const [aspect, setAspect] = useState<CardAspect>('post');
  const [isDownloading, setIsDownloading] = useState(false);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'unsupported'>('idle');

  const totalRounds = getTotalRounds(tournament.size);

  const participantsById = useMemo(
    () => new Map<string, Participant>(tournament.participants.map((p) => [p.id, p])),
    [tournament.participants]
  );

  const completedMatches = useMemo(
    () =>
      tournament.matches
        .filter((m) => Boolean(m.winnerId && m.participantAId && m.participantBId))
        .sort((a, b) => b.round - a.round || a.matchIndex - b.matchIndex),
    [tournament.matches]
  );

  const activeMatch: Match | null = useMemo(() => {
    if (selectedMatchId) {
      const found = completedMatches.find((m) => m.id === selectedMatchId);
      if (found) return found;
    }
    return completedMatches[0] ?? null;
  }, [completedMatches, selectedMatchId]);

  const cardData: CardRenderData | null = useMemo(() => {
    if (!activeMatch || !activeMatch.participantAId || !activeMatch.participantBId || !activeMatch.winnerId) {
      return null;
    }
    const pA = participantsById.get(activeMatch.participantAId);
    const pB = participantsById.get(activeMatch.participantBId);
    if (!pA || !pB) return null;

    const mvpTeam = activeMatch.mvpParticipantId
      ? participantsById.get(activeMatch.mvpParticipantId)
      : participantsById.get(activeMatch.winnerId);

    return {
      tournamentName: tournament.name,
      game: tournament.game,
      roundLabel: getRoundLabel(activeMatch.round, totalRounds),
      matchCode: getMatchCode(activeMatch.round, activeMatch.matchIndex, totalRounds),
      statLabel: tournament.statLabel,
      teamA: pA.name,
      teamB: pB.name,
      scoreA: activeMatch.scoreA ?? 0,
      scoreB: activeMatch.scoreB ?? 0,
      winnerSide: activeMatch.winnerId === pA.id ? 'A' : 'B',
      mvpName: activeMatch.mvpName || (activeMatch.winnerId === pA.id ? pA.name : pB.name),
      mvpStatValue: activeMatch.mvpStatValue || 'MVP',
      mvpTeamName: mvpTeam?.name ?? '',
    };
  }, [activeMatch, participantsById, tournament.name, tournament.game, tournament.statLabel, totalRounds]);

  const handleDownloadPng = async () => {
    if (!cardData || isDownloading) return;
    setIsDownloading(true);
    try {
      const blob = await renderMatchCardBlob(cardData, aspect);
      const url = URL.createObjectURL(blob);
      const slug = `${tournament.name}-${cardData.matchCode}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const link = document.createElement('a');
      link.href = url;
      link.download = `clutchcard-${slug}-${aspect}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCopyImage = async () => {
    if (!cardData) return;
    try {
      if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
        setCopyStatus('unsupported');
        return;
      }
      const blob = await renderMatchCardBlob(cardData, aspect);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopyStatus('copied');
      setTimeout(() => setCopyStatus('idle'), 2400);
    } catch {
      setCopyStatus('unsupported');
      setTimeout(() => setCopyStatus('idle'), 2400);
    }
  };

  if (completedMatches.length === 0 || !cardData || !activeMatch) {
    return (
      <div className="py-16 px-6 text-center rounded-2xl bg-[#101319] border border-white/[0.08]">
        <div className="w-12 h-12 rounded-2xl bg-[#00E5FF]/10 border border-[#00E5FF]/25 text-[#00E5FF] flex items-center justify-center mx-auto mb-4">
          <ImageIcon className="w-6 h-6" />
        </div>
        <h2 className="font-display text-2xl font-bold text-white">No Completed Matches Yet</h2>
        <p className="text-sm text-zinc-400 max-w-md mx-auto mt-1.5 mb-6">
          Score any match in the bracket and assign an MVP to generate a downloadable esports result card.
        </p>
        <button
          type="button"
          onClick={onJumpToBracket}
          className="min-h-[44px] px-5 rounded-xl bg-[#00E5FF] text-[#08090C] text-sm font-bold hover:bg-[#33ECFF] transition-colors"
        >
          Go to Bracket
        </button>
      </div>
    );
  }

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Controls Column */}
      <div className="lg:col-span-5 space-y-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-wide text-white">
            Match Result &amp; MVP Card
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Export high-resolution PNG cards sized for Discord, WhatsApp, or Instagram Stories.
          </p>
        </div>

        {/* Select Completed Match */}
        <div className="space-y-2.5">
          <span className="block text-xs font-medium text-zinc-300">Select Completed Match</span>
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {completedMatches.map((m) => {
              const pA = m.participantAId ? participantsById.get(m.participantAId) : null;
              const pB = m.participantBId ? participantsById.get(m.participantBId) : null;
              const code = getMatchCode(m.round, m.matchIndex, totalRounds);
              const roundName = getRoundLabel(m.round, totalRounds);
              const isSelected = m.id === activeMatch.id;

              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMatchId(m.id)}
                  className={`w-full min-h-[54px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'bg-[#00E5FF]/10 border-[#00E5FF]/55 text-white'
                      : 'bg-[#101319] border-white/[0.08] text-zinc-300 hover:border-white/20'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                      <span className="font-mono text-[#00E5FF]">{code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{roundName}</span>
                    </div>
                    <p className="text-sm font-semibold truncate mt-0.5">
                      {pA?.name ?? 'TBD'} vs {pB?.name ?? 'TBD'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-sm font-bold text-white tabular-nums">
                      {m.scoreA ?? 0}–{m.scoreB ?? 0}
                    </span>
                    {m.mvpName && (
                      <p className="text-[11px] text-[#00E5FF] truncate max-w-[90px]">
                        {m.mvpName}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Card Aspect Ratio */}
        <div>
          <span className="block text-xs font-medium text-zinc-300 mb-2">Export Format</span>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#101319] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setAspect('post')}
              className={`min-h-[44px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                aspect === 'post'
                  ? 'bg-[#00E5FF] text-[#08090C]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              4:5 Post (Discord / IG)
            </button>
            <button
              type="button"
              onClick={() => setAspect('story')}
              className={`min-h-[44px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                aspect === 'story'
                  ? 'bg-[#00E5FF] text-[#08090C]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              9:16 Story (IG / Status)
            </button>
          </div>
        </div>

        {/* Primary Export Actions */}
        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={isDownloading}
            className="flex-1 min-h-[48px] px-5 rounded-xl bg-[#00E5FF] text-[#08090C] text-sm font-bold hover:bg-[#33ECFF] active:scale-[0.98] inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span>{isDownloading ? 'Rendering PNG…' : 'Download as PNG'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyImage}
            className="min-h-[48px] px-4 rounded-xl bg-[#101319] border border-white/15 text-sm font-semibold text-zinc-200 hover:text-white hover:border-[#00E5FF]/50 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            {copyStatus === 'copied' ? (
              <>
                <Check className="w-4 h-4 text-[#00E5FF]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy PNG</span>
              </>
            )}
          </button>
        </div>

        {copyStatus === 'unsupported' && (
          <p className="text-xs text-zinc-400">
            Direct image copy is blocked in this browser—use Download as PNG instead.
          </p>
        )}
      </div>

      {/* Right Card Preview Stage */}
      <div className="lg:col-span-7 flex justify-center">
        <div
          className={`w-full relative overflow-hidden rounded-2xl border border-white/15 bg-[#07080B] shadow-2xl flex flex-col justify-between p-6 sm:p-8 ${
            aspect === 'story' ? 'max-w-[360px] aspect-[9/16]' : 'max-w-[440px] aspect-[4/5]'
          }`}
          style={{
            backgroundImage:
              'radial-gradient(circle at 86% 14%, rgba(0,229,255,0.18), transparent 45%), radial-gradient(circle at 16% 84%, rgba(0,229,255,0.12), transparent 45%), linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
            backgroundSize: '100% 100%, 100% 100%, 28px 28px, 28px 28px',
          }}
        >
          {/* Corner Brackets */}
          <span
            aria-hidden="true"
            className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-[#00E5FF]"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-[#00E5FF]"
          />

          {/* Top Header */}
          <div>
            <p className="font-mono text-[11px] font-bold tracking-wider text-[#00E5FF] uppercase truncate">
              {cardData.game} · {cardData.roundLabel} · {cardData.matchCode}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-white mt-1 leading-tight truncate">
              {cardData.tournamentName}
            </h2>
            <div className="flex items-center gap-2 mt-3">
              <span className="h-1 w-10 bg-[#00E5FF]" />
              <span className="h-px flex-1 bg-white/10" />
            </div>
          </div>

          {/* Scoreboard Panel */}
          <div className="rounded-xl bg-[#10141D]/95 border border-white/10 p-4 space-y-2.5 my-3">
            <div className="flex items-center justify-between text-[10px] font-semibold tracking-wider uppercase">
              <span className="text-zinc-400">Final Score</span>
              <span className="text-[#00E5FF] truncate max-w-[180px]">
                Winner: {cardData.winnerSide === 'A' ? cardData.teamA : cardData.teamB}
              </span>
            </div>

            {[
              { name: cardData.teamA, score: cardData.scoreA, win: cardData.winnerSide === 'A' },
              { name: cardData.teamB, score: cardData.scoreB, win: cardData.winnerSide === 'B' },
            ].map((row, i) => (
              <div
                key={i}
                className={`flex items-center justify-between px-3 py-2 rounded-lg border ${
                  row.win
                    ? 'bg-[#00E5FF]/10 border-[#00E5FF]/45 text-white'
                    : 'bg-white/[0.02] border-transparent text-zinc-400'
                }`}
              >
                <span className="font-display text-xl sm:text-2xl font-bold tracking-wide truncate pr-2">
                  {row.name}
                </span>
                <span
                  className={`font-display text-2xl sm:text-3xl font-extrabold tabular-nums ${
                    row.win ? 'text-[#00E5FF]' : 'text-zinc-500'
                  }`}
                >
                  {row.score}
                </span>
              </div>
            ))}
          </div>

          {/* MVP Spotlight Panel */}
          <div className="rounded-xl border border-[#00E5FF]/40 bg-gradient-to-br from-[#0D1C24] to-[#10141D] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#00E5FF]">
                <Award className="w-3.5 h-3.5" />
                MATCH MVP
              </span>
              {cardData.mvpTeamName && (
                <span className="text-[11px] font-medium text-zinc-400 truncate max-w-[150px]">
                  {cardData.mvpTeamName}
                </span>
              )}
            </div>

            <p className="font-display text-4xl sm:text-5xl font-extrabold tracking-wide text-white uppercase leading-none truncate">
              {cardData.mvpName}
            </p>

            <div className="rounded-lg bg-[#08090C]/80 px-3.5 py-2.5 flex items-baseline gap-2.5">
              <span className="font-display text-3xl sm:text-4xl font-extrabold text-[#00E5FF] tabular-nums leading-none">
                {cardData.mvpStatValue}
              </span>
              <span className="text-xs font-bold tracking-wider text-zinc-300 uppercase truncate">
                {cardData.statLabel}
              </span>
            </div>
          </div>

          {/* Card Footer */}
          <div className="flex items-center justify-between pt-3">
            <span className="font-display text-base font-extrabold tracking-wider text-white inline-flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-[#00E5FF]" />
              CLUTCHCARD
            </span>
            <span className="font-mono text-[10px] text-zinc-500">
              TOURNAMENT BRACKET &amp; MVP
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
