import { FormEvent, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Heart,
  KeyRound,
  LogOut,
  Mail,
  Package,
  RefreshCw,
  ShieldCheck,
  Store,
  UserPlus,
  X,
} from 'lucide-react';
import { SindhoraCrestLogo } from './SindhoraArtwork';

export type EmailAuthMode = 'signin' | 'signup' | 'reset';

interface LoginModalProps {
  isOpen: boolean;
  activeApp?: 'selling' | 'manage';
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (name: string, email: string, password: string) => Promise<void>;
  onPasswordReset: (email: string) => Promise<void>;
  onResendVerification?: () => Promise<void>;
  onRefreshVerification?: () => Promise<void>;
  onLinkPassword?: (email: string, password: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenAccountTab?: () => void;
}

export function LoginModal({
  isOpen,
  activeApp = 'selling',
  user,
  authReady,
  isSigningIn,
  authError,
  onClose,
  onGoogleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onPasswordReset,
  onResendVerification,
  onRefreshVerification,
  onLinkPassword,
  onSignOut,
  onOpenAccountTab,
}: LoginModalProps) {
  const [localBusy, setLocalBusy] = useState(false);
  const [mode, setMode] = useState<EmailAuthMode>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localNotice, setLocalNotice] = useState('');
  const [localError, setLocalError] = useState('');

  const [showLinkPassword, setShowLinkPassword] = useState(false);
  const [linkPasswordValue, setLinkPasswordValue] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setLocalError('');
    setLocalNotice('');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const busy = isSigningIn || localBusy;
  const hasPasswordProvider = Boolean(
    user?.providerData?.some((p) => p.providerId === 'password')
  );

  const handleGoogleClick = async () => {
    setLocalError('');
    setLocalNotice('');
    setLocalBusy(true);
    try {
      await onGoogleSignIn();
    } finally {
      setLocalBusy(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError('');
    setLocalNotice('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setLocalError('Please enter a valid email address.');
      return;
    }

    if (mode !== 'reset' && password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }

    setLocalBusy(true);
    try {
      if (mode === 'signin') {
        await onEmailSignIn(cleanEmail, password);
      } else if (mode === 'signup') {
        await onEmailSignUp(displayName.trim() || cleanEmail.split('@')[0], cleanEmail, password);
        setLocalNotice(
          'Account created! A verification link was sent to your email so cloud sync can activate.'
        );
      } else {
        await onPasswordReset(cleanEmail);
        setLocalNotice(`Password reset link sent to ${cleanEmail}. Check your inbox.`);
      }
    } catch {
      // authError prop displays mapped Firebase message from parent
    } finally {
      setLocalBusy(false);
    }
  };

  const handleLinkPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user?.email || !onLinkPassword) return;
    setLocalError('');
    setLocalNotice('');

    if (linkPasswordValue.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }

    setLocalBusy(true);
    try {
      await onLinkPassword(user.email, linkPasswordValue);
      setLinkPasswordValue('');
      setShowLinkPassword(false);
      setLocalNotice('Password added! You can now sign in with Email & Password or Google.');
    } catch {
      // handled in authError
    } finally {
      setLocalBusy(false);
    }
  };

  const handleResendClick = async () => {
    if (!onResendVerification) return;
    setLocalError('');
    setLocalNotice('');
    setLocalBusy(true);
    try {
      await onResendVerification();
      setLocalNotice('Verification email sent. Please check your inbox and spam folder.');
    } catch {
      // authError prop displays mapped Firebase message from parent
    } finally {
      setLocalBusy(false);
    }
  };

  const handleRefreshVerificationClick = async () => {
    if (!onRefreshVerification) return;
    setLocalError('');
    setLocalNotice('');
    setLocalBusy(true);
    try {
      await onRefreshVerification();
    } finally {
      setLocalBusy(false);
    }
  };

  const handleSignOutClick = async () => {
    setLocalError('');
    setLocalNotice('');
    setLocalBusy(true);
    try {
      await onSignOut();
    } finally {
      setLocalBusy(false);
    }
  };

