import { useEffect, useState } from 'react';
import { Crown, LogOut, Shield, Sparkles, User, Users } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase';
import { Tournament } from '../types';
import {
  ACHIEVEMENTS,
  AVATAR_RINGS,
  computeProgressionStats,
  DEFAULT_AVATAR_PRESETS,
} from '../utils/progression';
import { ProfileAchievementsTab } from './ProfileAchievementsTab';
import { ProfileCustomizeTab } from './ProfileCustomizeTab';
import { BasicProfile, FriendEntry, ProfileFriendsTab } from './ProfileFriendsTab';

interface FullProfile extends BasicProfile {
  bio: string | null;
  vip_role: string | null;
}

export function ProfileSignedIn({
  session,
  tournaments,
}: {
  session: Session;
  tournaments: Tournament[];
}) {
  const [profile, setProfile] = useState<FullProfile | null>(null);
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState<'overview' | 'achievements' | 'friends'>('overview');

  const loadAll = async () => {
    const uid = session.user.id;
    const { data: p } = await supabase
      .from('profiles')
      .select('id, username, avatar_url, bio, active_title, active_ring, vip_role')
      .eq('id', uid)
      .single();
    if (p) setProfile(p);

    const { data: rows } = await supabase
      .from('friendships')
      .select('id, user_id, friend_id, status')
      .or('user_id.eq.' + uid + ',friend_id.eq.' + uid);

    if (rows && rows.length > 0) {
      const ids = rows.map((r) => (r.user_id === uid ? r.friend_id : r.user_id));
      const { data: others } = await supabase
        .from('profiles')
        .select('id, username, avatar_url, active_title, active_ring')
        .in('id', ids);
      const map = new Map<string, BasicProfile>();
      (others || []).forEach((o) => map.set(o.id, o));
      setFriends(
        rows
          .map((r) => {
            const other = map.get(r.user_id === uid ? r.friend_id : r.user_id);
            return other
              ? {
                  id: r.id,
                  status: r.status as 'pending' | 'accepted',
                  otherUser: other,
                  isIncoming: r.friend_id === uid,
                }
              : null;
          })
          .filter(Boolean) as FriendEntry[]
      );
    } else {
      setFriends([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, [session.user.id]);

  const renderAvatar = (url: string | null, ringId: string | null, size = 'w-16 h-16') => {
    const ring = AVATAR_RINGS[ringId || 'none'] || AVATAR_RINGS.none;
    const preset = url?.startsWith('preset:')
      ? DEFAULT_AVATAR_PRESETS.find((p) => p.id === url)
      : null;
    return (
      <div className={'rounded-full shrink-0 ' + ring.className}>
        {preset ? (
          <div
            className={
              size +
              ' rounded-full bg-gradient-to-br ' +
              preset.bg +
              ' bg-[#0B0D12] flex items-center justify-center text-2xl'
            }
          >
            {preset.emoji}
          </div>
        ) : url ? (
          <img src={url} alt="Avatar" className={size + ' rounded-full object-cover bg-[#0B0D12]'} />
        ) : (
          <div
            className={
              size + ' rounded-full bg-[#0B0D12] text-[#00E5FF] flex items-center justify-center'
            }
          >
            <User className="w-7 h-7" />
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return <div className="py-16 text-center text-zinc-400 text-sm">Loading profile...</div>;
  }

  const stats = computeProgressionStats(
    tournaments,
    session.user.created_at,
    profile?.vip_role ?? null
  );
  const displayName =
    profile?.username ||
    session.user.user_metadata?.full_name ||
    session.user.email?.split('@')[0] ||
    'Clutch Player';
  const avatarUrl = profile?.avatar_url || session.user.user_metadata?.avatar_url || null;
  const activeTitle =
    profile?.active_title ||
    (profile?.vip_role === 'owner'
      ? 'The Emperor'
      : profile?.vip_role === 'owners_fren'
      ? "Owner's Fren"
      : 'Rookie Contender');
  const activeRing = profile?.active_ring || 'none';

  const unlockedTitles = new Set(['Rookie Contender']);
  const unlockedRings = new Set(['none']);
  if (profile?.vip_role === 'owner') {
    unlockedTitles.add('The Emperor');
    unlockedTitles.add("Owner's Fren");
    Object.keys(AVATAR_RINGS).forEach((r) => unlockedRings.add(r));
  }
  if (profile?.vip_role === 'owners_fren') {
    unlockedTitles.add("Owner's Fren");
    unlockedRings.add('owners_fren');
  }
  ACHIEVEMENTS.forEach((a) => {
    if (a.isUnlocked(stats)) {
      if (a.rewardTitle) unlockedTitles.add(a.rewardTitle);
      if (a.rewardRingId) unlockedRings.add(a.rewardRingId);
    }
  });

  const incomingCount = friends.filter((f) => f.status === 'pending' && f.isIncoming).length;

  return (
    <div className="max-w-xl mx-auto space-y-5 pb-8">
      <div className="p-5 sm:p-6 rounded-2xl bg-[#101319] border border-white/[0.08] space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            {renderAvatar(avatarUrl, activeRing, 'w-16 h-16 sm:w-20 sm:h-20')}
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {profile?.vip_role === 'owner' && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-bold uppercase inline-flex items-center gap-1">
                    <Crown className="w-3 h-3" /> Founder
                  </span>
                )}
                {profile?.vip_role === 'owners_fren' && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-bold uppercase inline-flex items-center gap-1">
                    <Shield className="w-3 h-3" /> Inner Circle
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-md bg-[#00E5FF]/15 border border-[#00E5FF]/40 text-[#00E5FF] text-[10px] font-bold uppercase">
                  {activeTitle}
                </span>
              </div>
              <h2 className="text-xl font-bold text-white">{displayName}</h2>
              <p className="text-xs text-zinc-400">
                {profile?.bio || 'No bio set yet — tap Customize below to rep your squad.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => supabase.auth.signOut()}
            className="min-h-[36px] px-3 rounded-xl bg-white/5 hover:bg-red-500/15 text-zinc-400 hover:text-red-400 border border-white/10 text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 pt-3 border-t border-white/[0.06] text-center">
          <div>
            <p className="text-lg font-bold text-white">{tournaments.length}</p>
            <p className="text-[11px] text-zinc-400">Tourneys</p>
          </div>
          <div>
            <p className="text-lg font-bold text-white">{stats.matchesScored}</p>
            <p className="text-[11px] text-zinc-400">Scored</p>
          </div>
          <div>
            <p className="text-lg font-bold text-white">{stats.mvpsWon}</p>
            <p className="text-[11px] text-zinc-400">MVPs</p>
          </div>
          <div>
            <p className="text-lg font-bold text-white">{stats.tenRatingsCount}</p>
            <p className="text-[11px] text-zinc-400">10.0s</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#101319] border border-white/[0.08]">
        <button
          type="button"
          onClick={() => setSubTab('overview')}
          className={
            'py-2 px-3 rounded-lg text-xs font-semibold ' +
            (subTab === 'overview' ? 'bg-[#00E5FF] text-[#08090C]' : 'text-zinc-400')
          }
        >
          Customize
        </button>
        <button
          type="button"
          onClick={() => setSubTab('achievements')}
          className={
            'py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 ' +
            (subTab === 'achievements' ? 'bg-[#00E5FF] text-[#08090C]' : 'text-zinc-400')
          }
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Achievements</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('friends')}
          className={
            'py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 ' +
            (subTab === 'friends' ? 'bg-[#00E5FF] text-[#08090C]' : 'text-zinc-400')
          }
        >
          <Users className="w-3.5 h-3.5" />
          <span>Friends</span>
          {incomingCount > 0 && <span className="w-2 h-2 rounded-full bg-rose-500" />}
        </button>
      </div>

      {subTab === 'overview' && (
        <ProfileCustomizeTab
          userId={session.user.id}
          email={session.user.email}
          initialName={displayName}
          initialBio={profile?.bio || ''}
          avatarUrl={avatarUrl || undefined}
          activeRing={activeRing}
          activeTitle={activeTitle}
          unlockedRings={unlockedRings}
          unlockedTitles={unlockedTitles}
          onUpdated={(u) => setProfile((prev) => (prev ? { ...prev, ...u } : prev))}
        />
      )}

      {subTab === 'achievements' && <ProfileAchievementsTab stats={stats} />}

      {subTab === 'friends' && (
        <ProfileFriendsTab
          userId={session.user.id}
          friends={friends}
          onRefresh={loadAll}
          renderAvatar={renderAvatar}
        />
      )}
    </div>
  );
}
