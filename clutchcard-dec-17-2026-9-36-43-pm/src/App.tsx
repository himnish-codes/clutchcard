import { LaunchCountdown } from './components/LaunchCountdown';
import { ChangelogModal } from './components/ChangelogModal';
import { GlobalLeaderboardView } from './components/GlobalLeaderboardView';
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  GitFork,
  Home,
  Plus,
  Trophy,
  User,
} from 'lucide-react';
import { BracketView } from './components/BracketView';
import { ComingSoonView } from './components/ComingSoonView';
import { CreateTournamentModal } from './components/CreateTournamentModal';
import { HomeHero } from './components/HomeHero';
import { LeaderboardView } from './components/LeaderboardView';
import { MatchModal } from './components/MatchModal';
import { MvpCardPreview } from './components/MvpCardPreview';
import { ProfileView } from './components/ProfileView';
import { TournamentsListView } from './components/TournamentsListView';
import { ActiveTab, BracketSize, MainNavTab, Match, Tournament } from './types';
import {
  createTournamentRecord,
  resetMatchResult,
  updateMatchResult,
} from './utils/tournament';
import { supabase } from './supabase';
import {
  deleteCloudTournament,
  loadStoredState,
  saveStoredState,
  syncProfileCareerStats,
  syncTournamentsWithCloud,
  upsertCloudTournament,
} from './utils/storage';

