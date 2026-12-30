import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, CalendarCheck, Clock, CheckCircle2, Megaphone, FileText, Phone, GraduationCap } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import { formatDate } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import StatCard from '../../components/StatCard';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function StudentDashboard() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getStudentAnalytics()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading student dashboard..." />;

  const kpis = data?.kpis || {};
  const charts = data?.charts || {};
  const notices = data?.latestAnnouncements || [];
  const materials = data?.recentMaterials || [];
  const syllabus = data?.relevantSyllabus || [];
  const pyqs = data?.relevantPyqs || [];
  const faculty = data?.associatedFaculty || [];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Student Portal"
        title={`Welcome, ${user?.name || 'Student'}`}
        subtitle="Track your subject-wise attendance, assignment deadlines, published mid-sem marks, and notices."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => navigate('/student/materials')}>
              Study Materials
            </Button>
            <Button onClick={() => navigate('/student/assignments')}>
              Assignment Tracker
            </Button>
          </div>
        }
      />

      {/* Student Academic Enrollment Summary */}
      <div className="card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">{user?.name || 'Student'}</p>
            <p className="text-xs text-slate-500">Roll No: <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">{profile?.rollNo || '—'}</span></p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge tone="indigo">{profile?.department || user?.department || 'Computer Science'}</Badge>
          <Badge tone="slate">Batch {profile?.academicBatch || profile?.batch?.academicYear || '2026-2027'}</Badge>
          {profile?.session && <Badge tone="slate">Session {profile.session}</Badge>}
          <Badge tone="emerald">Semester {profile?.semester || 1}</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Subjects" value={kpis.totalSubjects ?? 0} subtitle="Enrolled this semester" icon={BookOpen} accent="indigo" />
        <StatCard title="Overall Attendance" value={`${kpis.overallAttendancePct ?? 0}%`} subtitle="Across all classes" icon={CalendarCheck} accent="emerald" />
        <StatCard title="Pending Assignments" value={kpis.pendingAssignments ?? 0} subtitle="Due for submission" icon={Clock} accent="amber" />
        <StatCard title="Completed Assignments" value={kpis.completedAssignments ?? 0} subtitle="Submitted online" icon={CheckCircle2} accent="sky" />
      </div>

      {/* Recharts Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Subject-Wise Attendance (%)</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.subjectAttendanceChart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="percentage" name="Attendance %" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Assignment Completion</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.assignmentCompletionChart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Assignments" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Mid-Sem Performance (%)</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.academicPerformanceChart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="score" name="Score %" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Latest Announcements */}
      <div className="card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-indigo-600" /> Latest Announcements
          </h2>
          <Button size="sm" variant="secondary" onClick={() => navigate('/student/announcements')}>
            View All
          </Button>
        </div>
        {notices.length === 0 ? (
          <p className="text-xs text-slate-500">No announcements available.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {notices.map((n) => (
              <div key={n._id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-1">
                  <Badge tone="indigo">{n.subject?.code || 'General'}</Badge>
                  <span className="text-[11px] text-slate-400">{formatDate(n.createdAt)}</span>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{n.title}</p>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{n.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Materials, Syllabus/PYQs & Associated Faculty */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-600" /> Study Materials
            </h2>
            <Button size="sm" variant="secondary" onClick={() => navigate('/student/materials')}>
              View All
            </Button>
          </div>
          {materials.length === 0 ? (
            <p className="text-xs text-slate-500">No study materials for your class yet.</p>
          ) : (
            <div className="space-y-2">
              {materials.map((m) => (
                <div key={m._id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{m.title}</p>
                  <p className="text-[11px] text-slate-500">{m.subject?.code || 'Material'} · {m.resourceType}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600" /> Syllabus & PYQs
            </h2>
            <Button size="sm" variant="secondary" onClick={() => navigate('/student/resources')}>
              View All
            </Button>
          </div>
          {syllabus.length === 0 && pyqs.length === 0 ? (
            <p className="text-xs text-slate-500">No syllabus or PYQs for your semester yet.</p>
          ) : (
            <div className="space-y-2">
              {syllabus.map((s) => (
                <div key={s._id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{s.title}</p>
                  <p className="text-[11px] text-slate-500">Syllabus · {s.subject?.code}</p>
                </div>
              ))}
              {pyqs.map((p) => (
                <div key={p._id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{p.title}</p>
                  <p className="text-[11px] text-slate-500">PYQ {p.year} · {p.subject?.code}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Phone className="w-4 h-4 text-indigo-600" /> Associated Faculty
            </h2>
            <Button size="sm" variant="secondary" onClick={() => navigate('/student/faculty')}>
              View All
            </Button>
          </div>
          {faculty.length === 0 ? (
            <p className="text-xs text-slate-500">No faculty linked yet.</p>
          ) : (
            <div className="space-y-2">
              {faculty.map((f) => (
                <div key={f._id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{f.user?.name || 'Professor'}</p>
                  <p className="text-[11px] text-slate-500 truncate">{f.designation} · {f.user?.email}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
