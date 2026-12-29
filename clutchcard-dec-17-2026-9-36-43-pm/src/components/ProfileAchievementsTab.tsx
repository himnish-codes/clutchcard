import { Check, Lock } from 'lucide-react';
import { ACHIEVEMENTS, AVATAR_RINGS, PlayerProgressionStats } from '../utils/progression';

export function ProfileAchievementsTab({ stats }: { stats: PlayerProgressionStats }) {
  return (
    <div className="space-y-2.5">
      {ACHIEVEMENTS.map((ach) => {
        const unlocked = ach.isUnlocked(stats);
        const ringObj = ach.rewardRingId ? AVATAR_RINGS[ach.rewardRingId] : null;
        return (
          <div
            key={ach.id}
            className={
              'p-4 rounded-2xl border flex items-center justify-between gap-3 ' +
              (unlocked
                ? 'bg-[#101319] border-white/10'
                : 'bg-[#101319]/50 border-white/5 opacity-65')
            }
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1.5">
                {unlocked ? (
                  <Check className="w-4 h-4 text-[#00E5FF] shrink-0" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                )}
                <h4 className="text-sm font-bold text-white truncate">{ach.title}</h4>
              </div>
              <p className="text-xs text-zinc-400 leading-snug">{ach.criteria}</p>
            </div>
            <div
              className={
                'shrink-0 px-3 py-2 rounded-xl border text-right min-w-[118px] ' +
                (unlocked
                  ? 'bg-[#00E5FF]/10 border-[#00E5FF]/50'
                  : 'bg-[#08090C] border-white/10')
              }
            >
              <p className="text-[10px] uppercase tracking-wider text-zinc-400">
                {unlocked ? 'Unlocked' : 'Reward'}
              </p>
              {ach.rewardTitle && (
                <p className="text-xs font-bold text-[#00E5FF]">{ach.rewardTitle}</p>
              )}
              {ringObj && (
                <p className="text-[10px] font-semibold text-amber-300">+ {ringObj.name} Ring</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
