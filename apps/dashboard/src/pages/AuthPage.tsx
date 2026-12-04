import React, { useState } from 'react';
import { api } from '../services/api';
import { AuthUser } from '../types';
import {
  Mail,
  Lock,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Eye,
  EyeOff,
  AlertCircle,
  UserPlus,
  LogIn
} from 'lucide-react';
import {
  VinxaCoastalEmblem,
  PalmCornerShadows,
  ConsentVerifiedStamp,
  WaveDoodle
} from '../components/ui/CoastalArtwork';

interface AuthPageProps {
  onAuthSuccess: (user: AuthUser) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onAuthSuccess }) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    if (mode === 'signup') {
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (confirmPassword && password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      const user =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register(email, password);
      onAuthSuccess(user);
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const user = await api.login('user@vinxa.live', 'Password123!');
      onAuthSuccess(user);
    } catch {
      try {
        const user = await api.register('user@vinxa.live', 'Password123!');
        onAuthSuccess(user);
      } catch (err: any) {
        setError(err.message || 'Unable to sign in right now. Please try again in a moment.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen text-[#232220] flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden">
      <PalmCornerShadows />

      <div className="w-full max-w-md space-y-6 relative z-10 my-6">
        {/* Coastal Scrapbook Hero Header */}
        <div className="text-center space-y-2.5">
          <div className="flex justify-center">
            <VinxaCoastalEmblem size={76} />
          </div>
          <h1 className="text-3xl sm:text-[34px] vx-retro-title uppercase tracking-tight pt-1">
            WELCOME TO VINXA
          </h1>
          <p className="text-base font-hand text-[#57534E]">
            Real-time multi-language meeting captions, decisions &amp; AI Copilot
          </p>
          <div className="flex justify-center">
            <WaveDoodle className="w-16 h-4 opacity-80" />
          </div>
        </div>

        {/* Hand-Inked Sketchbook Auth Card */}
        <div className="p-5 sm:p-7 vx-sketch-card space-y-5">
          {/* Segmented Mode Tabs on Recessed Sand Paper */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#E5DEC9] border-[1.5px] border-[#232220]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 rounded-lg text-sm font-hand flex items-center justify-center space-x-1.5 transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#88C9B9] text-[#232220] border-[1.5px] border-[#232220] font-bold shadow-[1.5px_2px_0px_rgba(35,34,32,0.18)]'
                  : 'text-[#57534E] hover:text-[#232220]'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`py-2 rounded-lg text-sm font-hand flex items-center justify-center space-x-1.5 transition cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[#88C9B9] text-[#232220] border-[1.5px] border-[#232220] font-bold shadow-[1.5px_2px_0px_rgba(35,34,32,0.18)]'
                  : 'text-[#57534E] hover:text-[#232220]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create Account</span>
            </button>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-[#E2725B]/15 border-[1.5px] border-[#E2725B] text-xs font-bold text-[#232220] flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-[#E2725B] shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-hand font-bold text-[#232220] block">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#57534E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full vx-sketch-input pl-10 pr-4 py-2.5 text-xs font-semibold"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-hand font-bold text-[#232220] block">
                Password{' '}
                {mode === 'signup' && (
                  <span className="text-[#57534E] font-normal text-xs">(min 8 chars)</span>
                )}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#57534E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full vx-sketch-input pl-10 pr-10 py-2.5 text-xs font-semibold"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[#232220] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div className="space-y-1.5">
                <label className="text-sm font-hand font-bold text-[#232220] block">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#57534E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full vx-sketch-input pl-10 pr-4 py-2.5 text-xs font-semibold"
                  />
                </div>
              </div>
            )}

            <div className="pt-1">
              <button
                type="submit"
                disabled={loading}
                className="w-full vx-torn-btn vx-torn-coral py-2.5"
              >
                <span>
                  {loading
                    ? mode === 'login'
                      ? 'Signing In...'
                      : 'Creating Account...'
                    : mode === 'login'
                    ? 'Sign In to Workspace'
                    : 'Create Vinxa Account'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Dashed Sketch Divider */}
          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-dashed border-[#232220]/30" />
            <span className="flex-shrink mx-3 text-xs font-hand text-[#57534E] uppercase tracking-wider">
              Or Instant Access
            </span>
            <div className="flex-grow border-t border-dashed border-[#232220]/30" />
          </div>

          <button
            type="button"
            onClick={handleQuickDemoLogin}
            disabled={loading}
            className="w-full vx-torn-btn vx-torn-sea py-2.5"
          >
            <Sparkles className="w-4 h-4 text-[#232220] shrink-0" />
            <span>Continue with Demo Workspace</span>
          </button>
        </div>

        <div className="flex items-center justify-center space-x-2 text-xs font-hand text-[#57534E] text-center">
          <ShieldCheck className="w-4 h-4 text-[#3B7A9E] shrink-0" />
          <span>Synced automatically with your Vinxa Live Chrome Extension</span>
        </div>
      </div>

      {/* Bottom-Right Coastal Privacy Stamp */}
      <div className="hidden sm:block fixed bottom-5 right-6 z-10">
        <ConsentVerifiedStamp />
      </div>
    </div>
  );
};
