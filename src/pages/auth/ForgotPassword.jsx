import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Mail, Phone, KeyRound, ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import Button from '../../components/Button';
import PasswordInput from '../../components/PasswordInput';

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [channel, setChannel] = useState('email');
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState(1); // 1: request OTP, 2: verify OTP, 3: set new password
  const [maskedTarget, setMaskedTarget] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (channel === 'phone' && (!/^[6-9]\d{9}$/.test(identifier) || /^(\d)\1{9}$/.test(identifier))) {
      setError('Please enter a valid 10-digit registered mobile number.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.sendResetOtp({ channel, identifier });
      setMaskedTarget(res.maskedTarget || identifier);
      setDevOtp(res.devOtp || '');
      setStep(2);
      toast.success(res.message || 'OTP sent!');
    } catch (err) {
      setError(err.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(otp)) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    setLoading(true);
    try {
      await api.verifyResetOtp({ channel, identifier, otp });
      setStep(3);
      toast.success('OTP verified! Now set your new password.');
    } catch (err) {
      setError(err.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.resetPasswordWithOtp({ channel, identifier, otp, newPassword });
      toast.success(res.message || 'Password changed successfully!');
      navigate('/login');
    } catch (err) {
      setError(err.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto shadow-sm">
            <GraduationCap className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Reset Password</h1>
          <p className="text-sm text-slate-500">
            Student & Professor Portal — Verify via OTP on your registered Gmail or mobile number.
          </p>
        </div>

        <div className="card p-6 space-y-5">
          {/* Step indicator */}
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span className={step >= 1 ? 'text-indigo-600' : ''}>1. Send OTP</span>
            <span className={step >= 2 ? 'text-indigo-600' : ''}>2. Verify OTP</span>
            <span className={step >= 3 ? 'text-indigo-600' : ''}>3. New Password</span>
          </div>

          {step === 1 && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setChannel('email');
                    setIdentifier('');
                    setError('');
                  }}
                  className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    channel === 'email'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" /> Gmail / Email
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChannel('phone');
                    setIdentifier('');
                    setError('');
                  }}
                  className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    channel === 'phone'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" /> Mobile Number
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  {channel === 'email' ? 'Registered Gmail / Email' : 'Registered 10-Digit Mobile Number'}
                </label>
                {channel === 'email' ? (
                  <input
                    type="email"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="input-field"
                    placeholder="name@gmail.com"
                    required
                  />
                ) : (
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    className="input-field"
                    placeholder="10-digit mobile number"
                    required
                  />
                )}
              </div>

              {error && <p className="text-xs text-rose-600 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 rounded-lg">{error}</p>}

              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                <span>{loading ? 'Sending OTP...' : 'Send OTP'}</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-xs text-indigo-700 dark:text-indigo-300">
                OTP sent to <span className="font-bold">{maskedTarget}</span> (valid for 10 minutes).
                {devOtp && (
                  <span className="block mt-1 font-mono font-bold text-indigo-800 dark:text-indigo-200">
                    Dev OTP: {devOtp}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Enter 6-Digit OTP</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="input-field tracking-widest text-center font-bold text-base"
                  placeholder="000000"
                  required
                />
              </div>

              {error && <p className="text-xs text-rose-600 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 rounded-lg">{error}</p>}

              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                <span>{loading ? 'Verifying...' : 'Verify OTP'}</span>
                <CheckCircle2 className="w-4 h-4" />
              </Button>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setOtp('');
                    setError('');
                  }}
                  className="text-slate-500 hover:text-indigo-600 font-medium inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Change {channel === 'email' ? 'Email' : 'Mobile'}
                </button>
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={loading}
                  className="text-indigo-600 font-semibold hover:underline"
                >
                  Resend OTP
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">New Password</label>
                <PasswordInput
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Confirm New Password</label>
                <PasswordInput
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  required
                />
              </div>

              {error && <p className="text-xs text-rose-600 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 rounded-lg">{error}</p>}

              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                <KeyRound className="w-4 h-4" />
                <span>{loading ? 'Updating Password...' : 'Change Password'}</span>
              </Button>
            </form>
          )}

          <p className="text-xs text-center text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800">
            Remember your password?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
