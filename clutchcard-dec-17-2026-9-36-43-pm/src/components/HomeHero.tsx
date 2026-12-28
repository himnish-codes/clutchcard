import React from 'react';
import { Plus } from 'lucide-react';

interface HomeHeroProps {
  onCreateTournament: () => void;
  onBrowseTournaments: () => void;
  savedCount: number;
}

export const HomeHero: React.FC<HomeHeroProps> = ({
  onCreateTournament,
  onBrowseTournaments,
  savedCount,
}) => {
  return (
    <section className="relative overflow-hidden min-h-[calc(100vh-12rem)] flex flex-col items-center justify-center text-center px-4 py-12">
      {/* Subtle slow ambient radial glow behind headline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[44%] w-[440px] sm:w-[640px] h-[300px] sm:h-[380px] rounded-full blur-2xl animate-ambient-glow"
        style={{
          background:
            'radial-gradient(circle, rgba(0, 229, 255, 0.11) 0%, rgba(0, 229, 255, 0.035) 45%, rgba(0, 229, 255, 0) 74%)',
        }}
      />

      <div className="relative z-10 max-w-2xl mx-auto space-y-6">
        <h1 className="font-display text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-white leading-[1.02] text-balance">
          Ready to host your tournament?
        </h1>

        <p className="text-base sm:text-lg text-zinc-400 max-w-xl mx-auto leading-relaxed">
          Create brackets, track MVPs, and share hype match cards in seconds.
        </p>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onCreateTournament}
            className="min-h-[50px] px-7 rounded-xl bg-[#00E5FF] text-[#08090C] text-sm sm:text-base font-bold ring-1 ring-[#7CF2FF]/45 hover:bg-[#2CEBFF] hover:-translate-y-0.5 hover:ring-[#A3F7FF]/80 hover:shadow-[0_8px_32px_rgba(0,229,255,0.34)] active:translate-y-0 active:scale-[0.97] inline-flex items-center justify-center gap-2 transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] whitespace-nowrap shadow-[0_0_24px_rgba(0,229,255,0.2)]"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>New Tournament</span>
          </button>

          {savedCount > 0 && (
            <button
              type="button"
              onClick={onBrowseTournaments}
              className="min-h-[50px] px-6 rounded-xl border border-white/12 bg-[#101319] text-sm font-semibold text-zinc-200 hover:text-white hover:border-white/25 transition-colors whitespace-nowrap"
            >
              View Tournaments ({savedCount})
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
