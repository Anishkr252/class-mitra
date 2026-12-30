import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  CalendarCheck,
  Award,
  Megaphone,
  FileText,
  Phone,
  LogOut,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  UserCircle,
  Layers,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { cn, getInitials } from '../utils/helpers';

const PROFESSOR_NAV = [
  { label: 'Dashboard', to: '/professor/dashboard', icon: LayoutDashboard },
  { label: 'My Classes', to: '/professor/classes', icon: Layers },
  { label: 'Manage Students', to: '/professor/students', icon: Users },
  { label: 'Attendance', to: '/professor/attendance', icon: CalendarCheck },
  { label: 'Classroom Materials', to: '/professor/materials', icon: BookOpen },
  { label: 'Assignments', to: '/professor/assignments', icon: ClipboardList },
  { label: 'Mid-Sem Marks', to: '/professor/marks', icon: Award },
  { label: 'Announcements', to: '/professor/announcements', icon: Megaphone },
  { label: 'Syllabus & PYQs', to: '/professor/resources', icon: FileText },
  { label: 'Profile', to: '/professor/profile', icon: UserCircle },
];

const STUDENT_NAV = [
  { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
  { label: 'My Profile', to: '/student/profile', icon: UserCircle },
  { label: 'Study Materials', to: '/student/materials', icon: BookOpen },
  { label: 'Assignments', to: '/student/assignments', icon: ClipboardList },
  { label: 'Attendance', to: '/student/attendance', icon: CalendarCheck },
  { label: 'Mid-Sem Marks', to: '/student/marks', icon: Award },
  { label: 'Announcements', to: '/student/announcements', icon: Megaphone },
  { label: 'Syllabus & PYQs', to: '/student/resources', icon: FileText },
  { label: 'Faculty Contact', to: '/student/faculty', icon: Phone },
];

export default function Sidebar({ collapsed, onToggleCollapse, onNavigate }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const items = user?.role === 'professor' ? PROFESSOR_NAV : STUDENT_NAV;

  const handleLogout = () => {
    logout();
    toast.success('Signed out');
    navigate('/login');
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 select-none">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="font-extrabold text-sm tracking-tight text-slate-900 dark:text-white truncate">
                ClassMitra
              </p>
              <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold capitalize">
                {user?.role} Portal
              </p>
            </div>
          )}
        </div>
        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Toggle sidebar"
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Nav Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-indigo-50/70 dark:hover:bg-slate-800 hover:text-indigo-700 dark:hover:text-white'
                )
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Profile + Logout */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800 space-y-2 shrink-0">
        {!collapsed && (
          <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {getInitials(user?.name)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{user?.name}</p>
              <p className="text-[11px] text-slate-500 truncate">{user?.department}</p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center lg:justify-start gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );
}
