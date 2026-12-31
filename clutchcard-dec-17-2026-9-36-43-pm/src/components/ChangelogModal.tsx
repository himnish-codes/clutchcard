import { Sparkles, X } from 'lucide-react';

interface ChangelogModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const RELEASES = [
  {
    version: 'v2.3 — Online Matchmaking & Open Lobbies',
    tag: 'OUT NOW',
    highlight: true,
    items: [
      'Public Online Lobbies — host open brackets for anyone to discover & join.',
      'Shareable 6-character Lobby Join Codes (e.g., CC-84X2) & optional Discord/WhatsApp Comms links.',
      'Search & Filter Open Lobbies by game, sport, or Join Code and claim open slots in 1 tap.',
      'Unlock the Arena Challenger achievement & Contender title.',
    ],
  },
  {
    version: 'v2.2 — Player Identity & Global Leaderboard',
    tag: 'v2.2',
    highlight: false,
    items: [
      'This changelog page... ye no srsly, it came only with this update.',
      'Custom PFPs (photo upload + 6 built-in gaming presets) & editable gamer bios.',
      '12 Achievements with unlockable Titles & glowing Avatar Rings.',
      'Limited-time Season 0 Pioneer (OG Tester) badge & Genesis Holo ring.',
      'User Search, Friend Requests & Squad list.',
      'Global & Squad Leaderboard tracking Titles Won, MVPs & 10.0 Ratings.',
    ],
  },
  {
    version: 'v2.1 — Accounts & Cloud Sync',
    tag: 'v2.1',
    highlight: false,
    items: [
      'Sign in with Google, Discord, or Email via Supabase Auth.',
      'Automatic cross-device cloud sync between PC and mobile (with offline guest support).',
    ],
  },
  {
    version: 'v1.0 — The Foundation',
    tag: 'v1.0',
    highlight: false,
    items: [
      'Single-elimination bracket builder (4, 8, and 16 players) for any game or sport.',
      'Custom stat tracking, match MVP awards, and 4:5 & 9:16 PNG MVP Card exporter.',
    ],
  },
];

export function ChangelogModal({ isOpen, onClose }: ChangelogModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[82vh] overflow-y-auto rounded-2xl bg-[#101319] border border-white/[0.1] p-5 sm:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#00E5FF]" />
            <h2 className="text-lg font-bold text-white">What&apos;s New in ClutchCard</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          {RELEASES.map((rel) => (
            <div
              key={rel.version}
              className={
                'p-4 rounded-xl border space-y-2 ' +
                (rel.highlight
                  ? 'bg-[#00E5FF]/[0.06] border-[#00E5FF]/40'
                  : 'bg-[#08090C] border-white/[0.06]')
              }
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-white">{rel.version}</h3>
                <span
                  className={
                    'px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ' +
                    (rel.highlight
                      ? 'bg-[#00E5FF] text-[#08090C]'
                      : 'bg-white/5 text-zinc-400')
                  }
                >
                  {rel.tag}
                </span>
              </div>
              <ul className="space-y-1.5 text-xs text-zinc-300 list-disc pl-4">
                {rel.items.map((item) => (
                  <li key={item} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
