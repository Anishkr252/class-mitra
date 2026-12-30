import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { getStudentSessions } from '../../utils/helpers';
import Button from '../../components/Button';
import PasswordInput from '../../components/PasswordInput';

const BTECH_BRANCHES = [
  'B.Tech CSE (Computer Science & Engineering)',
  'B.Tech CSE (AI & ML)',
  'B.Tech CSE (Data Science)',
  'B.Tech Information Technology (IT)',
  'B.Tech Electronics & Communication (ECE)',
  'B.Tech Electrical & Communication Engineering',
  'B.Tech Electrical Engineering (EE)',
  'B.Tech Electrical & Electronics (EEE)',
  'B.Tech Mechanical Engineering (ME)',
  'B.Tech Civil Engineering (CE)',
  'B.Tech Chemical Engineering',
  'B.Tech Aerospace Engineering',
  'B.Tech Biotechnology',
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const sessions = getStudentSessions();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    department: '',
    phone: '',
    session: '',
    rollNo: '',
    registrationNo: '',
    employeeId: '',
    designation: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(form.phone) || /^(\d)\1{9}$/.test(form.phone)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (form.role === 'student') {
      if (!/^\d{5}$/.test(form.rollNo) || /^0{5}$/.test(form.rollNo)) {
        setError('Please enter a valid 5-digit roll number.');
        return;
      }
      if (!/^\d{11}$/.test(form.registrationNo) || /^0{11}$/.test(form.registrationNo)) {
        setError('Please enter a valid 11-digit registration number.');
        return;
      }
    }
    setLoading(true);
    try {
      const user = await register(form);
      toast.success(`Registered successfully! Welcome, ${user.name}`);
      navigate(user.role === 'professor' ? '/professor/dashboard' : '/student/select-class');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto shadow-sm">
            <GraduationCap className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Join ClassMitra</h1>
          <p className="text-sm text-slate-500">Register as a Professor or Student to access your portal.</p>
        </div>

        <form onSubmit={handleSubmit} autoComplete="off" className="card p-6 space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {['student', 'professor'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setForm({ ...form, role: r })}
                className={`py-2 rounded-lg text-xs font-bold capitalize transition-colors ${
                  form.role === r
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field"
                placeholder="e.g. Anish Kumar"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-field"
                placeholder="name@gmail.com"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Password</label>
              <PasswordInput
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 6 characters"
                autoComplete="new-password"
                required
              />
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
            {form.role === 'student' ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Branch</label>
                  <select
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="input-field"
                    required
                  >
                    <option value="">Select Branch</option>
                    {BTECH_BRANCHES.map((branch) => (
                      <option key={branch} value={branch}>
                        {branch}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Session</label>
                  <select
                    value={form.session}
                    onChange={(e) => setForm({ ...form, session: e.target.value })}
                    className="input-field"
                    required
                  >
                    <option value="">Select Session</option>
                    {sessions.map((s) => (
                      <option key={s} value={s}>
                        {s}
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
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Designation</label>
                <select
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  className="input-field"
                  required
                >
                  <option value="">Select Designation</option>
                  {['Assistant Professor', 'Associate Professor', 'Professor', 'HOD', 'Lecturer'].map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {error && <p className="text-xs text-rose-600 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 rounded-lg">{error}</p>}

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            <span>{loading ? 'Creating account...' : 'Register'}</span>
            <ArrowRight className="w-4 h-4" />
          </Button>

          <p className="text-xs text-center text-slate-500">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
              Sign in here
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
