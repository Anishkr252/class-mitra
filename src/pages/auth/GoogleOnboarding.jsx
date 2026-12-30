import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, ShieldCheck, BookOpen, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { ACADEMIC_CONFIG, getAcademicBatches, getCurrentAcademicYear } from '../../utils/helpers';
import Button from '../../components/Button';

const DESIGNATIONS = ['Assistant Professor', 'Associate Professor', 'Professor', 'HOD', 'Lecturer'];

export default function GoogleOnboarding() {
  const { user, completeGoogleOnboarding, logout } = useAuth();
  const navigate = useNavigate();

  const branches = ACADEMIC_CONFIG.branches;
  const batches = getAcademicBatches();
  const semesters = ACADEMIC_CONFIG.semesters;

  const [role, setRole] = useState('student');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState(branches[0]);
  const [designation, setDesignation] = useState(DESIGNATIONS[0]);
  const [academicBatch, setAcademicBatch] = useState(getCurrentAcademicYear());
  const [semester, setSemester] = useState(1);
  const [rollNo, setRollNo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.trim();
    if (!/^[6-9]\d{9}$/.test(cleanPhone) || /^(\d)\1{9}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (role === 'student') {
      const cleanRoll = rollNo.trim();
      if (!/^\d{5}$/.test(cleanRoll) || /^0{5}$/.test(cleanRoll)) {
        setError('Please enter a valid 5-digit roll number.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload =
        role === 'professor'
          ? { role, phone: cleanPhone, department, designation }
          : { role, phone: cleanPhone, department, academicBatch, semester: Number(semester), rollNo: rollNo.trim() };

      const { user: updatedUser } = await completeGoogleOnboarding(payload);
      toast.success('Account setup complete!');
      navigate(updatedUser.role === 'professor' ? '/professor/dashboard' : '/student/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to complete onboarding.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto shadow-sm">
            <GraduationCap className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Complete Your ClassMitra Setup
          </h1>
          <p className="text-sm text-slate-500">
            Signed in as <span className="font-semibold text-slate-700 dark:text-slate-300">{user?.email}</span>. Choose your role and academic details to continue.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="card p-6 space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wider">
              Select Your Role
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { id: 'student', label: 'Student', Icon: BookOpen },
                { id: 'professor', label: 'Professor', Icon: ShieldCheck },
              ].map(({ id, label, Icon }) => {
                const active = role === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setRole(id)}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold text-xs">
                      <Icon className="w-4 h-4" /> {label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {role === 'student' ? (
            <>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Branch</label>
                <select value={department} onChange={(e) => setDepartment(e.target.value)} className="input-field" required>
                  {branches.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Batch</label>
                  <select value={academicBatch} onChange={(e) => setAcademicBatch(e.target.value)} className="input-field" required>
                    {batches.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Semester</label>
                  <select value={semester} onChange={(e) => setSemester(Number(e.target.value))} className="input-field" required>
                    {semesters.map((s) => (
                      <option key={s} value={s}>Semester {s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Roll Number (5 digits)</label>
                  <input
                    type="text"
                    value={rollNo}
                    onChange={(e) => setRollNo(e.target.value.replace(/\D/g, '').slice(0, 5))}
                    className="input-field"
                    placeholder="e.g. 24001"
                    maxLength={5}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Mobile Number (10 digits)</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    className="input-field"
                    placeholder="10-digit mobile"
                    maxLength={10}
                    required
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Designation</label>
                <select value={designation} onChange={(e) => setDesignation(e.target.value)} className="input-field" required>
                  {DESIGNATIONS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Department / Branch</label>
                  <select value={department} onChange={(e) => setDepartment(e.target.value)} className="input-field" required>
                    {branches.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Mobile Number (10 digits)</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    className="input-field"
                    placeholder="10-digit mobile"
                    maxLength={10}
                    required
                  />
                </div>
              </div>
            </>
          )}

          {error && <p className="text-xs text-rose-600 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 rounded-lg">{error}</p>}

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login', { replace: true });
              }}
              className="text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            >
              Use another account
            </button>
            <Button type="submit" size="lg" disabled={submitting}>
              <span>{submitting ? 'Saving...' : 'Complete Setup'}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
