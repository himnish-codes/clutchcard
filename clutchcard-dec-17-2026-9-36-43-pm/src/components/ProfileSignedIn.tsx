import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  Crown,
  Lock,
  LogOut,
  Search,
  Shield,
  Sparkles,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase';
import { Tournament } from '../types';
import {
  ACHIEVEMENTS,
  AVATAR_RINGS,
  computeProgressionStats,
  DEFAULT_AVATAR_PRESETS,
} from '../utils/progression';

interface ProfileData {
  id: string;
  username: string | null;
  avatar_url: string | null;
  bio: string | null;
  active_title: string | null;
  active_ring: string | null;
  vip_role: string | null;
}

interface FriendRow {
  id: string;
  status: 'pending' | 'accepted';
  otherUser: ProfileData;
  isIncoming: boolean;
}

interface ProfileSignedInProps {
  session: Session;
  tournaments: Tournament[];
}

export function ProfileSignedIn({ session, tournaments }: ProfileSignedInProps) {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState<'overview' | 'achievements' | 'friends'>('overview');

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [friendSearch, setFriendSearch] = useState('');
  const [searchResults, setSearchResults] = useState<ProfileData[]>([]);
  const [friends, setFriends] = useState<FriendRow[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    fetchProfile();
    fetchFriends();
  }, [session.user.id]);

  const fetchProfile = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('id, username, avatar_url, bio, active_title, active_ring, vip_role')
      .eq('id', session.user.id)
      .single();

    if (data) {
      setProfile(data);
      setEditName(data.username || '');
      setEditBio(data.bio || '');
    }
    setLoading(false);
  };

  const fetchFriends = async () => {
    const uid = session.user.id;
    const { data: rows } = await supabase
      .from('friendships')
      .select('id, user_id, friend_id, status')
      .or(`user_id.eq.${uid},friend_id.eq.${uid}`);

    if (!rows || rows.length === 0) {
      setFriends([]);
      return;
    }

    const otherIds = rows.map((r) => (r.user_id === uid ? r.friend_id : r.user_id));
    const { data: profilesData } = await supabase
      .from('profiles')
      .select('id, username, avatar_url, bio, active_title, active_ring, vip_role')
      .in('id', otherIds);

    const map = new Map<string, ProfileData>();
    (profilesData || []).forEach((p) => map.set(p.id, p));

    const formatted: FriendRow[] = [];
    for (const r of rows) {
      const otherId = r.user_id === uid ? r.friend_id : r.user_id;
      const otherUser = map.get(otherId);
      if (otherUser) {
        formatted.push({
          id: r.id,
          status: r.status as 'pending' | 'accepted',
          otherUser,
          isIncoming: r.friend_id === uid,
        });
      }
    }
    setFriends(formatted);
  };

  const handleSaveProfileDetails = async () => {
    setSavingProfile(true);
    const cleanName = editName.trim() || 'Clutch Player';
    const cleanBio = editBio.trim().slice(0, 140);

    const { error } = await supabase
      .from('profiles')
      .update({ username: cleanName, bio: cleanBio, updated_at: new Date().toISOString() })
      .eq('id', session.user.id);

    if (!error) {
      setProfile((prev) => (prev ? { ...prev, username: cleanName, bio: cleanBio } : prev));
      setIsEditing(false);
    }
    setSavingProfile(false);
  };

  const handleEquipCosmetic = async (updates: {
    active_title?: string;
    active_ring?: string;
    avatar_url?: string;
  }) => {
    const { error } = await supabase
      .from('profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', session.user.id);

    if (!error) {
      setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);

    const ext = file.name.split('.').pop() || 'png';
    const filePath = `${session.user.id}/avatar-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true });

    if (!uploadError) {
      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      if (data?.publicUrl) {
        await handleEquipCosmetic({ avatar_url: data.publicUrl });
      }
    }
    setUploadingAvatar(false);
  };

  const handleSearchUsers = async (query: string) => {
    setFriendSearch(query);
    if (query.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    const { data } = await supabase
      .from('profiles')
      .select('id, username, avatar_url, bio, active_title, active_ring, vip_role')
      .ilike('username', `%${query.trim()}%`)
      .neq('id', session.user.id)
      .limit(8);

    setSearchResults(data || []);
    setSearching(false);
  };

  const handleSendFriendRequest = async (targetId: string) => {
    await supabase.from('friendships').insert({
      user_id: session.user.id,
      friend_id: targetId,
      status: 'pending',
    });
    fetchFriends();
  };

  const handleRespondFriend = async (friendshipId: string, accept: boolean) => {
    if (accept) {
      await supabase.from('friendships').update({ status: 'accepted' }).eq('id', friendshipId);
    } else {
      await supabase.from('friendships').delete().eq('id', friendshipId);
    }
    fetchFriends();
  };

  const renderAvatar = (
    avatar: string | null | undefined,
    ringId: string | null | undefined,
    sizeClass = 'w-16 h-16'
  ) => {
    const ring = AVATAR_RINGS[ringId || 'none'] || AVATAR_RINGS.none;
    const preset = avatar?.startsWith('preset:')
      ? DEFAULT_AVATAR_PRESETS.find((p) => p.id === avatar)
      : null;

    return (
      <div className={`rounded-full shrink-0 ${ring.className}`}>
        {preset ? (
          <div
            className={`${sizeClass} rounded-full bg-gradient-to-br ${preset.bg} bg-[#0B0D12] flex items-center justify-center text-2xl`}
          >
            {preset.emoji}
          </div>
        ) : avatar ? (
          <img
            src={avatar}
            alt="Player avatar"
            className={`${sizeClass} rounded-full object-cover bg-[#0B0D12]`}
          />
        ) : (
          <div
            className={`${sizeClass} rounded-full bg-[#0B0D12] text-[#00E5FF] flex items-center justify-center`}
          >
            <User className="w-7 h-7" />
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto py-16 text-center text-zinc-400 text-sm">
        Loading player profile...
      </div>
    );
  }

  const stats = computeProgressionStats(
    tournaments,
    session.user.created_at,
    profile?.vip_role ?? null
  );

  const displayName =
    profile?.username ||
    session.user.user_metadata?.full_name ||
    session.user.user_metadata?.name ||
    session.user.email?.split('@')[0] ||
    'Clutch Player';

  const avatarUrl = profile?.avatar_url || session.user.user_metadata?.avatar_url;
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

  ACHIEVEMENTS.forEach((ach) => {
    if (ach.isUnlocked(stats)) {
      if (ach.rewardTitle) unlockedTitles.add(ach.rewardTitle);
      if (ach.rewardRingId) unlockedRings.add(ach.rewardRingId);
    }
  });

  const incomingRequests = friends.filter((f) => f.status === 'pending' && f.isIncoming);
  const acceptedFriends = friends.filter((f) => f.status === 'accepted');

    return (
    <div className="max-w-xl mx-auto space-y-5 pb-8">
      {/* Hero Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#101319] border border-white/[0.08] space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            {renderAvatar(avatarUrl, activeRing, 'w-16 h-16 sm:w-20 sm:h-20')}
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {profile?.vip_role === 'owner' && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
                    <Crown className="w-3 h-3" />
                    Founder
                  </span>
                )}
                {profile?.vip_role === 'owners_fren' && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
                    <Shield className="w-3 h-3" />
                    Inner Circle
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-md bg-[#00E5FF]/15 border border-[#00E5FF]/40 text-[#00E5FF] text-[10px] font-bold uppercase tracking-wider">
                  {activeTitle}
                </span>
              </div>

              <h2 className="text-xl font-bold text-white">{displayName}</h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {profile?.bio || 'No bio set yet — tap Customize below to rep your squad.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => supabase.auth.signOut()}
            className="min-h-[36px] px-3 rounded-xl bg-white/[0.04] hover:bg-red-500/15 text-zinc-400 hover:text-red-400 border border-white/[0.08] text-xs font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* 4-Stat Career Strip */}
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

      {/* Sub-Navigation Pills */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#101319] border border-white/[0.08]">
        <button
          type="button"
          onClick={() => setSubTab('overview')}
          className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
            subTab === 'overview'
              ? 'bg-[#00E5FF] text-[#08090C]'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          Customize
        </button>
        <button
          type="button"
          onClick={() => setSubTab('achievements')}
          className={`py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
            subTab === 'achievements'
              ? 'bg-[#00E5FF] text-[#08090C]'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Achievements</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('friends')}
          className={`py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors relative ${
            subTab === 'friends'
              ? 'bg-[#00E5FF] text-[#08090C]'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Friends</span>
          {incomingRequests.length > 0 && (
            <span className="w-2 h-2 rounded-full bg-rose-500" />
          )}
        </button>
      </div>

      {/* SUB-TAB 1: CUSTOMIZE IDENTITY */}
      {subTab === 'overview' && (
        <div className="space-y-5">
          <div className="p-5 rounded-2xl bg-[#101319] border border-white/[0.08] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Player Identity</h3>
              {!isEditing && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="text-xs font-semibold text-[#00E5FF] hover:underline"
                >
                  Edit Info
                </button>
              )}
            </div>

            {isEditing ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Gamer Tag</label>
                  <input
                    type="text"
                    maxLength={28}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#08090C] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00E5FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Bio (max 140 chars)</label>
                  <textarea
                    rows={2}
                    maxLength={140}
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    placeholder="FC 26 grinder • Weekend tourney host..."
                    className="w-full p-3 rounded-xl bg-[#08090C] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00E5FF]"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-3.5 py-2 rounded-xl bg-white/[0.05] text-xs text-zinc-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={savingProfile}
                    onClick={handleSaveProfileDetails}
                    className="px-4 py-2 rounded-xl bg-[#00E5FF] text-[#08090C] font-bold text-xs"
                  >
                    {savingProfile ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-zinc-400">
                Signed in as <span className="text-zinc-200">{session.user.email}</span>
              </p>
            )}
          </div>

          {/* Avatar Presets & Custom Upload */}
          <div className="p-5 rounded-2xl bg-[#101319] border border-white/[0.08] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Avatar & Presets</h3>
              <label className="px-3 py-1.5 rounded-xl bg-[#00E5FF]/15 border border-[#00E5FF]/40 text-[#00E5FF] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#00E5FF]/25 transition-colors">
                <Camera className="w-3.5 h-3.5" />
                <span>{uploadingAvatar ? 'Uploading...' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingAvatar}
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-6 gap-2">
              {DEFAULT_AVATAR_PRESETS.map((preset) => {
                const isSelected = avatarUrl === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleEquipCosmetic({ avatar_url: preset.id })}
                    title={preset.label}
                    className={`aspect-square rounded-xl bg-gradient-to-br ${preset.bg} border flex items-center justify-center text-xl transition-all ${
                      isSelected
                        ? 'border-[#00E5FF] scale-105 shadow-[0_0_12px_rgba(0,229,255,0.35)]'
                        : 'border-white/[0.08] opacity-80 hover:opacity-100'
                    }`}
                  >
                    {preset.emoji}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Avatar Rings */}
          <div className="p-5 rounded-2xl bg-[#101319] border border-white/[0.08] space-y-3">
            <h3 className="text-sm font-bold text-white">Avatar Rings</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {Object.values(AVATAR_RINGS).map((ring) => {
                const unlocked = unlockedRings.has(ring.id);
                const equipped = activeRing === ring.id;
                return (
                  <button

);
}
key={ring.id}
type="button"
disabled={!unlocked}
onClick={() => handleEquipCosmetic({ active_ring: ring.id })}
className={p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all ${ equipped ? 'bg-[#00E5FF]/10 border-[#00E5FF]' : unlocked ? 'bg-[#08090C] border-white/[0.08] hover:border-white/25' : 'bg-[#08090C]/40 border-white/[0.04] opacity-45 cursor-not-allowed' }}
>
<div className={w-7 h-7 rounded-full shrink-0 ${ring.className}}>


{ring.name}
{equipped ? 'Equipped' : unlocked ? 'Tap to equip' : 'Locked'}
);
})}

{/* Unlocked Titles */}

Unlocked Titles

{Array.from(unlockedTitles).map((title) => {
const equipped = activeTitle === title;
return (
<button
key={title}
type="button"
onClick={() => handleEquipCosmetic({ active_title: title })}
className={px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${ equipped ? 'bg-[#00E5FF] text-[#08090C] border-[#00E5FF]' : 'bg-[#08090C] text-zinc-300 border-white/[0.08] hover:border-[#00E5FF]/50' }}
>
{title}

);
})}



)}
{/* SUB-TAB 2: ACHIEVEMENTS & REWARDS */}
{subTab === 'achievements' && (

{ACHIEVEMENTS.map((ach) => {
const unlocked = ach.isUnlocked(stats);
const ringObj = ach.rewardRingId ? AVATAR_RINGS[ach.rewardRingId] : null;
return (
<div
key={ach.id}
className={p-4 rounded-2xl border flex items-center justify-between gap-3 transition-all ${ unlocked ? 'bg-[#101319] border-white/[0.1]' : 'bg-[#101319]/50 border-white/[0.05] opacity-65' }}
>


{unlocked ? (

) : (

)}
{ach.title}
{ach.criteria}
<div
className={shrink-0 px-3 py-2 rounded-xl border text-right min-w-[118px] ${ unlocked ? 'bg-[#00E5FF]/10 border-[#00E5FF]/50' : 'bg-[#08090C] border-white/[0.08]' }}
>
{unlocked ? 'Unlocked' : 'Reward'}
{ach.rewardTitle && (
{ach.rewardTitle}
)}
{ringObj && (
• {ringObj.name} Ring
)}


);
})}

)}
{/* SUB-TAB 3: FRIENDS & PLAYER SEARCH */}
{subTab === 'friends' && (




<input
type="text"
value={friendSearch}
onChange={(e) => handleSearchUsers(e.target.value)}
placeholder="Search players by gamer tag..."
className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-[#08090C] border border-white/[0.1] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#00E5FF]"
/>
{searching && Searching players...}
{searchResults.length > 0 && (

{searchResults.map((u) => {
const alreadyLinked = friends.some((f) => f.otherUser.id === u.id);
return (


{renderAvatar(u.avatar_url, u.active_ring, 'w-9 h-9')}
{u.username || 'Clutch Player'}
{u.active_title || 'Rookie Contender'}
{alreadyLinked ? (

 Added

) : (
<button
type="button"
onClick={() => handleSendFriendRequest(u.id)}
className="px-3 py-1.5 rounded-lg bg-[#00E5FF] text-[#08090C] font-bold text-xs inline-flex items-center gap-1"
>
 Add

)}

);
})}

)}
{incomingRequests.length > 0 && (


Friend Requests ({incomingRequests.length})

{incomingRequests.map((req) => (


{renderAvatar(
req.otherUser.avatar_url,
req.otherUser.active_ring,
'w-9 h-9'
)}
{req.otherUser.username || 'Player'}
{req.otherUser.active_title || 'Rookie Contender'}
<button
type="button"
onClick={() => handleRespondFriend(req.id, true)}
className="p-2 rounded-lg bg-[#00E5FF] text-[#08090C]"
title="Accept"
>


<button
type="button"
onClick={() => handleRespondFriend(req.id, false)}
className="p-2 rounded-lg bg-white/[0.06] text-zinc-400"
title="Decline"
>




))}

)}
Squad & Friends ({acceptedFriends.length})

{acceptedFriends.length === 0 ? (
Search a gamer tag above to add your squad!
) : (
acceptedFriends.map((f) => (

{renderAvatar(
f.otherUser.avatar_url,
f.otherUser.active_ring,
'w-10 h-10'
)}
{f.otherUser.username || 'Clutch Player'}
{f.otherUser.active_title || 'Rookie Contender'}
))
)}


)}

);
}
