const TOKEN_KEY = 'sams_jwt_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) msg = data.error;
    } catch {
      // ignore non-json
    }
    throw new Error(msg);
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return res.json();
  }
  return res.text();
}

export const api = {
  // Auth
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  googleLogin: (credential) =>
    request('/auth/google', { method: 'POST', body: JSON.stringify({ credential }) }),
  completeGoogleOnboarding: (payload) =>
    request('/auth/google/onboarding', { method: 'POST', body: JSON.stringify(payload) }),
  sendResetOtp: (payload) =>
    request('/auth/forgot-password/send-otp', { method: 'POST', body: JSON.stringify(payload) }),
  verifyResetOtp: (payload) =>
    request('/auth/forgot-password/verify-otp', { method: 'POST', body: JSON.stringify(payload) }),
  resetPasswordWithOtp: (payload) =>
    request('/auth/forgot-password/reset', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => request('/auth/me'),
  updateProfile: (payload) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),

  // Academic Metadata
  getBatches: () => request('/academic/batches'),
  createBatch: (payload) => request('/academic/batches', { method: 'POST', body: JSON.stringify(payload) }),
  deleteBatch: (id) => request(`/academic/batches/${id}`, { method: 'DELETE' }),
  getSubjects: (batchId = '') => request(`/academic/subjects${batchId ? `?batchId=${batchId}` : ''}`),
  createSubject: (payload) => request('/academic/subjects', { method: 'POST', body: JSON.stringify(payload) }),
  deleteSubject: (id) => request(`/academic/subjects/${id}`, { method: 'DELETE' }),
  getStudents: (params = {}) => {
    const normalized = typeof params === 'string' ? (params ? { batchId: params } : {}) : params;
    const clean = Object.fromEntries(Object.entries(normalized).filter(([, v]) => v !== undefined && v !== ''));
    const q = new URLSearchParams(clean).toString();
    return request(`/academic/students${q ? `?${q}` : ''}`);
  },
  addStudent: (payload) => request('/academic/students', { method: 'POST', body: JSON.stringify(payload) }),
  deleteStudent: (id) => request(`/academic/students/${id}`, { method: 'DELETE' }),
  getProfessors: () => request('/academic/professors'),

  // Study Materials
  getMaterials: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/materials${q ? `?${q}` : ''}`);
  },
  createMaterial: (formData) => request('/materials', { method: 'POST', body: formData }),
  updateMaterial: (id, formData) => request(`/materials/${id}`, { method: 'PUT', body: formData }),
  deleteMaterial: (id) => request(`/materials/${id}`, { method: 'DELETE' }),

  // Assignments & Submissions
  getAssignments: () => request('/assignments'),
  createAssignment: (formData) => request('/assignments', { method: 'POST', body: formData }),
  deleteAssignment: (id) => request(`/assignments/${id}`, { method: 'DELETE' }),
  getSubmissions: (assignmentId = '') =>
    request(`/assignments/submissions${assignmentId ? `?assignmentId=${assignmentId}` : ''}`),
  submitAssignment: (assignmentId, formData) =>
    request(`/assignments/${assignmentId}/submit`, { method: 'POST', body: formData }),
  gradeSubmission: (submissionId, payload) =>
    request(`/assignments/submissions/${submissionId}/grade`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Attendance
  getAttendanceSession: (batchId, subjectId, date, extra = {}) => {
    const clean = Object.fromEntries(Object.entries(extra).filter(([, v]) => v !== undefined && v !== ''));
    const q = new URLSearchParams({ batchId, subjectId, date, ...clean }).toString();
    return request(`/attendance/session?${q}`);
  },
  saveAttendance: (payload) =>
    request('/attendance/session', { method: 'POST', body: JSON.stringify(payload) }),
  getAttendanceSummary: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/attendance/summary${q ? `?${q}` : ''}`);
  },
  exportAttendanceCsv: async (batchId = '', subjectId = '') => {
    const q = new URLSearchParams({ ...(batchId ? { batchId } : {}), ...(subjectId ? { subjectId } : {}) }).toString();
    const csv = await request(`/attendance/export${q ? `?${q}` : ''}`);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'attendance_report.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  // Marks
  getMarks: (batchId = '', subjectId = '', extra = {}) => {
    const clean = Object.fromEntries(
      Object.entries({ batchId, subjectId, ...extra }).filter(([, v]) => v !== undefined && v !== '')
    );
    const q = new URLSearchParams(clean).toString();
    return request(`/marks${q ? `?${q}` : ''}`);
  },
  saveMarksBulk: (payload) => request('/marks/bulk', { method: 'POST', body: JSON.stringify(payload) }),
  togglePublishMarks: (payload) => request('/marks/publish', { method: 'PUT', body: JSON.stringify(payload) }),

  // Announcements
  getAnnouncements: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/announcements${q ? `?${q}` : ''}`);
  },
  createAnnouncement: (payload) => request('/announcements', { method: 'POST', body: JSON.stringify(payload) }),
  updateAnnouncement: (id, payload) =>
    request(`/announcements/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteAnnouncement: (id) => request(`/announcements/${id}`, { method: 'DELETE' }),

  // Shared Resources (Syllabus & PYQs)
  getSyllabus: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/resources/syllabus${q ? `?${q}` : ''}`);
  },
  createSyllabus: (formData) => request('/resources/syllabus', { method: 'POST', body: formData }),
  deleteSyllabus: (id) => request(`/resources/syllabus/${id}`, { method: 'DELETE' }),

  getPyqs: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/resources/pyqs${q ? `?${q}` : ''}`);
  },
  createPyq: (formData) => request('/resources/pyqs', { method: 'POST', body: formData }),
  deletePyq: (id) => request(`/resources/pyqs/${id}`, { method: 'DELETE' }),

  // Analytics
  getProfessorAnalytics: (params = {}) => {
    const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''));
    const q = new URLSearchParams(clean).toString();
    return request(`/analytics/professor${q ? `?${q}` : ''}`);
  },
  getStudentAnalytics: () => request('/analytics/student'),
};
