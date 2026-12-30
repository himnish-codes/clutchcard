import { supabase } from '../supabase';
import { Tournament } from '../types';
import { computeProgressionStats } from './progression';

const STORAGE_KEY = 'clutchcard_v1_state';

export interface StoredState {
  tournaments: Tournament[];
  activeTournamentId: string | null;
}

export function loadStoredState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        tournaments: [],
        activeTournamentId: null,
      };
    }

    const parsed = JSON.parse(raw) as Partial<StoredState>;
    if (!Array.isArray(parsed.tournaments)) {
      throw new Error('Invalid state');
    }

    const tournaments = parsed.tournaments;
    const activeTournamentId =
      parsed.activeTournamentId &&
      tournaments.some((t) => t.id === parsed.activeTournamentId)
        ? parsed.activeTournamentId
        : tournaments[0]?.id ?? null;

    return { tournaments, activeTournamentId };
  } catch {
    return {
      tournaments: [],
      activeTournamentId: null,
    };
  }
}

export function saveStoredState(state: StoredState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export async function upsertCloudTournament(
  userId: string,
  tournament: Tournament
): Promise<void> {
  const { error } = await supabase.from('tournaments').upsert({
    id: tournament.id,
    user_id: userId,
    name: tournament.name,
    game: tournament.game,
    is_public: Boolean(tournament.isPublic),
    lobby_code: tournament.lobbyCode ?? null,
    host_name: tournament.hostName ?? null,
    data: tournament,
    updated_at: new Date(tournament.updatedAt || Date.now()).toISOString(),
  });

  if (error) {
    console.error('Supabase upsert error:', error.message, error);
  }
}

export async function deleteCloudTournament(
  userId: string,
  tournamentId: string
): Promise<void> {
  const { error } = await supabase
    .from('tournaments')
    .delete()
    .eq('id', tournamentId)
    .eq('user_id', userId);

  if (error) {
    console.error('Supabase delete error:', error.message, error);
  }
}

export async function syncTournamentsWithCloud(
  userId: string,
  localTournaments: Tournament[]
): Promise<Tournament[]> {
  try {
    const { data, error } = await supabase
      .from('tournaments')
      .select('data')
      .eq('user_id', userId);

    if (error || !data) {
      return localTournaments;
    }

    const mergedMap = new Map<string, Tournament>();

    for (const row of data) {
      const cloudT = row.data as Tournament;
      if (cloudT?.id) {
        mergedMap.set(cloudT.id, cloudT);
      }
    }

    const toUpload: Tournament[] = [];
    for (const localT of localTournaments) {
      const existing = mergedMap.get(localT.id);
      if (!existing || localT.updatedAt > existing.updatedAt) {
        mergedMap.set(localT.id, localT);
        toUpload.push(localT);
      }
    }

    for (const t of toUpload) {
      await upsertCloudTournament(userId, t);
    }

    return Array.from(mergedMap.values()).sort(
      (a, b) => b.updatedAt - a.updatedAt
    );
  } catch {
    return localTournaments;
  }
}
export async function syncProfileCareerStats(
  userId: string,
  allTournaments: Tournament[]
): Promise<void> {
  const stats = computeProgressionStats(allTournaments, undefined, null);
  await supabase
    .from('profiles')
    .update({
      tournaments_played: allTournaments.length,
      tournaments_won: stats.tournamentsWon,
      mvps_won: stats.mvpsWon,
      ten_ratings: stats.tenRatingsCount,
    })
    .eq('id', userId);
}
