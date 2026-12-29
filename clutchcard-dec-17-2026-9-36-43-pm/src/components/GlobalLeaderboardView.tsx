import { useEffect, useState } from 'react';
import { Award, Crown, Shield, Sparkles, Trophy, User, Users } from 'lucide-react';
import { supabase } from '../supabase';
import { AVATAR_RINGS, DEFAULT_AVATAR_PRESETS } from '../utils/progression';

interface RankedPlayer {
  id: string;
  username: string | null;
  avatar_url: string | null;
  active_title: string | null;
  active_ring: string | null;
  vip_role: string | null;
  tournaments_played: number;
  tournaments_won: number;
  mvps_won: number;
  ten_ratings: number;
}

export function GlobalLeaderboardView() {
  const [players, setPlayers] = useState<RankedPlayer[]>([]);
  const [friendIds, setFriendIds] = useState<Set<string>>(new Set());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [scope, setScope] = useState<'global' | 'squad'>('global');
  const [sortBy, setSortBy] = useState<'tournaments_won' | 'mvps_won' | 'ten_ratings'>(
    'tournaments_won'
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadLeaderboard = async () => {
      setLoading(true);
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const uid = session?.user?.id ?? null;
      setCurrentUserId(uid);

      const { data: profiles } = await supabase
        .from('profiles')
        .select(
          'id, username, avatar_url, active_title, active_ring, vip_role, tournaments_played, tournaments_won, mvps_won, ten_ratings'
        )
        .limit(50);

      if (profiles) setPlayers(profiles);

      if (uid) {
        const { data: rows } = await supabase
          .from('friendships')
          .select('user_id, friend_id, status')
          .eq('status', 'accepted')
          .or('user_id.eq.' + uid + ',friend_id.eq.' + uid);

        const ids = new Set<string>([uid]);
        (rows || []).forEach((r) => {
          ids.add(r.user_id === uid ? r.friend_id : r.user_id);
        });
        setFriendIds(ids);
      }
      setLoading(false);
    };

    loadLeaderboard();
  }, []);

  const renderAvatar = (url: string | null, ringId: string | null) => {
    const ring = AVATAR_RINGS[ringId || 'none'] || AVATAR_RINGS.none;
    const preset = url?.startsWith('preset:')
      ? DEFAULT_AVATAR_PRESETS.find((p) => p.id === url)
      : null;

    return (
      <div className={'rounded-full shrink-0 ' + ring.className}>
        {preset ? (
          <div
            className={
              'w-10 h-10 rounded-full bg-gradient-to-br ' +
              preset.bg +
              ' bg-[#0B0D12] flex items-center justify-center text-lg'
            }
          >
            {preset.emoji}
          </div>
        ) : url ? (
          <img
            src={url}
            alt="Player"
            className="w-10 h-10 rounded-full object-cover bg-[#0B0D12]"
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-[#0B0D12] text-[#00E5FF] flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
        )}
      </div>
    );
  };

  const filtered = players
    .filter((p) => (scope === 'squad' ? friendIds.has(p.id) : true))
    .sort((a, b) => (b[sortBy] ?? 0) - (a[sortBy] ?? 0));

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#00E5FF]">
            Season 0 Rankings
          </p>
          <h2 className="text-xl font-bold text-white">ClutchCard Leaderboard</h2>
        </div>

        {/* Global vs Squad Toggle */}
        <div className="flex p-1 rounded-xl bg-[#101319] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setScope('global')}
            className={
              'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ' +
              (scope === 'global' ? 'bg-[#00E5FF] text-[#08090C]' : 'text-zinc-400')
            }
          >
            Global
          </button>
          <button
            type="button"
            onClick={() => setScope('squad')}
            className={
              'px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors ' +
              (scope === 'squad' ? 'bg-[#00E5FF] text-[#08090C]' : 'text-zinc-400')
            }
          >
            <Users className="w-3.5 h-3.5" />
            <span>My Squad</span>
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setSortBy('tournaments_won')}
          className={
            'py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 ' +
            (sortBy === 'tournaments_won'
              ? 'bg-[#00E5FF]/15 border-[#00E5FF] text-[#00E5FF]'
              : 'bg-[#101319] border-white/[0.08] text-zinc-400')
          }
        >
          <Trophy className="w-3.5 h-3.5" />
          <span>Titles Won</span>
        </button>
        <button
          type="button"
          onClick={() => setSortBy('mvps_won')}
          className={
            'py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 ' +
            (sortBy === 'mvps_won'
              ? 'bg-[#00E5FF]/15 border-[#00E5FF] text-[#00E5FF]'
              : 'bg-[#101319] border-white/[0.08] text-zinc-400')
          }
        >
          <Award className="w-3.5 h-3.5" />
          <span>MVPs</span>
        </button>
        <button
          type="button"
          onClick={() => setSortBy('ten_ratings')}
          className={
            'py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 ' +
            (sortBy === 'ten_ratings'
              ? 'bg-[#00E5FF]/15 border-[#00E5FF] text-[#00E5FF]'
              : 'bg-[#101319] border-white/[0.08] text-zinc-400')
          }
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>10.0 Ratings</span>
        </button>
      </div>

      {/* Rankings List */}
      {loading ? (
        <div className="py-12 text-center text-xs text-zinc-400">Loading rankings...</div>
      ) : filtered.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#101319] border border-white/[0.08] text-center text-xs text-zinc-400">
          {scope === 'squad'
            ? 'Add friends in your Profile tab to compare stats with your squad!'
            : 'No ranked players yet — score matches to claim #1!'}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((p, index) => {
            const rank = index + 1;
            const isMe = p.id === currentUserId;
            const rankBadge =
              rank === 1
                ? 'bg-amber-400/20 text-amber-300 border-amber-400/50'
                : rank === 2
                ? 'bg-zinc-300/20 text-zinc-200 border-zinc-300/40'
                : rank === 3
                ? 'bg-orange-500/20 text-orange-300 border-orange-400/40'
                : 'bg-[#08090C] text-zinc-400 border-white/10';

            return (
              <div
                key={p.id}
                className={
                  'p-3.5 rounded-2xl border flex items-center justify-between gap-3 ' +
                  (isMe
                    ? 'bg-[#00E5FF]/[0.07] border-[#00E5FF]/40'
                    : 'bg-[#101319] border-white/[0.08]')
                }
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={
                      'w-7 h-7 rounded-lg border text-xs font-bold flex items-center justify-center shrink-0 ' +
                      rankBadge
                    }
                  >
                    #{rank}
                  </div>
                  {renderAvatar(p.avatar_url, p.active_ring)}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-bold text-white truncate">
                        {p.username || 'Clutch Player'}
                      </p>
                      {p.vip_role === 'owner' && (
                        <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                      {p.vip_role === 'owners_fren' && (
                        <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-[#00E5FF] truncate">
                      {p.active_title || 'Rookie Contender'}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-lg font-extrabold text-white">{p[sortBy] ?? 0}</p>
                  <p className="text-[10px] uppercase tracking-wider text-zinc-400">
                    {sortBy === 'tournaments_won'
                      ? 'Wins'
                      : sortBy === 'mvps_won'
                      ? 'MVPs'
                      : '10.0s'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
