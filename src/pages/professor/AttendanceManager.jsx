import { useState, useEffect, useCallback } from 'react';
import { Save, Download, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import DataTable from '../../components/DataTable';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AttendanceManager() {
  const { user, profile } = useAuth();
  const activeSem = profile?.teachingSemester;

  const [batches, setBatches] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [batchId, setBatchId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);

  const [roster, setRoster] = useState([]);
  const [sessionExists, setSessionExists] = useState(false);
  const [report, setReport] = useState([]);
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

  const loadSessionAndReport = useCallback(async () => {
    if (!batchId || !subjectId || !date) return;
    setLoading(true);
    try {
      const [ses, rep] = await Promise.all([
        api.getAttendanceSession(batchId, subjectId, date),
        api.getAttendanceSummary({ batchId, subjectId }),
      ]);
      setRoster(ses.roster || []);
      setSessionExists(ses.exists);
      setReport(rep.studentReport || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load attendance session');
    } finally {
      setLoading(false);
    }
  }, [batchId, subjectId, date]);

  useEffect(() => {
    loadSessionAndReport();
  }, [loadSessionAndReport]);

  const setStudentStatus = (studentId, status) => {
    setRoster((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, status } : r)));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.saveAttendance({ batchId, subjectId, date, records: roster });
      toast.success(sessionExists ? 'Attendance updated' : 'Attendance saved');
      loadSessionAndReport();
    } catch (err) {
      toast.error(err.message || 'Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  const reportColumns = [
    { key: 'rollNo', label: 'Roll No', render: (r) => <span className="font-mono text-xs font-bold">{r.rollNo}</span> },
    { key: 'name', label: 'Student Name', render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'totalClasses', label: 'Total Classes' },
    { key: 'attendedClasses', label: 'Attended' },
    { key: 'absentClasses', label: 'Absent' },
    {
      key: 'percentage',
      label: 'Attendance %',
      render: (r) => (
        <Badge tone={r.percentage >= 75 ? 'emerald' : 'rose'}>
          {r.percentage}%
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Attendance Management"
        title="Mark & Export Attendance"
        subtitle="Select batch, subject, and date to mark Present/Absent or export subject-wise attendance CSV."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={() => api.exportAttendanceCsv(batchId, subjectId)}>
              Export CSV
            </Button>
            <Button icon={Save} onClick={handleSave} disabled={saving || !roster.length}>
              {saving ? 'Saving...' : sessionExists ? 'Update Attendance' : 'Save Attendance'}
            </Button>
          </div>
        }
      />

      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Subject</label>
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="input-field">
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>{s.code} — {s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field" />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading student roster..." />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Student Roster ({roster.length} students)
              </h2>
              {sessionExists && <Badge tone="indigo">Editing Saved Record</Badge>}
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {roster.map((stu) => (
                <div key={stu.studentId} className="px-5 py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{stu.name}</p>
                    <p className="text-xs font-mono text-slate-500">{stu.rollNo}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setStudentStatus(stu.studentId, 'Present')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                        stu.status === 'Present'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Present
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudentStatus(stu.studentId, 'Absent')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                        stu.status === 'Absent'
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <XCircle className="w-3.5 h-3.5" /> Absent
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Subject-Wise Attendance Summary</h2>
            <DataTable columns={reportColumns} data={report} />
          </div>
        </>
      )}
    </div>
  );
}
