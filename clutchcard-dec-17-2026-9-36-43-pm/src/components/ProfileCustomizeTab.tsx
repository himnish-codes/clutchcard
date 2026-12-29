import { useState } from 'react';
import { Camera } from 'lucide-react';
import { supabase } from '../supabase';
import { AVATAR_RINGS, DEFAULT_AVATAR_PRESETS } from '../utils/progression';

interface CustomizeTabProps {
  userId: string;
  email: string | undefined;
  initialName: string;
  initialBio: string;
  avatarUrl: string | undefined;
  activeRing: string;
  activeTitle: string;
  unlockedRings: Set<string>;
  unlockedTitles: Set<string>;
  onUpdated: (updates: {
    username?: string;
    bio?: string;
    avatar_url?: string;
    active_ring?: string;
    active_title?: string;
  }) => void;
}

export function ProfileCustomizeTab({
  userId,
  email,
  initialName,
  initialBio,
  avatarUrl,
  activeRing,
  activeTitle,
  unlockedRings,
  unlockedTitles,
  onUpdated,
}: CustomizeTabProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(initialName);
  const [editBio, setEditBio] = useState(initialBio);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleSaveDetails = async () => {
    setSaving(true);
    const username = editName.trim() || 'Clutch Player';
    const bio = editBio.trim().slice(0, 140);
    const { error } = await supabase
      .from('profiles')
      .update({ username, bio, updated_at: new Date().toISOString() })
      .eq('id', userId);
    if (!error) {
      onUpdated({ username, bio });
      setIsEditing(false);
    }
    setSaving(false);
  };

  const handleCosmetic = async (updates: {
    avatar_url?: string;
    active_ring?: string;
    active_title?: string;
  }) => {
    const { error } = await supabase
      .from('profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', userId);
    if (!error) onUpdated(updates);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const ext = file.name.split('.').pop() || 'png';
    const filePath = userId + '/avatar-' + Date.now() + '.' + ext;
    const { error } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true });
    if (!error) {
      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      if (data?.publicUrl) await handleCosmetic({ avatar_url: data.publicUrl });
    }
    setUploading(false);
  };

  return (
    <div className="space-y-4">
      <div className="p-5 rounded-2xl bg-[#101319] border border-white/[0.08] space-y-3">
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
            <input
              type="text"
              maxLength={28}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Gamer Tag"
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#08090C] border border-white/10 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
            />
            <textarea
              rows={2}
              maxLength={140}
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              placeholder="Bio (max 140 chars)"
              className="w-full p-3 rounded-xl bg-[#08090C] border border-white/10 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-3.5 py-2 rounded-xl bg-white/5 text-xs text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveDetails}
                className="px-4 py-2 rounded-xl bg-[#00E5FF] text-[#08090C] font-bold text-xs"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-zinc-400">Signed in as {email}</p>
        )}
      </div>

      <div className="p-5 rounded-2xl bg-[#101319] border border-white/[0.08] space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Avatar & Presets</h3>
          <label className="px-3 py-1.5 rounded-xl bg-[#00E5FF]/15 border border-[#00E5FF]/40 text-[#00E5FF] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Camera className="w-3.5 h-3.5" />
            <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
            <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          </label>
        </div>
        <div className="grid grid-cols-6 gap-2">
          {DEFAULT_AVATAR_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleCosmetic({ avatar_url: p.id })}
              className={
                'aspect-square rounded-xl bg-gradient-to-br ' +
                p.bg +
                ' border flex items-center justify-center text-xl ' +
                (avatarUrl === p.id ? 'border-[#00E5FF] scale-105' : 'border-white/10 opacity-80')
              }
            >
              {p.emoji}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#101319] border border-white/[0.08] space-y-3">
        <h3 className="text-sm font-bold text-white">Avatar Rings</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {Object.values(AVATAR_RINGS).map((ring) => {
            const unlocked = unlockedRings.has(ring.id);
            const equipped = activeRing === ring.id;
            return (
              <button
                key={ring.id}
                type="button"
                disabled={!unlocked}
                onClick={() => handleCosmetic({ active_ring: ring.id })}
                className={
                  'p-3 rounded-xl border text-left flex items-center gap-2.5 ' +
                  (equipped
                    ? 'bg-[#00E5FF]/10 border-[#00E5FF]'
                    : unlocked
                    ? 'bg-[#08090C] border-white/10'
                    : 'bg-[#08090C]/40 border-white/5 opacity-45 cursor-not-allowed')
                }
              >
                <div className={'w-7 h-7 rounded-full shrink-0 ' + ring.className}>
                  <div className="w-full h-full rounded-full bg-[#08090C]" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{ring.name}</p>
                  <p className="text-[10px] text-zinc-400">
                    {equipped ? 'Equipped' : unlocked ? 'Equip' : 'Locked'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#101319] border border-white/[0.08] space-y-3">
        <h3 className="text-sm font-bold text-white">Unlocked Titles</h3>
        <div className="flex flex-wrap gap-2">
          {Array.from(unlockedTitles).map((title) => (
            <button
              key={title}
              type="button"
              onClick={() => handleCosmetic({ active_title: title })}
              className={
                'px-3 py-1.5 rounded-xl text-xs font-semibold border ' +
                (activeTitle === title
                  ? 'bg-[#00E5FF] text-[#08090C] border-[#00E5FF]'
                  : 'bg-[#08090C] text-zinc-300 border-white/10')
              }
            >
              {title}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
