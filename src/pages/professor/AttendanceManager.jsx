import { useState, useEffect, useCallback } from 'react';
import { Save, Download, CheckCircle2, XCircle, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import { ACADEMIC_CONFIG } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import DataTable from '../../components/DataTable';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AttendanceManager() {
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
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);

  const [roster, setRoster] = useState([]);
  const [sessionExists, setSessionExists] = useState(false);
  const [report, setReport] = useState([]);
  const [previousSessions, setPreviousSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.getBatches(), api.getSubjects()])
      .then(([bats, subs]) => {
        setBatches(bats);
        setSubjects(subs);
        if (bats.length) setBatchId(bats[0]._id);
        if (subs.length) setSubjectId(subs[0]._id);
        if (!subs.length) setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filteredSubjects = semester ? subjects.filter((s) => s.semester === Number(semester)) : subjects;

  useEffect(() => {
    if (filteredSubjects.length && !filteredSubjects.some((s) => s._id === subjectId)) {
      setSubjectId(filteredSubjects[0]._id);
    }
  }, [semester, subjects, filteredSubjects, subjectId]);

  const loadSessionAndReport = useCallback(async () => {
    if (!batchId || !subjectId || !date) return;
    setLoading(true);
    try {
      const [ses, rep] = await Promise.all([
        api.getAttendanceSession(batchId, subjectId, date, {
          department: branch,
          academicBatch,
          semester,
        }),
        api.getAttendanceSummary({ batchId, subjectId }),
      ]);
      setRoster(ses.roster || []);
      setSessionExists(ses.exists);
      setReport(rep.studentReport || []);
      setPreviousSessions(rep.sessions || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load attendance session');
    } finally {
      setLoading(false);
    }
  }, [batchId, subjectId, date, branch, academicBatch, semester]);

  useEffect(() => {
    loadSessionAndReport();
  }, [loadSessionAndReport]);

  const setStudentStatus = (studentId, status) => {
    setRoster((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, status } : r)));
  };

  const markAll = (status) => {
    setRoster((prev) => prev.map((r) => ({ ...r, status })));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.saveAttendance({
        batchId,
        subjectId,
        date,
        department: branch,
        academicBatch,
        semester: semester ? Number(semester) : undefined,
        records: roster,
      });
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
    { key: 'attendedClasses', label: 'Present Classes' },
    { key: 'absentClasses', label: 'Absent Classes' },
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
        subtitle="Select branch, batch, semester, subject, and date to mark Present/Absent or export attendance CSV."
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

      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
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
            {filteredSubjects.map((s) => (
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
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Student Roster ({roster.length} students)
                </h2>
                {sessionExists && <Badge tone="indigo">Editing Saved Record</Badge>}
              </div>
              {roster.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => markAll('Present')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-bold hover:bg-emerald-100"
                  >
                    Mark All Present
                  </button>
                  <button
                    type="button"
                    onClick={() => markAll('Absent')}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-bold hover:bg-rose-100"
                  >
                    Mark All Absent
                  </button>
                </div>
              )}
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {roster.map((stu) => (
                <div key={stu.studentId} className="px-5 py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{stu.name}</p>
                    <p className="text-xs font-mono text-slate-500">Roll No: {stu.rollNo}</p>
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

          {previousSessions.length > 0 && (
            <div className="card p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-600" /> Previous Attendance Records (Click to Edit)
              </h2>
              <div className="flex flex-wrap gap-2">
                {previousSessions.slice(0, 12).map((ses) => (
                  <button
                    key={ses._id}
                    type="button"
                    onClick={() => setDate(ses.date)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                      ses.date === date
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-300'
                    }`}
                  >
                    {ses.date} ({ses.subject?.code})
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Subject-Wise Attendance Summary</h2>
            <DataTable columns={reportColumns} rows={report} rowKey={(r) => r.studentId} />
          </div>
        </>
      )}
    </div>
  );
}
