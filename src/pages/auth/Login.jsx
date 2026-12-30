import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, ArrowRight, ShieldCheck, BookOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import Button from '../../components/Button';
import PasswordInput from '../../components/PasswordInput';

export default function Login() {
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const googleBtnRef = useRef(null);
  const googleBusyRef = useRef(false);

  const [portal, setPortal] = useState('professor');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current) return;

    let cancelled = false;
    const renderGoogleButton = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return false;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          if (googleBusyRef.current) return;
          if (!response?.credential) {
            setError('Google sign-in was cancelled or did not return a valid credential.');
            return;
          }
          googleBusyRef.current = true;
          setGoogleLoading(true);
          setError('');
          try {
            const { user, profile, needsRoleSelection } = await loginWithGoogle(response.credential);
            toast.success(`Welcome, ${user.name}!`);
            if (needsRoleSelection || user.roleConfirmed === false) {
              navigate('/onboarding', { replace: true });
            } else if (user.role === 'professor') {
              navigate('/professor/dashboard', { replace: true });
            } else {
              navigate(profile?.hasSelectedClass ? '/student/dashboard' : '/student/select-class', { replace: true });
            }
          } catch (err) {
            const msg = err?.message || 'Google sign-in failed. Please try again.';
            setError(msg);
            toast.error(msg);
          } finally {
            googleBusyRef.current = false;
            setGoogleLoading(false);
          }
        },
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'rectangular',
        text: 'continue_with',
        width: 360,
        logo_alignment: 'left',
      });
      return true;
    };

    if (!renderGoogleButton()) {
      const timer = setInterval(() => {
        if (renderGoogleButton()) clearInterval(timer);
      }, 250);
      return () => {
        cancelled = true;
        clearInterval(timer);
      };
    }

    return () => {
      cancelled = true;
    };
  }, [googleClientId, loginWithGoogle, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { user, profile } = await login(email, password);
      toast.success(`Welcome back, ${user.name}!`);
      if (user.role === 'professor') {
        navigate('/professor/dashboard');
      } else {
        navigate(profile?.hasSelectedClass ? '/student/dashboard' : '/student/select-class');
      }
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col lg:flex-row">
      <div className="lg:w-[46%] bg-gradient-to-br from-indigo-700 via-indigo-600 to-indigo-800 text-white p-8 sm:p-12 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">ClassMitra</h1>
              <p className="text-xs text-indigo-100">Smart Academic Management System</p>
            </div>
          </div>

          <div className="mt-12 max-w-md space-y-4">
            <h2 className="text-3xl font-extrabold leading-tight">
              Centralized College Classroom & Academic Workspace
            </h2>
            <p className="text-sm text-indigo-100 leading-relaxed">
              Manage study materials, assignments, attendance, mid-sem marks, announcements, syllabus, and PYQs in one unified platform.
            </p>
          </div>
        </div>

        <p className="text-xs text-indigo-200 mt-8">© 2026 ClassMitra · Smart Academic Management System</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Sign in to your portal</h2>
            <p className="text-sm text-slate-500 mt-1">Select your portal and enter your credentials to continue.</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'professor', label: 'Professor', Icon: ShieldCheck },
              { id: 'student', label: 'Student', Icon: BookOpen },
            ].map(({ id, label, Icon }) => {
              const isSelected = portal === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPortal(id)}
                  className={`p-3 rounded-xl border text-left hover:border-indigo-400 transition-colors ${
                    isSelected
                      ? 'border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 font-bold text-xs">
                    <Icon className="w-4 h-4" /> {label}
                  </div>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="card p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="Enter your email"
                autoComplete="off"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Password</label>
                <Link to="/forgot-password" className="text-xs font-semibold text-indigo-600 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <PasswordInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="new-password"
                required
              />
            </div>

            {error && <p className="text-xs text-rose-600 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 rounded-lg">{error}</p>}

            <Button type="submit" size="lg" className="w-full" disabled={loading || googleLoading}>
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>

            {googleClientId && (
              <div className="space-y-3 pt-1">
                <div className="relative flex items-center justify-center">
                  <span className="w-full border-t border-slate-200 dark:border-slate-800" />
                  <span className="px-3 text-[11px] font-medium text-slate-400 bg-white dark:bg-slate-900 whitespace-nowrap">
                    or continue with
                  </span>
                  <span className="w-full border-t border-slate-200 dark:border-slate-800" />
                </div>
                <div className={googleLoading ? 'opacity-60 pointer-events-none' : ''}>
                  <div ref={googleBtnRef} className="w-full flex justify-center min-h-[44px]" />
                </div>
                {googleLoading && (
                  <p className="text-xs text-center text-indigo-600 font-medium">Verifying Google account...</p>
                )}
              </div>
            )}

            <p className="text-xs text-center text-slate-500 pt-1">
              New to the college portal?{' '}
              <Link
                to={portal === 'professor' ? '/professor/register' : '/register'}
                className="font-semibold text-indigo-600 hover:underline"
              >
                {portal === 'professor' ? 'Create Professor account' : 'Create an account'}
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
