import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Users, Plus, Eye, Trash2, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import { ACADEMIC_CONFIG } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

export default function StudentManagement() {
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [batchId, setBatchId] = useState(() => searchParams.get('batchId') || '');
  const [branch, setBranch] = useState(() => searchParams.get('department') || '');
  const [academicBatch, setAcademicBatch] = useState(() => searchParams.get('academicBatch') || '');
  const [semester, setSemester] = useState(() => searchParams.get('semester') || '');
  const [search, setSearch] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [viewTarget, setViewTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const branches = ACADEMIC_CONFIG.branches;
  const batches = ACADEMIC_CONFIG.getBatches();
  const semesters = ACADEMIC_CONFIG.semesters;

  const [form, setForm] = useState({
    name: '',
    rollNo: '',
    email: '',
    phone: '',
    department: branch || branches[0],
    academicBatch: academicBatch || batches[batches.length - 1],
    semester: Number(semester) || 1,
    batchId: batchId || '',
  });

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const [list, clsList] = await Promise.all([
        api.getStudents({
          batchId,
          department: branch,
          academicBatch,
          semester,
          search,
        }),
        api.getBatches(),
      ]);
      setStudents(list);
      setClasses(clsList);
    } catch (err) {
      toast.error(err.message || 'Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [batchId, branch, academicBatch, semester, search]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const openAddModal = () => {
    setForm({
      name: '',
      rollNo: '',
      email: '',
      phone: '',
      department: branch || branches[0],
      academicBatch: academicBatch || batches[batches.length - 1],
      semester: Number(semester) || 1,
      batchId: batchId || classes[0]?._id || '',
    });
    setAddOpen(true);
  };

  const handleAddStudent = async (e, keepOpen = false) => {
    e.preventDefault();
    if (!/^\d{5}$/.test(form.rollNo) || /^0{5}$/.test(form.rollNo)) {
      toast.error('Please enter a valid 5-digit roll number.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(form.phone) || /^(\d)\1{9}$/.test(form.phone)) {
      toast.error('Please enter a valid 10-digit mobile number.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.addStudent(form);
      toast.success(res.message || 'Student added');
      if (keepOpen) {
        setForm((f) => ({ ...f, name: '', rollNo: '', email: '', phone: '' }));
      } else {
        setAddOpen(false);
      }
      loadStudents();
    } catch (err) {
      toast.error(err.message || 'Failed to add student');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteStudent(deleteTarget._id);
      toast.success('Student removed');
      loadStudents();
    } catch (err) {
      toast.error(err.message || 'Failed to remove student');
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Student',
      render: (s) => (
        <div>
          <p className="font-bold text-slate-900 dark:text-white">{s.user?.name || '—'}</p>
          <p className="text-[11px] text-slate-500">{s.user?.email || '—'}</p>
        </div>
      ),
    },
    { key: 'rollNo', label: 'Roll No', render: (s) => <Badge tone="indigo">{s.rollNo}</Badge> },
    { key: 'branch', label: 'Branch', render: (s) => <span className="text-xs">{s.department || '—'}</span> },
    { key: 'batch', label: 'Batch', render: (s) => <Badge tone="slate">{s.academicBatch || s.batch?.academicYear || '—'}</Badge> },
    { key: 'semester', label: 'Semester', render: (s) => <Badge tone="emerald">Sem {s.semester}</Badge> },
    { key: 'phone', label: 'Mobile', render: (s) => <span className="text-xs">{s.phone || s.user?.phone || '—'}</span> },
    {
      key: 'actions',
      label: 'Actions',
      render: (s) => (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewTarget(s)}
            title="View Student Details"
            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(s)}
            title="Delete Student"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Class Directory"
        title="Manage Students"
        subtitle="Add, link, view, filter, and manage students for your classes without altering student credentials."
        actions={
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
              <Users className="w-4 h-4" /> {students.length} Students
            </div>
            <Button icon={Plus} onClick={openAddModal}>
              Add Student
            </Button>
          </div>
        }
      />

      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or roll no..."
            className="input-field pl-9"
          />
        </div>
        <select value={batchId} onChange={(e) => setBatchId(e.target.value)} className="input-field">
          <option value="">All Classes</option>
          {classes.map((c) => (
            <option key={c._id} value={c._id}>
              {c.code} — Sem {c.semester}
            </option>
          ))}
        </select>
        <select value={branch} onChange={(e) => setBranch(e.target.value)} className="input-field">
          <option value="">All Branches</option>
          {branches.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <select value={academicBatch} onChange={(e) => setAcademicBatch(e.target.value)} className="input-field">
          <option value="">All Batches</option>
          {batches.map((b) => (
            <option key={b} value={b}>
              Batch {b}
            </option>
          ))}
        </select>
        <select value={semester} onChange={(e) => setSemester(e.target.value)} className="input-field">
          <option value="">All Semesters (1–8)</option>
          {semesters.map((sem) => (
            <option key={sem} value={sem}>
              Semester {sem}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading students..." />
      ) : students.length === 0 ? (
        <div className="card p-6">
          <EmptyState title="No students match filters" description="Add a student or clear your filters." />
        </div>
      ) : (
        <DataTable columns={columns} rows={students} rowKey={(s) => s._id} />
      )}

      {/* Add / Link Student Modal */}
      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Add / Link Student to Class">
        <form onSubmit={(e) => handleAddStudent(e, false)} className="space-y-4">
          <p className="text-xs text-slate-500">
            If the student already has a ClassMitra account, their existing account will be linked automatically. Otherwise, an invitation record is created.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Student Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field"
                placeholder="Full Name"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Roll Number</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={form.rollNo}
                onChange={(e) => setForm({ ...form, rollNo: e.target.value.replace(/\D/g, '').slice(0, 5) })}
                className="input-field"
                placeholder="5-digit roll number"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email Address</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-field"
                placeholder="student@gmail.com"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Mobile Number</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                className="input-field"
                placeholder="10-digit mobile number"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Class</label>
              <select
                value={form.batchId}
                onChange={(e) => setForm({ ...form, batchId: e.target.value })}
                className="input-field"
              >
                {classes.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Branch</label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="input-field"
              >
                {branches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Batch</label>
              <select
                value={form.academicBatch}
                onChange={(e) => setForm({ ...form, academicBatch: e.target.value })}
                className="input-field"
              >
                {batches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Semester</label>
              <select
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })}
                className="input-field"
              >
                {semesters.map((sem) => (
                  <option key={sem} value={sem}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button
              type="button"
              variant="secondary"
              icon={UserPlus}
              disabled={saving}
              onClick={(e) => handleAddStudent(e, true)}
            >
              Save & Add Another
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Add Student'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* View Student Details Modal (read-only) */}
      <Modal isOpen={Boolean(viewTarget)} onClose={() => setViewTarget(null)} title="Student Details">
        {viewTarget && (
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <div>
                <p className="text-[11px] text-slate-500">Full Name</p>
                <p className="font-bold text-slate-900 dark:text-white">{viewTarget.user?.name || '—'}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Roll Number</p>
                <p className="font-bold text-slate-900 dark:text-white">{viewTarget.rollNo}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Email Address</p>
                <p className="font-medium text-slate-800 dark:text-slate-200">{viewTarget.user?.email || '—'}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Mobile Number</p>
                <p className="font-medium text-slate-800 dark:text-slate-200">{viewTarget.phone || viewTarget.user?.phone || '—'}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Branch</p>
                <p className="font-medium text-slate-800 dark:text-slate-200">{viewTarget.department || '—'}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Batch & Semester</p>
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  {viewTarget.academicBatch || '—'} · Sem {viewTarget.semester}
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => setViewTarget(null)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Student"
        message={`Are you sure you want to remove "${deleteTarget?.user?.name || deleteTarget?.rollNo}" from the class?`}
      />
    </div>
  );
}
