import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { useAuth } from './hooks/useAuth';
import DashboardLayout from './layouts/DashboardLayout';
import LoadingSpinner from './components/LoadingSpinner';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';

import ProfessorDashboard from './pages/professor/ProfessorDashboard';
import SelectClass from './pages/professor/SelectClass';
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
  const { user, loading, classSelected } = useAuth();
  if (loading) return <LoadingSpinner fullScreen label="Verifying session..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to={user.role === 'professor' ? '/professor/dashboard' : '/student/dashboard'} replace />;
  }
  if (requireClassSelection && user.role === 'professor' && !classSelected) {
    return <Navigate to="/professor/select-class" replace />;
  }
  return children;
}

function HomeRedirect() {
  const { user, loading, classSelected } = useAuth();
  if (loading) return <LoadingSpinner fullScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'professor') {
    return <Navigate to={classSelected ? '/professor/dashboard' : '/professor/select-class'} replace />;
  }
  return <Navigate to="/student/dashboard" replace />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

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
  );
}
