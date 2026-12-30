import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Calendar, Layers, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { ACADEMIC_CONFIG, getAcademicBatches, getCurrentAcademicYear, getAcademicBatchForSemester } from '../../utils/helpers';
import Button from '../../components/Button';

export default function SelectClass() {
  const { user, profile, updateProfile, markClassSelected } = useAuth();
  const navigate = useNavigate();
  const isProfessor = user?.role === 'professor';

  const branches = ACADEMIC_CONFIG.branches;
  const batches = getAcademicBatches();
  const [department, setDepartment] = useState(profile?.department || user?.department || branches[0]);
  const [academicBatch, setAcademicBatch] = useState(profile?.academicBatch || getCurrentAcademicYear());
  const [semester, setSemester] = useState(
    isProfessor ? profile?.teachingSemester || 5 : profile?.semester || 5
  );
  const [rollNo, setRollNo] = useState(profile?.rollNo || '');
  const [phone, setPhone] = useState(profile?.phone || user?.phone || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isProfessor && profile?.hasSelectedClass) {
      navigate('/student/dashboard', { replace: true });
    }
  }, [isProfessor, profile?.hasSelectedClass, navigate]);

  const handleContinue = async (e) => {
    e.preventDefault();
    if (!isProfessor) {
      const cleanRoll = rollNo.trim();
      const cleanPhone = phone.trim();
      if (!/^\d{5}$/.test(cleanRoll) || /^0{5}$/.test(cleanRoll)) {
        toast.error('Please enter a valid 5-digit roll number.');
        return;
      }
      if (!/^[6-9]\d{9}$/.test(cleanPhone) || /^(\d)\1{9}$/.test(cleanPhone)) {
        toast.error('Please enter a valid 10-digit mobile number.');
        return;
      }
    }
    setSaving(true);
    try {
      await updateProfile(
        isProfessor
          ? { academicBatch, teachingSemester: semester }
          : { department, academicBatch, semester, rollNo: rollNo.trim(), phone: phone.trim() }
      );
      markClassSelected();
      toast.success(`Opened Batch ${academicBatch} · Semester ${semester}`);
      navigate(isProfessor ? '/professor/dashboard' : '/student/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Failed to save selection');
    } finally {
      setSaving(false);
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
            Welcome, {user?.name || (isProfessor ? 'Professor' : 'Student')}
          </h1>
          <p className="text-sm text-slate-500">
            {isProfessor
              ? 'Choose the Academic Batch and Semester you want to manage in your portal.'
              : 'Choose your Academic Batch and Semester to open your student portal.'}
          </p>
        </div>

        <form onSubmit={handleContinue} className="card p-6 space-y-6">
          {!isProfessor && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-2">
                  Branch
                </label>
                <select value={department} onChange={(e) => setDepartment(e.target.value)} className="input-field" required>
                  {branches.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Roll Number (5 digits)</label>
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
                  <label className="block text-xs font-semibold mb-1">Mobile Number (10 digits)</label>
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
            </div>
          )}

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
              <Calendar className="w-4 h-4 text-indigo-600" /> Academic Batch
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {batches.map((b) => {
                const active = academicBatch === b;
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setAcademicBatch(b)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors ${
                      active
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-indigo-300'
                    }`}
                  >
                    Batch {b}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
              <Layers className="w-4 h-4 text-indigo-600" /> Select Semester
            </label>
            <div className="grid grid-cols-4 gap-2.5">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
                const active = Number(semester) === sem;
                return (
                  <button
                    key={sem}
                    type="button"
                    onClick={() => {
                      setSemester(sem);
                      if (!isProfessor && profile?.session) {
                        setAcademicBatch(getAcademicBatchForSemester(profile.session, sem));
                      }
                    }}
                    className={`py-2.5 rounded-xl border text-xs font-bold transition-colors ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-indigo-300'
                    }`}
                  >
                    Sem {sem}
                  </button>
                );
              })}
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={saving}>
            <span>{saving ? 'Loading Workspace...' : `Open Batch ${academicBatch} · Sem ${semester}`}</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
