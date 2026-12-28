import { useEffect, useState } from 'react';
import { LogOut, Mail, ShieldCheck, Trophy, Award, User } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase';

interface ProfileData {
  username: string | null;
  avatar_url: string | null;
  tournaments_played: number;
  mvps_won: number;
}

interface ProfileViewProps {
  localTournamentCount: number;
}

export function ProfileView({ localTournamentCount }: ProfileViewProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
      else setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
      else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId: string) => {
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('username, avatar_url, tournaments_played, mvps_won')
      .eq('id', userId)
      .single();

    if (data) setProfile(data);
    setLoading(false);
  };

  const handleOAuthLogin = async (provider: 'google' | 'discord') => {
    setAuthMessage(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    });
    if (error) setAuthMessage(error.message);
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthMessage(null);

    const { error } = isSignUp
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setAuthMessage(error.message);
    } else if (isSignUp) {
      setAuthMessage('Account created! You can now sign in.');
    }
    setAuthLoading(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto py-16 text-center text-zinc-400 text-sm">
        Loading player profile...
      </div>
    );
  }

  // SIGNED-IN VIEW
  if (session) {
    const displayName =
      profile?.username ||
      session.user.user_metadata?.full_name ||
      session.user.user_metadata?.name ||
      session.user.email?.split('@')[0] ||
      'Clutch Player';

    const avatarUrl =
      profile?.avatar_url || session.user.user_metadata?.avatar_url;

    return (
      <div className="max-w-lg mx-auto space-y-6">
        <div className="p-6 rounded-2xl bg-[#101319] border border-white/[0.08] flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="w-14 h-14 rounded-full object-cover ring-2 ring-[#00E5FF]/50"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#00E5FF]/15 text-[#00E5FF] flex items-center justify-center ring-2 ring-[#00E5FF]/40">
                <User className="w-6 h-6" />
              </div>
            )}
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#00E5FF]">
                Verified Player
              </span>
              <h2 className="text-xl font-bold text-white">{displayName}</h2>
              <p className="text-xs text-zinc-400">{session.user.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.04] hover:bg-red-500/15 text-zinc-300 hover:text-red-400 border border-white/[0.08] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Lifetime Stats Grid */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-[#101319] border border-white/[0.08]">
            <div className="flex items-center gap-1.5 text-zinc-400 text-xs mb-1">
              <Trophy className="w-3.5 h-3.5 text-[#00E5FF]" />
              <span>Local Brackets</span>
            </div>
            <p className="text-2xl font-bold text-white">{localTournamentCount}</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#101319] border border-white/[0.08]">
            <div className="flex items-center gap-1.5 text-zinc-400 text-xs mb-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#00E5FF]" />
              <span>Cloud Played</span>
            </div>
            <p className="text-2xl font-bold text-white">
              {profile?.tournaments_played ?? 0}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#101319] border border-white/[0.08]">
            <div className="flex items-center gap-1.5 text-zinc-400 text-xs mb-1">
              <Award className="w-3.5 h-3.5 text-[#00E5FF]" />
              <span>MVPs Won</span>
            </div>
            <p className="text-2xl font-bold text-white">
              {profile?.mvps_won ?? 0}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // SIGNED-OUT LOGIN VIEW
  return (
    <div className="max-w-md mx-auto p-6 sm:p-8 rounded-2xl bg-[#101319] border border-white/[0.08] space-y-6">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-[#00E5FF]/10 border border-[#00E5FF]/30 text-[#00E5FF] flex items-center justify-center mx-auto">
          <User className="w-6 h-6" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#00E5FF]">
          Player Profile
        </p>
        <h2 className="text-2xl font-bold text-white">
          Sign in to ClutchCard
        </h2>
        <p className="text-sm text-zinc-400">
          Sync your brackets across devices, showcase your MVP cards, and track lifetime stats.
        </p>
      </div>

      {/* Social OAuth Buttons */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => handleOAuthLogin('google')}
          className="w-full min-h-[44px] px-4 rounded-xl bg-white text-[#08090C] hover:bg-zinc-200 font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors"
        >
          <span>Continue with Google</span>
        </button>

        <button
          type="button"
          onClick={() => handleOAuthLogin('discord')}
          className="w-full min-h-[44px] px-4 rounded-xl bg-[#5865F2] hover:bg-[#4752C4] text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors"
        >
          <span>Continue with Discord</span>
        </button>
      </div>

      <div className="relative flex py-1 items-center">
        <div className="flex-grow border-t border-white/[0.08]" />
        <span className="flex-shrink mx-3 text-xs text-zinc-500 uppercase">
          or with email
        </span>
        <div className="flex-grow border-t border-white/[0.08]" />
      </div>

      {/* Email Form */}
      <form onSubmit={handleEmailAuth} className="space-y-3">
        <input
          type="email"
          required
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#08090C] border border-white/[0.1] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#00E5FF]"
        />
        <input
          type="password"
          required
          minLength={6}
          placeholder="Password (min 6 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#08090C] border border-white/[0.1] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#00E5FF]"
        />

        {authMessage && (
          <p className="text-xs text-[#00E5FF] bg-[#00E5FF]/10 px-3 py-2 rounded-lg">
            {authMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={authLoading}
          className="w-full min-h-[44px] px-4 rounded-xl bg-[#00E5FF] hover:bg-[#2CEBFF] text-[#08090C] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          <Mail className="w-4 h-4" />
          <span>
            {authLoading
              ? 'Please wait...'
              : isSignUp
              ? 'Create Account'
              : 'Sign In with Email'}
          </span>
        </button>
      </form>

      <p className="text-center text-xs text-zinc-400">
        {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
        <button
          type="button"
          onClick={() => {
            setIsSignUp(!isSignUp);
            setAuthMessage(null);
          }}
          className="text-[#00E5FF] font-semibold hover:underline"
        >
          {isSignUp ? 'Sign In' : 'Sign Up'}
        </button>
      </p>
    </div>
  );
}
