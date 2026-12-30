import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  BookOpen,
  ClipboardList,
  Clock,
  CalendarCheck,
  Megaphone,
  Layers,
} from 'lucide-react';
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
  Legend,
} from 'recharts';
import { api } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { formatDate } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import StatCard from '../../components/StatCard';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function ProfessorDashboard() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getProfessorAnalytics()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading professor analytics..." />;

  const kpis = data?.kpis || {};
  const charts = data?.charts || {};
  const notices = data?.recentAnnouncements || [];
  const myClasses = data?.myClasses || [];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={profile?.designation || 'Professor Workspace'}
        title={user?.name ? `Welcome, ${user.name}` : 'Faculty Command Dashboard'}
        subtitle="Real-time overview of your classes, students, attendance, assignments, and academic performance."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => navigate('/professor/classes')}>
              Manage Classes
            </Button>
            <Button variant="secondary" onClick={() => navigate('/professor/attendance')}>
              Mark Attendance
            </Button>
            <Button onClick={() => navigate('/professor/assignments')}>
              Create Assignment
            </Button>
          </div>
        }
      />

      {/* Overview KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Total Branches / Classes" value={kpis.totalClasses ?? 0} subtitle="Active batches" icon={Layers} accent="indigo" />
        <StatCard title="Total Students" value={kpis.totalStudents ?? 0} subtitle="Enrolled across batches" icon={Users} accent="sky" />
        <StatCard title="Total Subjects" value={kpis.totalSubjects ?? 0} subtitle="Active curriculum" icon={BookOpen} accent="emerald" />
        <StatCard title="Active Assignments" value={kpis.activeAssignments ?? 0} subtitle="Published tasks" icon={ClipboardList} accent="amber" />
        <StatCard title="Today's Attendance" value={`${kpis.todaysAttendancePct ?? 0}%`} subtitle="Latest recorded rate" icon={CalendarCheck} accent="rose" />
      </div>

      {/* Recharts Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Attendance Overview (%)</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.attendanceOverview || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="attendance" name="Attendance %" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Assignment Submission Stats</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.assignmentStats || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="onTime" name="On Time" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="late" name="Late" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Student Performance (%)</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.performanceOverview || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="avgScore" name="Avg Mid-Sem %" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* My Classes / Manage Classes */}
      <div className="card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" /> My Classes / Manage Classes
          </h2>
          <Button size="sm" variant="secondary" onClick={() => navigate('/professor/classes')}>
            Manage Classes
          </Button>
        </div>

        {myClasses.length === 0 ? (
          <p className="text-xs text-slate-500">No academic classes created yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {myClasses.map((cls) => (
              <div key={cls._id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <Badge tone="indigo">{cls.code}</Badge>
                  <Badge tone="slate">Sem {cls.semester}</Badge>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{cls.name}</p>
                <p className="text-xs text-slate-500 mt-1">{cls.department} · {cls.academicYear}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Announcements */}
      <div className="card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-indigo-600" /> Recent Announcements
          </h2>
          <Button size="sm" variant="secondary" onClick={() => navigate('/professor/announcements')}>
            Manage Notices
          </Button>
        </div>

        {notices.length === 0 ? (
          <p className="text-xs text-slate-500">No announcements published yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {notices.map((n) => (
              <div key={n._id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <Badge tone="indigo">{n.subject?.code || 'All Subjects'}</Badge>
                  <span className="text-[11px] text-slate-400">{formatDate(n.createdAt)}</span>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{n.title}</p>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{n.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
