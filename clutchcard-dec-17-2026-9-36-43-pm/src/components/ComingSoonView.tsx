import React from 'react';
import { LucideIcon } from 'lucide-react';

interface ComingSoonViewProps {
  icon: LucideIcon;
  title: string;
  headline: string;
  description: string;
}

export const ComingSoonView: React.FC<ComingSoonViewProps> = ({
  icon: Icon,
  title,
  headline,
  description,
}) => {
  return (
    <section className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-[#101319] border border-white/[0.08] p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#00E5FF]/10 border border-[#00E5FF]/25 text-[#00E5FF] flex items-center justify-center mx-auto">
          <Icon className="w-6 h-6" />
        </div>

        <div className="space-y-1.5">
          <p className="font-mono text-xs font-semibold tracking-wider text-[#00E5FF] uppercase">
            {title}
          </p>
          <h1 className="font-display text-3xl font-extrabold tracking-wide text-white text-balance">
            {headline}
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed pt-1">{description}</p>
        </div>
      </div>
    </section>
  );
};