export default function App() {
  const [initialState] = useState(() => loadStoredState());
  const [tournaments, setTournaments] = useState<Tournament[]>(initialState.tournaments);
  const [activeTournamentId, setActiveTournamentId] = useState<string | null>(
    initialState.activeTournamentId
  );

  // Clean Home screen is always the default view when opening the app
  const [mainTab, setMainTab] = useState<MainNavTab>('home');
  const [isBracketWorkspaceOpen, setIsBracketWorkspaceOpen] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState<ActiveTab>('bracket');

  const [isCreateOpen, setIsCreateOpen] = useState(false); 
  const [isChangelogOpen, setIsChangelogOpen] = useState(false);
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [cardMatchId, setCardMatchId] = useState<string | null>(null);
    const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const uid = session?.user?.id ?? null;
      setUserId(uid);
      if (uid) {
        syncTournamentsWithCloud(uid, tournaments).then((merged) => {
          setTournaments(merged);
        });
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const uid = session?.user?.id ?? null;
      setUserId(uid);
      if (uid) {
        syncTournamentsWithCloud(uid, tournaments).then((merged) => {
          setTournaments(merged);
        });
      }
    });

    return () => subscription.unsubscribe();
  }, []);


  useEffect(() => {
  saveStoredState({ tournaments, activeTournamentId });
  if (userId) {
    syncProfileCareerStats(userId, tournaments);
  }
}, [tournaments, activeTournamentId, userId]);

  const activeTournament =
    tournaments.find((t) => t.id === activeTournamentId) ?? tournaments[0] ?? null;

  const editingMatch: Match | null =
    activeTournament && editingMatchId
      ? activeTournament.matches.find((m) => m.id === editingMatchId) ?? null
      : null;

  const editingParticipantA =
    activeTournament && editingMatch?.participantAId
      ? activeTournament.participants.find((p) => p.id === editingMatch.participantAId) ?? null
      : null;

  const editingParticipantB =
    activeTournament && editingMatch?.participantBId
      ? activeTournament.participants.find((p) => p.id === editingMatch.participantBId) ?? null
      : null;

  const handleNavigateMain = (tab: MainNavTab) => {
    setMainTab(tab);
    setIsBracketWorkspaceOpen(false);
  };

  const handleOpenTournament = (id: string) => {
    setActiveTournamentId(id);
    setCardMatchId(null);
    setWorkspaceTab('bracket');
    setMainTab('tournaments');
    setIsBracketWorkspaceOpen(true);
  };

    const handleCreateTournament = async (payload: {
    name: string;
    game: string;
    statLabel: string;
    size: BracketSize;
    participantNames: string[];
    isPublic?: boolean;
    lobbyCode?: string;
    contactLink?: string;
  }) => {
    const base = createTournamentRecord(payload);
    let hostName: string | undefined;

    if (userId && payload.isPublic) {
      const { data: prof } = await supabase
        .from('profiles')
        .select('username')
        .eq('id', userId)
        .single();
      hostName = prof?.username || 'Clutch Host';
    }

    const created: Tournament & { contactLink?: string } = {
      ...base,
      isPublic: payload.isPublic,
      lobbyCode: payload.lobbyCode,
      hostUserId: userId ?? undefined,
      hostName,
      contactLink: payload.contactLink,
    };

    setTournaments((prev) => [created, ...prev]);
    if (userId) {
      upsertCloudTournament(userId, created);
    }

    setActiveTournamentId(created.id);
    setCardMatchId(null);
    setWorkspaceTab('bracket');
    setMainTab('tournaments');
    setIsBracketWorkspaceOpen(true);
  };

  const handleJoinedPublicTournament = (joined: Tournament) => {
    setTournaments((prev) => {
      const exists = prev.some((t) => t.id === joined.id);
      return exists ? prev.map((t) => (t.id === joined.id ? joined : t)) : [joined, ...prev];
    });
    setActiveTournamentId(joined.id);
    setCardMatchId(null);
    setWorkspaceTab('bracket');
    setMainTab('tournaments');
    setIsBracketWorkspaceOpen(true);
  };

    const handleDeleteTournament = (id: string) => {
    if (userId) {
      deleteCloudTournament(userId, id);
    }
    setTournaments((prev) => {
      const remaining = prev.filter((t) => t.id !== id);
      if (activeTournamentId === id) {
        setActiveTournamentId(remaining[0]?.id ?? null);
        setIsBracketWorkspaceOpen(false);
      }
      return remaining;
    });
  };

  const handleSaveMatch = (
    matchId: string,
    payload: {
      scoreA: number;
      scoreB: number;
      winnerId: string;
      mvpName: string;
      mvpStatValue: string;
      mvpParticipantId: string | null;
    }
  ) => {
    if (!activeTournament) return;
    const updated = updateMatchResult(activeTournament, matchId, payload);
    setTournaments((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        if (userId) {
      upsertCloudTournament(userId, updated);
    }
  };

  const handleResetMatch = (matchId: string) => {
    if (!activeTournament) return;
    const updated = resetMatchResult(activeTournament, matchId);
    setTournaments((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        if (userId) {
      upsertCloudTournament(userId, updated);
    }
  };

  const handleOpenCard = (matchId: string) => {
    setCardMatchId(matchId);
    setWorkspaceTab('card');
    setMainTab('tournaments');
    setIsBracketWorkspaceOpen(true);
  };

  const navItems: Array<{ id: MainNavTab; label: string; icon: typeof Home }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'tournaments', label: 'Tournaments', icon: Trophy },
    { id: 'leaderboard', label: 'Leaderboard', icon: BarChart3 },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
<LaunchCountdown>
    <div className="min-h-screen bg-[#08090C] text-zinc-100 flex flex-col pb-20 md:pb-0">
      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-[#08090C]/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
      
        {/* Zone 1: Single-line Brand Wordmark + Version Pill (+ Jan 1 Sparks) */}
          <div className="relative flex items-center gap-2.5 shrink-0">
            {(() => {
              const now = Date.now();
              const nyStart = new Date('2027-01-01T00:00:00+05:30').getTime();
              const nyEnd = new Date('2027-01-02T00:00:00+05:30').getTime();
              if (now < nyStart || now >= nyEnd) return null;
              return (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-x-2 -inset-y-1 flex items-center justify-between"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF] shadow-[0_0_10px_#00E5FF] animate-ping" />
                  <span className="w-1 h-1 rounded-full bg-white shadow-[0_0_8px_#FFFFFF] animate-pulse -mt-4" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF] shadow-[0_0_10px_#00E5FF] animate-ping mt-3" />
                </span>
              );
            })()}

            <button
              type="button"
              onClick={() => handleNavigateMain('home')}
              className="relative font-display text-2xl font-extrabold tracking-wider text-white whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#00E5FF]"
            >
              CLUTCH<span className="text-[#00E5FF]">CARD</span>
            </button>
            <button
              type="button"
              onClick={() => setIsChangelogOpen(true)}
              title="View Changelog"
              className="relative px-2 py-0.5 rounded-md bg-[#00E5FF]/10 hover:bg-[#00E5FF]/20 border border-[#00E5FF]/35 text-[#00E5FF] text-[10px] font-bold tracking-wider uppercase transition-colors"
            >
              v2.3
            </button>
          </div>

          {/* Zone 2: Clean 4-Tab Nav Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
            {navItems.map((item) => {
              const isActive = mainTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigateMain(item.id)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute left-0 right-0 -bottom-[1px] h-0.5 bg-[#00E5FF]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="min-h-[40px] px-4 rounded-xl bg-[#00E5FF] text-[#08090C] text-xs sm:text-sm font-bold ring-1 ring-[#7CF2FF]/40 hover:bg-[#2CEBFF] hover:-translate-y-0.5 hover:ring-[#A3F7FF]/75 hover:shadow-[0_4px_20px_rgba(0,229,255,0.28)] active:translate-y-0 active:scale-[0.97] inline-flex items-center gap-1.5 transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>
                New<span className="hidden sm:inline"> Tournament</span>
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div
          key={`${mainTab}-${isBracketWorkspaceOpen ? 'ws' : 'view'}`}
          className="animate-tab-enter"
        >
        {mainTab === 'home' && (
          <HomeHero
            onCreateTournament={() => setIsCreateOpen(true)}
            onBrowseTournaments={() => handleNavigateMain('tournaments')}
            savedCount={tournaments.length}
          />
        )}

                {mainTab === 'tournaments' && !isBracketWorkspaceOpen && (
          <TournamentsListView
            tournaments={tournaments}
            currentUserId={userId}
            onOpenTournament={handleOpenTournament}
            onDeleteTournament={handleDeleteTournament}
            onCreateTournament={() => setIsCreateOpen(true)}
            onJoinedPublicTournament={handleJoinedPublicTournament}
          />
        )}

        {mainTab === 'tournaments' && isBracketWorkspaceOpen && activeTournament && (
          <div className="space-y-6">
            {/* Active Tournament Workspace Sub-Navigation */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
              <button
                type="button"
                onClick={() => setIsBracketWorkspaceOpen(false)}
                className="min-h-[40px] px-3 -ml-2 rounded-xl text-xs sm:text-sm font-medium text-zinc-400 hover:text-white hover:bg-white/[0.04] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>All Tournaments</span>
              </button>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#101319] border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setWorkspaceTab('bracket')}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    workspaceTab === 'bracket'
                      ? 'bg-[#00E5FF] text-[#08090C]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <GitFork className="w-3.5 h-3.5" />
                  <span>Bracket</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkspaceTab('card')}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    workspaceTab === 'card'
                      ? 'bg-[#00E5FF] text-[#08090C]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>MVP Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkspaceTab('leaderboard')}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    workspaceTab === 'leaderboard'
                      ? 'bg-[#00E5FF] text-[#08090C]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Stats</span>
                </button>
              </div>
            </div>

            {workspaceTab === 'bracket' && (
              <BracketView
                key={activeTournament.id}
                tournament={activeTournament}
                onSelectMatch={(match) => setEditingMatchId(match.id)}
                onOpenCard={handleOpenCard}
              />
            )}

            {workspaceTab === 'card' && (
              <MvpCardPreview
                tournament={activeTournament}
                selectedMatchId={cardMatchId}
                onSelectMatchId={(id) => setCardMatchId(id)}
                onJumpToBracket={() => setWorkspaceTab('bracket')}
              />
            )}

            {workspaceTab === 'leaderboard' && (
              <LeaderboardView tournament={activeTournament} onOpenCard={handleOpenCard} />
            )}
          </div>
        )}

       {mainTab === 'leaderboard' && <GlobalLeaderboardView />}
          
          {mainTab === 'profile' && <ProfileView tournaments={tournaments} />}
        </div>
      </main>

      {/* Mobile Bottom Thumb-Zone Tab Bar (4 Tabs, <= 15% aggregate sticky height) */}

      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-[#0B0D12]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-4"
        aria-label="Mobile navigation"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = mainTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigateMain(item.id)}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                isActive ? 'text-[#00E5FF]' : 'text-zinc-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
            <CreateTournamentModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        isSignedIn={Boolean(userId)}
        onCreate={handleCreateTournament}
      />

         <ChangelogModal
     isOpen={isChangelogOpen}
     onClose={() => setIsChangelogOpen(false)}
   />

      <MatchModal
        match={editingMatch}
        totalRounds={activeTournament ? Math.log2(activeTournament.size) : 3}
        statLabel={activeTournament?.statLabel ?? 'Points'}
        participantA={editingParticipantA}
        participantB={editingParticipantB}
        onClose={() => setEditingMatchId(null)}
        onSave={handleSaveMatch}
        onReset={handleResetMatch}
        onOpenCard={handleOpenCard}
      />
    </div>
    </LaunchCountdown>
  );
}
