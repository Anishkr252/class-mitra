import { useState, useEffect, useCallback } from 'react';
import { Save, Send, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { ACADEMIC_CONFIG } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function MidSemMarks() {
  const { profile } = useAuth();
  const activeSem = profile?.hasSelectedClass ? profile?.teachingSemester : null;

  const branches = ACADEMIC_CONFIG.branches;
  const academicBatches = ACADEMIC_CONFIG.getBatches();
  const semesters = ACADEMIC_CONFIG.semesters;

  const [batches, setBatches] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [branch, setBranch] = useState('');
  const [academicBatch, setAcademicBatch] = useState('');
  const [semester, setSemester] = useState('');
  const [batchId, setBatchId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [maxMarks, setMaxMarks] = useState(30);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.getBatches(), api.getSubjects()])
      .then(([bats, subs]) => {
        const filteredSubs = activeSem ? subs.filter((s) => s.semester === activeSem) : subs;
        const semBats = activeSem ? bats.filter((b) => b.semester === activeSem) : bats;
        const effectiveBats = semBats.length > 0 ? semBats : bats;
        setBatches(effectiveBats);
        setSubjects(filteredSubs);
        setBatchId(effectiveBats[0]?._id || '');
        setSubjectId(filteredSubs[0]?._id || '');
        if (!filteredSubs.length) setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [activeSem]);

  const loadMarks = useCallback(async () => {
    if (!batchId || !subjectId) return;
    setLoading(true);
    try {
      const data = await api.getMarks(batchId, subjectId, {
        department: branch,
        academicBatch,
        semester,
      });
      setRows(data);
      if (data.length && data[0].maxMarks) setMaxMarks(data[0].maxMarks);
    } catch (err) {
      toast.error(err.message || 'Failed to load marks');
    } finally {
      setLoading(false);
    }
  }, [batchId, subjectId, branch, academicBatch, semester]);

  useEffect(() => {
    loadMarks();
  }, [loadMarks]);

  const isPublished = rows.length > 0 && rows.every((r) => r.published);

  const handleMarkChange = (studentId, val) => {
    const num = Math.max(0, Math.min(Number(maxMarks) || 30, Number(val) || 0));
    setRows((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, marksObtained: num } : r)));
  };

  const handleSave = async (publishState = isPublished) => {
    setSaving(true);
    try {
      await api.saveMarksBulk({
        batchId,
        subjectId,
        maxMarks: Number(maxMarks) || 30,
        published: publishState,
        entries: rows.map((r) => ({ studentId: r.studentId, marksObtained: r.marksObtained })),
      });
      toast.success(publishState ? 'Marks saved & published to students' : 'Marks saved as draft');
      loadMarks();
    } catch (err) {
      toast.error(err.message || 'Failed to save marks');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async () => {
    try {
      const next = !isPublished;
      await api.togglePublishMarks({ batchId, subjectId, published: next });
      toast.success(next ? 'Marks published to students!' : 'Marks hidden from students');
      loadMarks();
    } catch (err) {
      toast.error(err.message || 'Failed to update publish status');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Mid-Sem Marks Management"
        title="Enter & Publish Mid-Sem Marks"
        subtitle="Record student marks, configure maximum marks, and publish results to student portals."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              icon={isPublished ? EyeOff : Send}
              onClick={handleTogglePublish}
              disabled={!rows.length}
            >
              {isPublished ? 'Unpublish Marks' : 'Publish Marks'}
            </Button>
            <Button icon={Save} onClick={() => handleSave(isPublished)} disabled={saving || !rows.length}>
              {saving ? 'Saving...' : 'Save Marks'}
            </Button>
          </div>
        }
      />

      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Branch</label>
          <select value={branch} onChange={(e) => setBranch(e.target.value)} className="input-field">
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Batch</label>
          <select value={academicBatch} onChange={(e) => setAcademicBatch(e.target.value)} className="input-field">
            <option value="">All Batches</option>
            {academicBatches.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Semester</label>
          <select value={semester} onChange={(e) => setSemester(e.target.value)} className="input-field">
            <option value="">All Semesters</option>
            {semesters.map((s) => (
              <option key={s} value={s}>Semester {s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Subject</label>
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="input-field">
            {(semester ? subjects.filter((s) => s.semester === Number(semester)) : subjects).map((s) => (
              <option key={s._id} value={s._id}>{s.code} — {s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Maximum Marks</label>
          <input
            type="number"
            min="1"
            max="100"
            value={maxMarks}
            onChange={(e) => setMaxMarks(e.target.value)}
            className="input-field"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading marks sheet..." />
      ) : (
        <div className="card overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-sm font-bold text-slate-900 dark:text-white">Students ({rows.length})</span>
            <Badge tone={isPublished ? 'emerald' : 'amber'}>
              {isPublished ? 'Published to Students' : 'Draft (Hidden from Students)'}
            </Badge>
          </div>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 text-[11px] font-bold uppercase text-slate-500">
                <th className="px-5 py-3">Roll No</th>
                <th className="px-5 py-3">Student Name</th>
                <th className="px-5 py-3">Marks Obtained</th>
                <th className="px-5 py-3">Percentage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {rows.map((row) => {
                const pct = Math.round((row.marksObtained / (Number(maxMarks) || 30)) * 100);
                return (
                  <tr key={row.studentId}>
                    <td className="px-5 py-3 font-mono text-xs font-bold">{row.rollNo}</td>
                    <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">{row.name}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          max={maxMarks}
                          value={row.marksObtained}
                          onChange={(e) => handleMarkChange(row.studentId, e.target.value)}
                          className="input-field w-24 py-1.5"
                        />
                        <span className="text-xs text-slate-400">/ {maxMarks}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <Badge tone={pct >= 75 ? 'emerald' : pct >= 50 ? 'indigo' : 'rose'}>{pct}%</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
