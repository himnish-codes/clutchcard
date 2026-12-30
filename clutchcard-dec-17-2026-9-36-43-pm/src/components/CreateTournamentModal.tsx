import React, { useState } from 'react';
import { Globe, Link2, Lock, Shuffle, Sparkles, X } from 'lucide-react';
import { BracketSize } from '../types';

interface CreateTournamentModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSignedIn?: boolean;
  onCreate: (payload: {
    name: string;
    game: string;
    statLabel: string;
    size: BracketSize;
    participantNames: string[];
    isPublic?: boolean;
    lobbyCode?: string;
    contactLink?: string;
  }) => void;
}

const GAME_PRESETS: Array<{ game: string; statLabel: string }> = [
  { game: 'BGMI', statLabel: 'Kills' },
  { game: 'Valorant', statLabel: 'Kills' },
  { game: 'FC 26', statLabel: 'Goals' },
  { game: 'Cricket', statLabel: 'Runs' },
  { game: 'CS2', statLabel: 'ADR' },
  { game: 'Basketball', statLabel: 'Points' },
];

const SAMPLE_NAMES = [
  'Apex Syndicate',
  'Kuro Gaming',
  'Vanguard Five',
  'Orbit Zero',
  'Pulse Esports',
  'Nova Phantoms',
  'Ironclad',
  'Volt Esports',
  'Shadow Wolves',
  'Hyperion',
  'Crimson Tide',
  'Solaris',
  'Frostbite',
  'Titan Crew',
  'Mirage X',
  'Zenith',
];

function generateLobbyCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'CC-';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export const CreateTournamentModal: React.FC<CreateTournamentModalProps> = ({
  isOpen,
  onClose,
  isSignedIn = false,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [game, setGame] = useState('Valorant');
  const [statLabel, setStatLabel] = useState('Kills');
  const [size, setSize] = useState<BracketSize>(8);
  const [isPublic, setIsPublic] = useState(false);
  const [contactLink, setContactLink] = useState('');
  const [participants, setParticipants] = useState<string[]>(() =>
    Array.from({ length: 16 }, () => '')
  );
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSelectPreset = (preset: { game: string; statLabel: string }) => {
    setGame(preset.game);
    setStatLabel(preset.statLabel);
  };

  const handleAutoFill = () => {
    setParticipants((prev) =>
      prev.map((val, idx) => (val.trim() ? val : SAMPLE_NAMES[idx] || 'Team ' + (idx + 1)))
    );
    setError('');
  };

  const handleShuffle = () => {
    setParticipants((prev) => {
      const active = prev.slice(0, size);
      for (let i = active.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [active[i], active[j]] = [active[j], active[i]];
      }
      return [...active, ...prev.slice(size)];
    });
  };

  const handleApplyPaste = () => {
    const lines = pasteText
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setPasteMode(false);
      return;
    }
    setParticipants((prev) => {
      const next = [...prev];
      for (let i = 0; i < size; i++) {
        next[i] = lines[i] ?? next[i] ?? '';
      }
      return next;
    });
    setPasteMode(false);
    setPasteText('');
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanGame = game.trim();
    const cleanStat = statLabel.trim();

    if (!cleanName) {
      setError('Enter a tournament name.');
      return;
    }
    if (!cleanGame) {
      setError('Enter a game or sport name.');
      return;
    }
    if (!cleanStat) {
      setError('Enter a custom stat label (e.g., Kills, Goals, Runs).');
      return;
    }

    const activeNames = participants.slice(0, size).map((p, idx) => {
      if (p.trim()) return p.trim();
      return isPublic ? 'OPEN SLOT' : 'Seed ' + (idx + 1);
    });

    onCreate({
      name: cleanName,
      game: cleanGame,
      statLabel: cleanStat,
      size,
      participantNames: activeNames,
      isPublic: isSignedIn ? isPublic : false,
      lobbyCode: isSignedIn && isPublic ? generateLobbyCode() : undefined,
      contactLink: isSignedIn && isPublic ? contactLink.trim() || undefined : undefined,
    });
    onClose();
  };
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-tournament-title"
    >
      <div className="w-full sm:max-w-2xl max-h-[92vh] flex flex-col bg-[#101319] border border-white/10 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden">
        <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-zinc-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-white/[0.08] shrink-0">
          <div>
            <h2
              id="create-tournament-title"
              className="font-display text-2xl font-bold tracking-wide text-white"
            >
              Create Tournament
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              {isPublic
                ? 'Public Online Lobby — open slots can be claimed by players online'
                : 'Private single-elimination bracket synced to your account'}
            </p>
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* Lobby Visibility Toggle */}
          <div className="p-3.5 rounded-2xl bg-[#08090C] border border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {isPublic ? (
                  <Globe className="w-4 h-4 text-[#00E5FF] shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-zinc-400 shrink-0" />
                )}
                <div>
                  <p className="text-xs font-bold text-white">
                    {isPublic ? 'Public Online Lobby' : 'Private Bracket'}
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    {isSignedIn
                      ? isPublic
                        ? 'Listed in Open Lobbies with a shareable Join Code'
                        : 'Only visible on your own account'
                      : 'Sign in on Profile tab to host Public Online Lobbies'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={!isSignedIn}
                onClick={() => setIsPublic((v) => !v)}
                className={
                  'px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors shrink-0 ' +
                  (!isSignedIn
                    ? 'bg-white/5 border-white/10 text-zinc-500 cursor-not-allowed'
                    : isPublic
                    ? 'bg-[#00E5FF] text-[#08090C] border-[#00E5FF]'
                    : 'bg-white/5 text-zinc-300 border-white/15 hover:border-white/30')
                }
              >
                {isPublic ? 'Public ON' : 'Make Public'}
              </button>
            </div>

            {isPublic && isSignedIn && (
              <div className="relative pt-1">
                <Link2 className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 mt-0.5" />
                <input
                  type="text"
                  value={contactLink}
                  onChange={(e) => setContactLink(e.target.value)}
                  placeholder="Optional Discord invite, WhatsApp link, or @IG handle"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#101319] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#00E5FF]"
                />
              </div>
            )}
          </div>
          {/* Tournament Name */}
          <div>
            <label htmlFor="trn-name" className="block text-xs font-medium text-zinc-300 mb-2">
              Tournament Name
            </label>
            <input
              id="trn-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="e.g. Friday Night Scrims Cup"
              className="w-full h-11 px-3.5 rounded-xl bg-[#08090C] border border-white/10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#00E5FF] transition-colors"
            />
          </div>

          {/* Game / Sport & Custom Stat Label */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="trn-game" className="block text-xs font-medium text-zinc-300 mb-2">
                Game or Sport
              </label>
              <input
                id="trn-game"
                type="text"
                value={game}
                onChange={(e) => {
                  setGame(e.target.value);
                  setError('');
                }}
                placeholder="e.g. BGMI, Valorant, FC, Cricket"
                className="w-full h-11 px-3.5 rounded-xl bg-[#08090C] border border-white/10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#00E5FF] transition-colors"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {GAME_PRESETS.map((preset) => (
                  <button
                    key={preset.game}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={
                      'px-2.5 py-1 text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 ' +
                      (game === preset.game
                        ? 'bg-[#00E5FF]/15 border-[#00E5FF]/50 text-[#00E5FF]'
                        : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-200')
                    }
                  >
                    {preset.game}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="trn-stat" className="block text-xs font-medium text-zinc-300 mb-2">
                Custom MVP Stat Label
              </label>
              <input
                id="trn-stat"
                type="text"
                value={statLabel}
                onChange={(e) => {
                  setStatLabel(e.target.value);
                  setError('');
                }}
                placeholder="e.g. Kills, Goals, Runs, Points"
                className="w-full h-11 px-3.5 rounded-xl bg-[#08090C] border border-white/10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#00E5FF] transition-colors"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {['Kills', 'Goals', 'Runs', 'Points', 'Assists'].map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setStatLabel(label)}
                    className={
                      'px-2.5 py-1 text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 ' +
                      (statLabel === label
                        ? 'bg-[#00E5FF]/15 border-[#00E5FF]/50 text-[#00E5FF]'
                        : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-200')
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Bracket Size */}
          <div>
            <span className="block text-xs font-medium text-zinc-300 mb-2">
              Bracket Size (Single Elimination)
            </span>
            <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[#08090C] border border-white/[0.08]">
              {([4, 8, 16] as BracketSize[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSize(option)}
                  className={
                    'min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ' +
                    (size === option ? 'bg-[#00E5FF] text-[#08090C]' : 'text-zinc-400 hover:text-white')
                  }
                >
                  {option} Entrants
                </button>
              ))}
            </div>
          </div>
                    {/* Players / Teams Roster */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-medium text-zinc-300">
                {isPublic
                  ? 'Pre-fill Host/Friends (Leave blank for OPEN SLOTS)'
                  : 'Players or Teams (' + size + ' Seeds)'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPasteMode((v) => !v)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-white/10 text-zinc-300 hover:text-white hover:bg-white/[0.05] transition-colors whitespace-nowrap"
                >
                  {pasteMode ? 'Manual Inputs' : 'Paste List'}
                </button>
                <button
                  type="button"
                  onClick={handleShuffle}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-white/10 text-zinc-300 hover:text-white hover:bg-white/[0.05] transition-colors whitespace-nowrap"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  Shuffle
                </button>
                <button
                  type="button"
                  onClick={handleAutoFill}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#00E5FF]/30 text-[#00E5FF] hover:bg-[#00E5FF]/10 transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Fill Sample
                </button>
              </div>
            </div>

            {pasteMode ? (
              <div className="space-y-3">
                <textarea
                  rows={5}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder={'Paste up to ' + size + ' names (one per line or comma-separated)'}
                  className="w-full p-3.5 rounded-xl bg-[#08090C] border border-white/10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#00E5FF]"
                />
                <button
                  type="button"
                  onClick={handleApplyPaste}
                  className="px-4 py-2 rounded-xl bg-white/10 text-xs font-semibold text-white hover:bg-white/15 transition-colors"
                >
                  Apply Names
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {Array.from({ length: size }, (_, idx) => (
                  <div key={idx} className="relative flex items-center">
                    <span className="absolute left-3 font-mono text-xs text-zinc-500 tabular-nums select-none">
                      #{idx + 1}
                    </span>
                    <input
                      type="text"
                      value={participants[idx] ?? ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setParticipants((prev) => {
                          const next = [...prev];
                          next[idx] = val;
                          return next;
                        });
                      }}
                      placeholder={isPublic ? 'OPEN SLOT (Joinable online)' : 'Seed ' + (idx + 1) + ' name'}
                      className="w-full h-11 pl-10 pr-3 rounded-xl bg-[#08090C] border border-white/10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#00E5FF] transition-colors"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}
        </form>

        {/* Sticky Footer Actions */}
        <div className="flex items-center justify-end gap-3 px-5 sm:px-6 py-4 border-t border-white/[0.08] bg-[#101319] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 rounded-xl text-sm font-medium text-zinc-300 hover:text-white hover:bg-white/[0.05] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="min-h-[44px] px-6 rounded-xl bg-[#00E5FF] text-[#08090C] text-sm font-bold hover:bg-[#33ECFF] active:scale-[0.98] transition-all whitespace-nowrap"
          >
            Generate Bracket
          </button>
        </div>
      </div>
    </div>
  );
};
