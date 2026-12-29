import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, ArrowRight, ShieldCheck, BookOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import Button from '../../components/Button';
import PasswordInput from '../../components/PasswordInput';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('prof@college.edu');
  const [password, setPassword] = useState('password123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}!`);
      navigate(user.role === 'professor' ? '/professor/select-class' : '/student/dashboard');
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
            <p className="text-sm text-slate-500 mt-1">Use your institutional credentials or quick demo accounts below.</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Demo Professor', demoEmail: 'prof@college.edu', Icon: ShieldCheck },
              { label: 'Demo Student', demoEmail: 'student@college.edu', Icon: BookOpen },
            ].map(({ label, demoEmail, Icon }) => {
              const isSelected = email.trim().toLowerCase() === demoEmail;
              return (
                <button
                  key={demoEmail}
                  type="button"
                  onClick={() => {
                    setEmail(demoEmail);
                    setPassword('password123');
                  }}
                  className={`p-3 rounded-xl border text-left hover:border-indigo-400 transition-colors ${
                    isSelected
                      ? 'border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 font-bold text-xs">
                    <Icon className="w-4 h-4" /> {label}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 truncate">{demoEmail}</p>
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
                required
              />
            </div>

            {error && <p className="text-xs text-rose-600 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 rounded-lg">{error}</p>}

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>

            <p className="text-xs text-center text-slate-500 pt-1">
              New to the college portal?{' '}
              <Link to="/register" className="font-semibold text-indigo-600 hover:underline">
                Create an account
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
