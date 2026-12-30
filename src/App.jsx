import { Component } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { useAuth } from './hooks/useAuth';
import DashboardLayout from './layouts/DashboardLayout';
import LoadingSpinner from './components/LoadingSpinner';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ProfessorRegister from './pages/auth/ProfessorRegister';
import ForgotPassword from './pages/auth/ForgotPassword';
import GoogleOnboarding from './pages/auth/GoogleOnboarding';

import ProfessorDashboard from './pages/professor/ProfessorDashboard';
import SelectClass from './pages/professor/SelectClass';
import ClassManagement from './pages/professor/ClassManagement';
import StudentManagement from './pages/professor/StudentManagement';
import ClassroomMaterials from './pages/professor/ClassroomMaterials';
import AssignmentManager from './pages/professor/AssignmentManager';
import AttendanceManager from './pages/professor/AttendanceManager';
import MidSemMarks from './pages/professor/MidSemMarks';
import AnnouncementManager from './pages/professor/AnnouncementManager';

import StudentDashboard from './pages/student/StudentDashboard';
import StudyMaterials from './pages/student/StudyMaterials';
import AssignmentTracker from './pages/student/AssignmentTracker';
import AttendanceAndMarks from './pages/student/AttendanceAndMarks';
import StudentAnnouncements from './pages/student/StudentAnnouncements';
import FacultyContact from './pages/student/FacultyContact';

import SyllabusAndPyqs from './pages/shared/SyllabusAndPyqs';
import Profile from './pages/shared/Profile';

function ProtectedRoute({ allowedRole, requireClassSelection = true, children }) {
  const { user, profile, loading } = useAuth();
  if (loading) return <LoadingSpinner fullScreen label="Verifying session..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.roleConfirmed === false) return <Navigate to="/onboarding" replace />;
  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to={user.role === 'professor' ? '/professor/dashboard' : '/student/dashboard'} replace />;
  }
  if (requireClassSelection && user.role === 'student' && !profile?.hasSelectedClass) {
    return <Navigate to="/student/select-class" replace />;
  }
  return children;
}

function OnboardingRoute({ children }) {
  const { user, profile, loading } = useAuth();
  if (loading) return <LoadingSpinner fullScreen label="Verifying session..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.roleConfirmed !== false) {
    if (user.role === 'professor') return <Navigate to="/professor/dashboard" replace />;
    return <Navigate to={profile?.hasSelectedClass ? '/student/dashboard' : '/student/select-class'} replace />;
  }
  return children;
}

function HomeRedirect() {
  const { user, profile, loading } = useAuth();
  if (loading) return <LoadingSpinner fullScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.roleConfirmed === false) return <Navigate to="/onboarding" replace />;
  if (user.role === 'professor') {
    return <Navigate to="/professor/dashboard" replace />;
  }
  return <Navigate to={profile?.hasSelectedClass ? '/student/dashboard' : '/student/select-class'} replace />;
}

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
          <div className="card max-w-md w-full p-6 space-y-4 text-center">
            <h2 className="text-lg font-bold text-rose-600">Something went wrong</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-mono bg-slate-100 dark:bg-slate-800 p-3 rounded-lg break-words">
              {this.state.error.message || String(this.state.error)}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ error: null });
                window.location.href = '/login';
              }}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
            >
              Back to Sign In
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/professor/register" element={<ProfessorRegister />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route
              path="/onboarding"
              element={
                <OnboardingRoute>
                  <GoogleOnboarding />
                </OnboardingRoute>
              }
            />

            {/* Professor Routes */}
            <Route
              path="/professor/select-class"
              element={
                <ProtectedRoute allowedRole="professor" requireClassSelection={false}>
                  <SelectClass />
                </ProtectedRoute>
              }
            />
            <Route
              path="/professor"
              element={
                <ProtectedRoute allowedRole="professor">
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<ProfessorDashboard />} />
              <Route path="classes" element={<ClassManagement />} />
              <Route path="students" element={<StudentManagement />} />
              <Route path="materials" element={<ClassroomMaterials />} />
              <Route path="assignments" element={<AssignmentManager />} />
              <Route path="attendance" element={<AttendanceManager />} />
              <Route path="marks" element={<MidSemMarks />} />
              <Route path="announcements" element={<AnnouncementManager />} />
              <Route path="resources" element={<SyllabusAndPyqs />} />
              <Route path="profile" element={<Profile />} />
            </Route>

            {/* Student Routes */}
            <Route
              path="/student/select-class"
              element={
                <ProtectedRoute allowedRole="student" requireClassSelection={false}>
                  <SelectClass />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRole="student">
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<StudentDashboard />} />
              <Route path="materials" element={<StudyMaterials />} />
              <Route path="assignments" element={<AssignmentTracker />} />
              <Route path="attendance" element={<AttendanceAndMarks section="attendance" />} />
              <Route path="marks" element={<AttendanceAndMarks section="marks" />} />
              <Route path="attendance-marks" element={<AttendanceAndMarks />} />
              <Route path="announcements" element={<StudentAnnouncements />} />
              <Route path="faculty" element={<FacultyContact />} />
              <Route path="resources" element={<SyllabusAndPyqs />} />
              <Route path="profile" element={<Profile />} />
            </Route>

            <Route path="*" element={<HomeRedirect />} />
          </Routes>
          <Toaster position="top-right" />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
    </ErrorBoundary>
  );
}
