import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

// Jan 1, 2027 00:00:00 IST (+05:30)
const LAUNCH_TIME = new Date('2027-01-01T00:00:00+05:30').getTime();
// Active immediately tonight (Dec 31, 2026 9:30 PM IST) until midnight
const COUNTDOWN_START = new Date('2026-12-31T21:30:00+05:30').getTime();

export function LaunchCountdown({ children }: { children: React.ReactNode }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const isBypassed =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview') === 'emperor';

  const isCountdownActive = !isBypassed && now >= COUNTDOWN_START && now < LAUNCH_TIME;

  if (!isCountdownActive) {
    return <>{children}</>;
  }

  const remaining = Math.max(0, LAUNCH_TIME - now);
  const hours = Math.floor(remaining / (1000 * 60 * 60));
  const minutes = Math.floor((remaining / (1000 * 60)) % 60);
  const seconds = Math.floor((remaining / 1000) % 60);

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="min-h-screen bg-[#08090C] text-white flex flex-col items-center justify-center px-6 text-center relative overflow-hidden">
      {/* Ambient Cyan Glow */}
      <div className="w-80 h-80 rounded-full bg-[#00E5FF]/15 blur-[110px] absolute pointer-events-none" />

      <div className="relative z-10 max-w-lg space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#00E5FF]/10 border border-[#00E5FF]/35 text-[#00E5FF] text-xs font-bold uppercase tracking-widest">
          <Sparkles className="w-3.5 h-3.5" />
          <span>New Year&apos;s Drop</span>
        </div>

        <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-wide text-white leading-tight">
          v2.3 IS <span className="text-[#00E5FF]">COMING.</span>
        </h1>

        <p className="text-base sm:text-lg text-zinc-300 font-medium">
          Even newer, even bigger, even better.
        </p>

        {/* Live Ticking Timer */}
        <div className="grid grid-cols-3 gap-3 max-w-xs mx-auto pt-2">
          <div className="p-4 rounded-2xl bg-[#101319] border border-white/10">
            <p className="font-mono text-3xl sm:text-4xl font-extrabold text-[#00E5FF]">
              {pad(hours)}
            </p>
            <p className="text-[10px] uppercase tracking-widest text-zinc-400 mt-1">Hours</p>
          </div>
          <div className="p-4 rounded-2xl bg-[#101319] border border-white/10">
            <p className="font-mono text-3xl sm:text-4xl font-extrabold text-[#00E5FF]">
              {pad(minutes)}
            </p>
            <p className="text-[10px] uppercase tracking-widest text-zinc-400 mt-1">Mins</p>
          </div>
          <div className="p-4 rounded-2xl bg-[#101319] border border-white/10">
            <p className="font-mono text-3xl sm:text-4xl font-extrabold text-white">
              {pad(seconds)}
            </p>
            <p className="text-[10px] uppercase tracking-widest text-zinc-400 mt-1">Secs</p>
          </div>
        </div>

        <p className="text-xs text-zinc-500 pt-2">
          Unlocks automatically at 12:00 AM IST • CLUTCH<span className="text-[#00E5FF]">CARD</span>
        </p>
      </div>
    </div>
  );
}
