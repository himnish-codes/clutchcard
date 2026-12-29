import { useState } from 'react';
import { Check, Search, UserCheck, UserPlus, X } from 'lucide-react';
import { supabase } from '../supabase';

export interface BasicProfile {
  id: string;
  username: string | null;
  avatar_url: string | null;
  active_title: string | null;
  active_ring: string | null;
}

export interface FriendEntry {
  id: string;
  status: 'pending' | 'accepted';
  otherUser: BasicProfile;
  isIncoming: boolean;
}

export function ProfileFriendsTab({
  userId,
  friends,
  onRefresh,
  renderAvatar,
}: {
  userId: string;
  friends: FriendEntry[];
  onRefresh: () => void;
  renderAvatar: (url: string | null, ring: string | null, size?: string) => JSX.Element;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BasicProfile[]>([]);
  const [searching, setSearching] = useState(false);

  const handleSearch = async (val: string) => {
    setQuery(val);
    if (val.trim().length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    const { data } = await supabase
      .from('profiles')
      .select('id, username, avatar_url, active_title, active_ring')
      .ilike('username', '%' + val.trim() + '%')
      .neq('id', userId)
      .limit(8);
    setResults(data || []);
    setSearching(false);
  };

  const handleAdd = async (targetId: string) => {
    await supabase
      .from('friendships')
      .insert({ user_id: userId, friend_id: targetId, status: 'pending' });
    onRefresh();
  };

  const handleRespond = async (id: string, accept: boolean) => {
    if (accept) {
      await supabase.from('friendships').update({ status: 'accepted' }).eq('id', id);
    } else {
      await supabase.from('friendships').delete().eq('id', id);
    }
    onRefresh();
  };

  const incoming = friends.filter((f) => f.status === 'pending' && f.isIncoming);
  const accepted = friends.filter((f) => f.status === 'accepted');

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-[#101319] border border-white/[0.08] space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search players by gamer tag..."
            className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-[#08090C] border border-white/10 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
          />
        </div>
        {searching && <p className="text-xs text-zinc-400">Searching...</p>}
        {results.map((u) => {
          const linked = friends.some((f) => f.otherUser.id === u.id);
          return (
            <div
              key={u.id}
              className="p-3 rounded-xl bg-[#08090C] border border-white/5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {renderAvatar(u.avatar_url, u.active_ring, 'w-9 h-9')}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">
                    {u.username || 'Clutch Player'}
                  </p>
                  <p className="text-[11px] text-[#00E5FF]">
                    {u.active_title || 'Rookie Contender'}
                  </p>
                </div>
              </div>
              {linked ? (
                <span className="text-xs text-zinc-400 inline-flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-[#00E5FF]" /> Added
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleAdd(u.id)}
                  className="px-3 py-1.5 rounded-lg bg-[#00E5FF] text-[#08090C] font-bold text-xs inline-flex items-center gap-1"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Add
                </button>
              )}
            </div>
          );
        })}
      </div>

      {incoming.length > 0 && (
        <div className="p-4 rounded-2xl bg-[#101319] border border-[#00E5FF]/30 space-y-2.5">
          <h4 className="text-xs font-bold uppercase text-[#00E5FF]">
            Friend Requests ({incoming.length})
          </h4>
          {incoming.map((req) => (
            <div key={req.id} className="p-3 rounded-xl bg-[#08090C] flex items-center justify-between">
              <div className="flex items-center gap-3">
                {renderAvatar(req.otherUser.avatar_url, req.otherUser.active_ring, 'w-9 h-9')}
                <div>
                  <p className="text-sm font-semibold text-white">{req.otherUser.username}</p>
                  <p className="text-[11px] text-zinc-400">{req.otherUser.active_title}</p>
                </div>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => handleRespond(req.id, true)}
                  className="p-2 rounded-lg bg-[#00E5FF] text-[#08090C]"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRespond(req.id, false)}
                  className="p-2 rounded-lg bg-white/5 text-zinc-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="p-4 rounded-2xl bg-[#101319] border border-white/[0.08] space-y-2.5">
        <h4 className="text-xs font-bold uppercase text-zinc-400">
          Squad & Friends ({accepted.length})
        </h4>
        {accepted.length === 0 ? (
          <p className="text-xs text-zinc-500 py-3 text-center">Search above to add your squad!</p>
        ) : (
          accepted.map((f) => (
            <div key={f.id} className="p-3 rounded-xl bg-[#08090C] flex items-center gap-3">
              {renderAvatar(f.otherUser.avatar_url, f.otherUser.active_ring, 'w-10 h-10')}
              <div>
                <p className="text-sm font-semibold text-white">{f.otherUser.username}</p>
                <p className="text-[11px] text-[#00E5FF]">{f.otherUser.active_title}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
