import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Calendar, Layers, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { getAcademicBatches, getCurrentAcademicYear } from '../../utils/helpers';
import Button from '../../components/Button';

export default function SelectClass() {
  const { user, profile, updateProfile, markClassSelected } = useAuth();
  const navigate = useNavigate();

  const batches = getAcademicBatches();
  const [academicBatch, setAcademicBatch] = useState(profile?.academicBatch || getCurrentAcademicYear());
  const [teachingSemester, setTeachingSemester] = useState(profile?.teachingSemester || 5);
  const [saving, setSaving] = useState(false);

  const handleContinue = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ academicBatch, teachingSemester });
      markClassSelected();
      toast.success(`Opened Batch ${academicBatch} · Semester ${teachingSemester}`);
      navigate('/professor/dashboard', { replace: true });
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
            Welcome, {user?.name || 'Professor'}
          </h1>
          <p className="text-sm text-slate-500">
            Choose the Academic Batch and Semester you want to manage in your portal.
          </p>
        </div>

        <form onSubmit={handleContinue} className="card p-6 space-y-6">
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
                const active = Number(teachingSemester) === sem;
                return (
                  <button
                    key={sem}
                    type="button"
                    onClick={() => setTeachingSemester(sem)}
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
            <span>{saving ? 'Loading Workspace...' : `Open Batch ${academicBatch} · Sem ${teachingSemester}`}</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
