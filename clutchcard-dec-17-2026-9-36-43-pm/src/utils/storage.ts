import { Tournament } from '../types';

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
