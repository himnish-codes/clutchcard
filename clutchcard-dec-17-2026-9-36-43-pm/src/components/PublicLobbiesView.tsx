import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  RefreshCw,
  Search,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import { supabase } from '../supabase';
import { Tournament } from '../types';

interface PublicLobbyRow {
  id: string;
  user_id: string;
  lobby_code: string | null;
  host_name: string | null;
  data: Tournament;
}

export function PublicLobbiesView({
  currentUserId,
  onJoinedTournament,
}: {
  currentUserId: string | null;
  onJoinedTournament: (tournament: Tournament) => void;
}) {
  const [lobbies, setLobbies] = useState<PublicLobbyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const fetchLobbies = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('tournaments')
      .select('id, user_id, lobby_code, host_name, data')
      .eq('is_public', true)
      .order('updated_at', { ascending: false })
      .limit(40);

    setLobbies((data as PublicLobbyRow[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchLobbies();
  }, []);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const handleJoinLobby = async (row: PublicLobbyRow) => {
    if (!currentUserId) {
      setFeedback('Sign in on the Profile tab first to join online lobbies!');
      return;
    }

    const trn = row.data;
    const alreadyJoined = trn.participants.some((p) => p.userId === currentUserId);
    if (alreadyJoined || row.user_id === currentUserId) {
      onJoinedTournament(trn);
      return;
    }

    const openIndex = trn.participants.findIndex(
      (p) => p.name.trim().toUpperCase() === 'OPEN SLOT'
    );
    if (openIndex === -1) {
      setFeedback('This lobby is already full!');
      return;
    }

    setJoiningId(row.id);
    setFeedback(null);

    const { data: prof } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', currentUserId)
      .single();

    const gamerTag = prof?.username?.trim() || 'Clutch Contender';

    const updatedParticipants = trn.participants.map((p, idx) =>
      idx === openIndex ? { ...p, name: gamerTag, userId: currentUserId } : p
    );

    const updatedTournament: Tournament = {
      ...trn,
      participants: updatedParticipants,
      updatedAt: Date.now(),
    };

    const { error } = await supabase
      .from('tournaments')
      .update({
        data: updatedTournament,
        updated_at: new Date(updatedTournament.updatedAt).toISOString(),
      })
      .eq('id', row.id);

    setJoiningId(null);

    if (error) {
      setFeedback('Could not join lobby: ' + error.message);
      return;
    }

    await fetchLobbies();
    onJoinedTournament(updatedTournament);
  };
  const filtered = lobbies.filter((row) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const t = row.data;
    return (
      t.name.toLowerCase().includes(q) ||
      t.game.toLowerCase().includes(q) ||
      (row.lobby_code && row.lobby_code.toLowerCase().includes(q)) ||
      (row.host_name && row.host_name.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by game, tournament name, or Join Code (e.g. CC-84X2)..."
            className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-[#101319] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#00E5FF]"
          />
        </div>
        <button
          type="button"
          onClick={fetchLobbies}
          className="min-h-[42px] px-4 rounded-xl bg-[#101319] border border-white/10 hover:border-[#00E5FF]/40 text-xs font-semibold text-zinc-300 hover:text-white inline-flex items-center justify-center gap-1.5 shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {feedback && (
        <p className="text-xs font-medium text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3.5 py-2.5">
          {feedback}
        </p>
      )}

      {loading ? (
        <div className="py-12 text-center text-xs text-zinc-400">Scanning open lobbies...</div>
      ) : filtered.length === 0 ? (
        <div className="py-14 px-6 text-center rounded-2xl bg-[#101319] border border-white/[0.08] space-y-2">
          <Globe className="w-8 h-8 text-[#00E5FF] mx-auto opacity-80" />
          <h3 className="text-base font-bold text-white">No open lobbies found</h3>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto">
            Create a tournament with &ldquo;Make Public&rdquo; toggled ON to host the first open bracket!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((row) => {
            const trn = row.data;
            const openSlots = trn.participants.filter(
              (p) => p.name.trim().toUpperCase() === 'OPEN SLOT'
            ).length;
            const isHost = currentUserId !== null && row.user_id === currentUserId;
            const isParticipant =
              currentUserId !== null &&
              trn.participants.some((p) => p.userId === currentUserId);
            const contactLink = (trn as Tournament & { contactLink?: string }).contactLink;

            return (
              <div
                key={row.id}
                className="rounded-2xl bg-[#101319] border border-white/[0.08] hover:border-[#00E5FF]/40 transition-colors p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#00E5FF] truncate">{trn.game}</span>
                    {row.lobby_code && (
                      <button
                        type="button"
                        onClick={() => handleCopyCode(row.lobby_code!)}
                        className="px-2 py-0.5 rounded-md bg-[#08090C] border border-white/10 font-mono text-[11px] text-zinc-300 hover:border-[#00E5FF]/50 inline-flex items-center gap-1"
                        title="Copy Join Code"
                      >
                        <span>{row.lobby_code}</span>
                        {copiedCode === row.lobby_code ? (
                          <Check className="w-3 h-3 text-[#00E5FF]" />
                        ) : (
                          <Copy className="w-3 h-3 text-zinc-500" />
                        )}
                      </button>
                    )}
                  </div>

                  <h3 className="font-display text-xl font-bold text-white leading-tight truncate">
                    {trn.name}
                  </h3>

                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-zinc-500" />
                      {trn.size - openSlots}/{trn.size} Joined
                    </span>
                    <span
                      className={
                        'font-semibold ' + (openSlots > 0 ? 'text-emerald-400' : 'text-zinc-500')
                      }
                    >
                      {openSlots > 0 ? openSlots + ' Open' : 'Full'}
                    </span>
                  </div>

                  {row.host_name && (
                    <p className="text-[11px] text-zinc-500 truncate">Hosted by {row.host_name}</p>
                  )}

                  {contactLink && (
                    <a
                      href={contactLink.startsWith('http') ? contactLink : 'https://' + contactLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#00E5FF] hover:underline pt-0.5"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Lobby Comms / Discord</span>
                    </a>
                  )}
                </div>

                <div className="pt-3 border-t border-white/[0.06] flex justify-end">
                  {isHost || isParticipant ? (
                    <button
                      type="button"
                      onClick={() => onJoinedTournament(trn)}
                      className="w-full min-h-[40px] px-4 rounded-xl bg-white/[0.07] hover:bg-[#00E5FF] text-white hover:text-[#08090C] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      <span>{isHost ? 'Manage Lobby' : 'Open Joined Bracket'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={openSlots === 0 || joiningId === row.id}
                      onClick={() => handleJoinLobby(row)}
                      className="w-full min-h-[40px] px-4 rounded-xl bg-[#00E5FF] hover:bg-[#33ECFF] disabled:bg-white/5 disabled:text-zinc-500 text-[#08090C] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>
                        {joiningId === row.id
                          ? 'Joining...'
                          : openSlots > 0
                          ? 'Join Lobby'
                          : 'Lobby Full'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
