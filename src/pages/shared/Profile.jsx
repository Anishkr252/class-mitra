import { useState } from 'react';
import { Save, Shield, KeyRound, Mail, Phone, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import { getStudentSessions } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import PasswordInput from '../../components/PasswordInput';

export default function Profile() {
  const { user, profile, updateProfile } = useAuth();
  const initialPhone = (user?.phone || profile?.phone || '').replace(/\D/g, '');
  const sessions = getStudentSessions();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: initialPhone.length > 10 ? initialPhone.slice(-10) : initialPhone,
    department: user?.department || 'Computer Science',
    designation: profile?.designation || 'Associate Professor',
    office: profile?.office || '',
    semester: profile?.semester || 1,
    session: profile?.session || sessions[sessions.length - 1],
    rollNo: profile?.rollNo || '',
    registrationNo: profile?.registrationNo || '',
  });
  const [saving, setSaving] = useState(false);

  const [otpChannel, setOtpChannel] = useState('email');
  const [otpStep, setOtpStep] = useState(1);
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  const otpIdentifier = otpChannel === 'email' ? user?.email || '' : form.phone || '';

  const handleSave = async (e) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(form.phone) || /^(\d)\1{9}$/.test(form.phone)) {
      toast.error('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (user?.role === 'student') {
      if (!/^\d{5}$/.test(form.rollNo) || /^0{5}$/.test(form.rollNo)) {
        toast.error('Please enter a valid 5-digit roll number.');
        return;
      }
      if (!/^\d{11}$/.test(form.registrationNo) || /^0{11}$/.test(form.registrationNo)) {
        toast.error('Please enter a valid 11-digit registration number.');
        return;
      }
    }
    setSaving(true);
    try {
      await updateProfile(form);
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleSendPasswordOtp = async () => {
    if (otpChannel === 'phone' && (!/^[6-9]\d{9}$/.test(otpIdentifier) || /^(\d)\1{9}$/.test(otpIdentifier))) {
      toast.error('Please save a valid 10-digit mobile number first.');
      return;
    }
    setOtpLoading(true);
    try {
      const res = await api.sendResetOtp({ channel: otpChannel, identifier: otpIdentifier });
      setDevOtp(res.devOtp || '');
      setOtpStep(2);
      toast.success(res.message || 'OTP sent!');
    } catch (err) {
      toast.error(err.message || 'Failed to send OTP');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleChangePasswordWithOtp = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otpCode)) {
      toast.error('Please enter the 6-digit OTP.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setOtpLoading(true);
    try {
      const res = await api.resetPasswordWithOtp({
        channel: otpChannel,
        identifier: otpIdentifier,
        otp: otpCode,
        newPassword,
      });
      toast.success(res.message || 'Password changed successfully!');
      setOtpStep(1);
      setOtpCode('');
      setNewPassword('');
      setConfirmPassword('');
      setDevOtp('');
    } catch (err) {
      toast.error(err.message || 'Failed to change password');
    } finally {
      setOtpLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        breadcrumb="Account"
        title="Profile Management"
        subtitle="Manage your personal details and institutional contact information."
      />

      <form onSubmit={handleSave} className="card p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Personal Information</h2>
          </div>
          <Badge tone="indigo" className="capitalize">{user?.role}</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Full Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Email Address</label>
            <input type="email" value={user?.email || ''} disabled className="input-field opacity-60" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Mobile Number</label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
              className="input-field"
              placeholder="10-digit mobile number"
              required
            />
            {form.phone.length > 0 && form.phone.length < 10 && (
              <p className="text-[11px] text-amber-600 mt-1">{form.phone.length}/10 digits entered</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Department</label>
            <input
              type="text"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="input-field"
            />
          </div>

          {user?.role === 'professor' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Designation</label>
                <select
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  className="input-field"
                >
                  {['Assistant Professor', 'Associate Professor', 'Professor', 'HOD', 'Lecturer'].map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Office Room</label>
                <input
                  type="text"
                  value={form.office}
                  onChange={(e) => setForm({ ...form, office: e.target.value })}
                  className="input-field"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Session</label>
                <select
                  value={form.session}
                  onChange={(e) => setForm({ ...form, session: e.target.value })}
                  className="input-field"
                  required
                >
                  {sessions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Semester</label>
                <select
                  value={form.semester}
                  onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })}
                  className="input-field"
                  required
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                    <option key={sem} value={sem}>
                      Semester {sem}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Roll Number</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  value={form.rollNo}
                  onChange={(e) => setForm({ ...form, rollNo: e.target.value.replace(/\D/g, '').slice(0, 5) })}
                  className="input-field"
                  placeholder="5-digit roll number"
                  required
                />
                {form.rollNo.length > 0 && form.rollNo.length < 5 && (
                  <p className="text-[11px] text-amber-600 mt-1">{form.rollNo.length}/5 digits entered</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Registration Number</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={11}
                  value={form.registrationNo}
                  onChange={(e) => setForm({ ...form, registrationNo: e.target.value.replace(/\D/g, '').slice(0, 11) })}
                  className="input-field"
                  placeholder="11-digit registration number"
                  required
                />
                {form.registrationNo.length > 0 && form.registrationNo.length < 11 && (
                  <p className="text-[11px] text-amber-600 mt-1">{form.registrationNo.length}/11 digits entered</p>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end">
          <Button type="submit" icon={Save} disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>

      <div className="card p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Change Password via OTP</h2>
          </div>
          <Badge tone="slate">Gmail / Mobile OTP</Badge>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 max-w-sm">
          <button
            type="button"
            onClick={() => {
              setOtpChannel('email');
              setOtpStep(1);
              setDevOtp('');
            }}
            className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
              otpChannel === 'email'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Mail className="w-3.5 h-3.5" /> Gmail ({user?.email})
          </button>
          <button
            type="button"
            onClick={() => {
              setOtpChannel('phone');
              setOtpStep(1);
              setDevOtp('');
            }}
            className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
              otpChannel === 'phone'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Phone className="w-3.5 h-3.5" /> Mobile ({form.phone || 'Not set'})
          </button>
        </div>

        {otpStep === 1 ? (
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <p className="text-xs text-slate-500">
              Send a 6-digit OTP to your registered {otpChannel === 'email' ? 'Gmail/email' : 'mobile number'} to change your password.
            </p>
            <Button type="button" onClick={handleSendPasswordOtp} disabled={otpLoading}>
              {otpLoading ? 'Sending OTP...' : 'Send OTP'}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleChangePasswordWithOtp} className="space-y-4">
            <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-xs text-indigo-700 dark:text-indigo-300 flex items-center justify-between">
              <span>
                OTP sent to <strong>{otpIdentifier}</strong>
                {devOtp && <span className="ml-2 font-mono font-bold">(Dev OTP: {devOtp})</span>}
              </span>
              <button
                type="button"
                onClick={handleSendPasswordOtp}
                disabled={otpLoading}
                className="font-semibold underline"
              >
                Resend
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">6-Digit OTP</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="input-field"
                  placeholder="000000"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">New Password</label>
                <PasswordInput
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Confirm Password</label>
                <PasswordInput
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setOtpStep(1)}>
                Cancel
              </Button>
              <Button type="submit" icon={CheckCircle2} disabled={otpLoading}>
                {otpLoading ? 'Updating...' : 'Update Password'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
