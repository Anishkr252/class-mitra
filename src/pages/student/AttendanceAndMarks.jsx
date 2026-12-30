import { useState, useEffect } from 'react';
import { CalendarCheck, Award } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import PageHeader from '../../components/PageHeader';
import Badge from '../../components/Badge';
import DataTable from '../../components/DataTable';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

export default function AttendanceAndMarks({ section = 'all' }) {
  const [attendance, setAttendance] = useState([]);
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getAttendanceSummary(), api.getMarks()])
      .then(([att, mrk]) => {
        setAttendance(Array.isArray(att) ? att : []);
        setMarks(Array.isArray(mrk) ? mrk : []);
      })
      .catch((err) => toast.error(err.message || 'Failed to load academic records'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading attendance & published marks..." />;

  const marksColumns = [
    { key: 'code', label: 'Code', render: (m) => <Badge tone="indigo">{m.subject?.code}</Badge> },
    { key: 'subject', label: 'Subject', render: (m) => <span className="font-semibold">{m.subject?.name}</span> },
    { key: 'examType', label: 'Exam Type' },
    {
      key: 'marksObtained',
      label: 'Marks',
      render: (m) => (
        <span className="font-bold text-slate-900 dark:text-white">
          {m.marksObtained} / {m.maxMarks}
        </span>
      ),
    },
    {
      key: 'pct',
      label: 'Percentage',
      render: (m) => {
        const pct = Math.round((m.marksObtained / (m.maxMarks || 30)) * 100);
        return <Badge tone={pct >= 75 ? 'emerald' : pct >= 50 ? 'indigo' : 'rose'}>{pct}%</Badge>;
      },
    },
  ];

  const showAttendance = section === 'all' || section === 'attendance';
  const showMarks = section === 'all' || section === 'marks';

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Academic Records"
        title={
          section === 'attendance'
            ? 'Subject-Wise Attendance'
            : section === 'marks'
            ? 'Published Mid-Sem Marks'
            : 'Attendance & Published Mid-Sem Marks'
        }
        subtitle={
          section === 'attendance'
            ? 'Track your subject-wise attendance percentage and class counts.'
            : section === 'marks'
            ? 'View mid-semester marks published by your professors.'
            : 'Track subject-wise attendance progress and view marks published by your professors.'
        }
      />

      {/* Subject-wise Attendance with Progress Bars */}
      {showAttendance && <div className="card p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <CalendarCheck className="w-4 h-4 text-indigo-600" /> Subject-Wise Attendance
        </h2>

        {attendance.length === 0 ? (
          <EmptyState title="No attendance records yet" description="Your subject attendance will appear once classes are marked." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {attendance.map((item) => (
              <div key={item.subjectId} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-indigo-600">{item.code}</span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{item.subject}</h3>
                  </div>
                  <Badge tone={item.percentage >= 75 ? 'emerald' : 'rose'}>{item.percentage}%</Badge>
                </div>

                <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      item.percentage >= 75 ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Total: {item.totalClasses}</span>
                  <span className="text-emerald-600 font-semibold">Attended: {item.attendedClasses}</span>
                  <span className="text-rose-600 font-semibold">Absent: {item.absentClasses}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>}

      {/* Published Mid-Sem Marks */}
      {showMarks && <div className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Award className="w-4 h-4 text-indigo-600" /> Published Mid-Semester Marks
        </h2>
        <DataTable
          columns={marksColumns}
          data={marks}
          emptyTitle="No published marks yet"
          emptyDescription="Marks will appear here once your professors publish them."
        />
      </div>}
    </div>
  );
}