  const combinedError = localError || authError;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Sindhora Account Sign In"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-[#EAEAEA] rounded-2xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Obsidian & Gold Top Header */}
        <div className="bg-[#0D0D0E] text-white px-6 py-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <div className="space-y-1">
            <SindhoraCrestLogo />
            <p className="text-[11px] text-[#CFCAC0]">
              {user
                ? 'Signed in across Selling & Manage Apps'
                : activeApp === 'manage'
                ? 'Manage App Login · Email, Password & Google'
                : 'Member & Store Owner Access'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login modal"
            className="w-8 h-8 rounded-md border border-white/15 flex items-center justify-center text-[#CFCAC0] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          {!authReady ? (
            <div className="py-8 text-center text-xs text-[#666666]">
              Checking account session...
            </div>
          ) : user ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#F8F8F8] border border-[#EAEAEA] flex items-center gap-3.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User avatar'}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border border-[#E5B54F]"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-[#0D0D0E] text-[#E5B54F] font-bold flex items-center justify-center text-base">
                    {(user.displayName || user.email || 'S').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-[#141413] truncate">
                      {user.displayName || 'Sindhora Member'}
                    </h3>
                    {user.emailVerified && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#1C3D32] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-[#666666] truncate">{user.email}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A6761E] mt-1">
                    {user.emailVerified ? 'Cloud Sync Active' : 'Email Verification Pending'}
                  </p>
                </div>
              </div>

              {!user.emailVerified && (
                <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] space-y-2.5 text-xs text-[#92400E]">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
                    <p className="leading-relaxed">
                      Verify your email (<strong className="font-semibold">{user.email}</strong>)
                      using the link sent to your inbox to enable Firestore cloud order syncing.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {onResendVerification && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleResendClick}
                        className="flex-1 h-8 rounded-md bg-white border border-[#F59E0B] hover:bg-[#FEF3C7] text-[#92400E] text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                      >
                        Resend Email
                      </button>
                    )}
                    {onRefreshVerification && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleRefreshVerificationClick}
                        className="flex-1 h-8 rounded-md bg-[#111111] text-[#E5B54F] text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>I Verified · Refresh</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {combinedError && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                  {combinedError}
                </div>
              )}

              {localNotice && (
                <div className="p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#1C3D32]">
                  {localNotice}
                </div>
              )}

              {onLinkPassword && user.email && !hasPasswordProvider && (
                <div className="border border-[#EAEAEA] rounded-xl p-3.5 bg-[#FAFAFA] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#141413]">
                      <KeyRound className="w-4 h-4 text-[#A6761E]" />
                      <span>Add Password to This Account</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowLinkPassword((v) => !v)}
                      className="text-[11px] font-semibold text-[#A6761E] hover:underline cursor-pointer"
                    >
                      {showLinkPassword ? 'Cancel' : 'Set Password'}
                    </button>
                  </div>
                  {showLinkPassword && (
                    <form onSubmit={handleLinkPasswordSubmit} className="space-y-2">
                      <input
                        type="password"
                        value={linkPasswordValue}
                        onChange={(e) => setLinkPasswordValue(e.target.value)}
                        placeholder="Create password (min 6 characters)"
                        minLength={6}
                        required
                        className="w-full h-9 px-3 rounded-lg border border-[#E5E5E5] bg-white text-xs text-[#141413] focus:outline-none focus:border-[#111111]"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="w-full h-9 rounded-lg bg-[#111111] hover:bg-[#27272A] text-[#E5B54F] text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {busy ? 'Saving Password...' : 'Save Email Password'}
                      </button>
                    </form>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-2">
                {onOpenAccountTab && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAccountTab();
                    }}
                    className="w-full h-10 rounded-lg bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Open My Account & Orders
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSignOutClick}
                  className="w-full h-10 rounded-lg border border-[#E5E5E5] hover:bg-[#F8F8F8] text-[#141413] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <LogOut className="w-3.5 h-3.5 text-[#D93829]" />
                  <span>{busy ? 'Signing Out...' : 'Sign Out'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-xl font-medium text-[#141413]">
                  {activeApp === 'manage' ? 'Sign in to Sindhora Manage' : 'Welcome to Sindhora'}
                </h3>
                <p className="text-xs text-[#666666] mt-1 leading-relaxed">
                  {activeApp === 'manage'
                    ? 'Sign in with Email & Password or Google to sync live Firestore orders, custom tags, and store settings.'
                    : 'Sign in with Email & Password or Google to sync your wishlist, order history, and reseller profile.'}
                </p>
              </div>

              {/* Mode Switch Tabs */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F4F4F4] text-[11px] font-semibold">
                {(
                  [
                    { id: 'signin', label: 'Sign In' },
                    { id: 'signup', label: 'Create Account' },
                    { id: 'reset', label: 'Reset Password' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMode(item.id);
                      setLocalError('');
                      setLocalNotice('');
                    }}
                    className={`py-1.5 rounded-md transition-colors cursor-pointer ${
                      mode === item.id
                        ? 'bg-[#111111] text-[#E5B54F]'
                        : 'text-[#666666] hover:text-[#141413]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {combinedError && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] leading-relaxed">
                  {combinedError}
                </div>
              )}

              {localNotice && (
                <div className="p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#1C3D32] leading-relaxed">
                  {localNotice}
                </div>
              )}

              {/* Email & Password Form */}
              <form onSubmit={handleEmailSubmit} className="space-y-3">
                {mode === 'signup' && (
                  <div className="space-y-1">
                    <label
                      htmlFor="auth-display-name"
                      className="block text-[11px] font-semibold text-[#141413]"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-display-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Store Owner or Customer Name"
                      className="w-full h-10 px-3 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] text-xs text-[#141413] focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label
                    htmlFor="auth-email"
                    className="block text-[11px] font-semibold text-[#141413]"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#888888] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      autoComplete="email"
                      required
                      className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] text-xs text-[#141413] focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                </div>

                {mode !== 'reset' && (
                  <div className="space-y-1">
                    <label
                      htmlFor="auth-password"
                      className="block text-[11px] font-semibold text-[#141413]"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#888888] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                        minLength={6}
                        required
                        className="w-full h-10 pl-9 pr-10 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] text-xs text-[#141413] focus:outline-none focus:border-[#111111]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#777777] hover:text-[#141413] p-1 cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-10 rounded-lg bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {mode === 'signup' && <UserPlus className="w-4 h-4" />}
                  {mode === 'reset' && <Mail className="w-4 h-4" />}
                  {mode === 'signin' && <KeyRound className="w-4 h-4" />}
                  <span>
                    {busy
                      ? 'Please wait...'
                      : mode === 'signin'
                      ? 'Sign In with Email & Password'
                      : mode === 'signup'
                      ? 'Create Email Account'
                      : 'Send Password Reset Link'}
                  </span>
                </button>
              </form>

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-[#EAEAEA]" />
                <span className="shrink-0 mx-3 text-[10px] uppercase tracking-wider font-semibold text-[#888888]">
                  or
                </span>
                <div className="flex-grow border-t border-[#EAEAEA]" />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleClick}
                className="w-full h-10 rounded-lg bg-[#0D0D0E] hover:bg-[#1E1E22] text-white text-xs font-semibold flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60 shadow-sm"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.31-2.05 3.02l3.31 2.57c1.93-1.78 3.04-4.4 3.04-7.52 0-.72-.06-1.42-.19-2.09H12z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 22c2.7 0 4.96-.9 6.61-2.43l-3.31-2.57c-.92.62-2.1.99-3.3.99-2.54 0-4.69-1.71-5.46-4.01H3.12v2.64C4.76 19.89 8.12 22 12 22z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M6.54 13.98A5.99 5.99 0 0 1 6.22 12c0-.69.12-1.36.32-1.98V7.38H3.12A9.99 9.99 0 0 0 2 12c0 1.61.39 3.14 1.12 4.62l3.42-2.64z"
                  />
                  <path
                    fill="#4285F4"
                    d="M12 6.01c1.47 0 2.79.51 3.83 1.5l2.87-2.87C16.95 3.01 14.7 2 12 2 8.12 2 4.76 4.11 3.12 7.38l3.42 2.64C7.31 7.72 9.46 6.01 12 6.01z"
                  />
                </svg>
                <span>{busy ? 'Connecting Google Account...' : 'Continue with Google'}</span>
              </button>

              <div className="space-y-1.5 bg-[#F8F8F8] border border-[#EAEAEA] rounded-xl p-3 text-[11px] text-[#444444]">
                <div className="flex items-center gap-2">
                  <Heart className="w-3.5 h-3.5 text-[#A6761E] shrink-0" />
                  <span>Sync wishlist, order history &amp; Manage Studio access</span>
                </div>
                <div className="flex items-center gap-2">
                  <Package className="w-3.5 h-3.5 text-[#A6761E] shrink-0" />
                  <span>Auto-fill checkout &amp; track live parcel status</span>
                </div>
                <div className="flex items-center gap-2">
                  <Store className="w-3.5 h-3.5 text-[#A6761E] shrink-0" />
                  <span>Email/Password sign-in requires the provider enabled in Firebase Auth</span>
                </div>
              </div>

              <p className="text-[11px] text-[#777777] text-center flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1C3D32]" />
                <span>Secured by Firebase Authentication · Guest shopping always available</span>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
