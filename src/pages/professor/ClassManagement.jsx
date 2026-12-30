import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Layers, BookOpen, Users, Eye, CalendarCheck, ClipboardList } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import { ACADEMIC_CONFIG } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

export default function ClassManagement() {
  const navigate = useNavigate();
  const branches = ACADEMIC_CONFIG.branches;
  const academicBatches = ACADEMIC_CONFIG.getBatches();
  const semesters = ACADEMIC_CONFIG.semesters;

  const [batches, setBatches] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewClassItem, setViewClassItem] = useState(null);

  const [branchFilter, setBranchFilter] = useState('');
  const [semFilter, setSemFilter] = useState('');

  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [batchForm, setBatchForm] = useState({
    name: '',
    code: '',
    department: branches[0],
    semester: 1,
    academicYear: academicBatches[academicBatches.length - 1],
  });
  const [subjectForm, setSubjectForm] = useState({
    name: '',
    code: '',
    semester: 1,
    batch: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [bats, subs, stus] = await Promise.all([
        api.getBatches(),
        api.getSubjects(),
        api.getStudents().catch(() => []),
      ]);
      setBatches(bats);
      setSubjects(subs);
      setStudents(Array.isArray(stus) ? stus : []);
      setSubjectForm((f) => ({ ...f, batch: f.batch || bats[0]?._id || '' }));
    } catch (err) {
      toast.error(err.message || 'Failed to load classes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredBatches = batches.filter(
    (b) => (!branchFilter || b.department === branchFilter) && (!semFilter || b.semester === Number(semFilter))
  );

  const filteredSubjects = subjects.filter((s) => {
    const semMatch = !semFilter || s.semester === Number(semFilter);
    const branchMatch = !branchFilter || s.batch?.department === branchFilter;
    return semMatch && branchMatch;
  });

  const handleCreateBatch = async (e) => {
    e.preventDefault();
    const shortBranch = batchForm.department.match(/\(([^)]+)\)/)?.[1] || batchForm.department.split(' ')[0];
    const autoName = `${shortBranch} — Batch ${batchForm.academicYear} (Sem ${batchForm.semester})`;
    const autoCode = `${shortBranch}-${batchForm.academicYear.split('-')[0]}-S${batchForm.semester}`.toUpperCase();
    try {
      await api.createBatch({
        ...batchForm,
        name: batchForm.name.trim() || autoName,
        code: batchForm.code.trim() || autoCode,
      });
      toast.success('Class / Batch created');
      setBatchModalOpen(false);
      setBatchForm({
        name: '',
        code: '',
        department: branches[0],
        semester: 1,
        academicYear: academicBatches[academicBatches.length - 1],
      });
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to create batch');
    }
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    try {
      await api.createSubject({
        ...subjectForm,
        batch: subjectForm.batch || batches[0]?._id,
      });
      toast.success('Subject added');
      setSubjectModalOpen(false);
      setSubjectForm({ name: '', code: '', semester: 1, batch: batches[0]?._id || '' });
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to add subject');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === 'batch') {
        await api.deleteBatch(deleteTarget.item._id);
        toast.success('Batch deleted');
      } else {
        await api.deleteSubject(deleteTarget.item._id);
        toast.success('Subject deleted');
      }
      loadData();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Academic Structure"
        title="Class & Subject Management"
        subtitle="Create and manage branches, batches, semesters, and curriculum subjects."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={BookOpen} onClick={() => setSubjectModalOpen(true)}>
              Add Subject
            </Button>
            <Button icon={Plus} onClick={() => setBatchModalOpen(true)}>
              Create Class / Batch
            </Button>
          </div>
        }
      />

      {/* Branch & Semester Filters */}
      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="input-field">
          <option value="">All Branches</option>
          {branches.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <select value={semFilter} onChange={(e) => setSemFilter(e.target.value)} className="input-field">
          <option value="">All Semesters (1–8)</option>
          {semesters.map((s) => (
            <option key={s} value={s}>
              Semester {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading classes and subjects..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Batches / Classes */}
          <div className="card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600" /> Classes / Batches ({filteredBatches.length})
              </h2>
            </div>
            {filteredBatches.length === 0 ? (
              <EmptyState title="No classes found" description="Create a new class/batch or adjust filters." />
            ) : (
              <div className="space-y-3">
                {filteredBatches.map((b) => {
                  const shortBranch = b.department?.match(/\(([^)]+)\)/)?.[1] || b.department?.split(' ')[0] || 'Class';
                  const studentCount = students.filter(
                    (st) => String(st.batch?._id || st.batch) === String(b._id)
                  ).length;
                  const classQuery = `batchId=${b._id}&department=${encodeURIComponent(b.department || '')}&semester=${b.semester}`;
                  return (
                    <div
                      key={b._id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="indigo">{b.code}</Badge>
                            <Badge tone="slate">Semester {b.semester}</Badge>
                          </div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white mt-1.5">
                            {shortBranch} – {b.academicYear || '2026-2027'} – Semester {b.semester}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 truncate">
                            {b.name} · <span className="font-semibold text-slate-700 dark:text-slate-300">Total Students: {studentCount}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ type: 'batch', item: b })}
                          title="Delete Class"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button size="sm" variant="secondary" icon={Eye} onClick={() => setViewClassItem({ batch: b, studentCount })}>
                          View Class
                        </Button>
                        <Button size="sm" variant="secondary" icon={Users} onClick={() => navigate(`/professor/students?${classQuery}`)}>
                          Manage Students
                        </Button>
                        <Button size="sm" variant="secondary" icon={CalendarCheck} onClick={() => navigate(`/professor/attendance?${classQuery}`)}>
                          Attendance
                        </Button>
                        <Button size="sm" variant="secondary" icon={BookOpen} onClick={() => navigate(`/professor/materials?${classQuery}`)}>
                          Study Materials
                        </Button>
                        <Button size="sm" variant="secondary" icon={ClipboardList} onClick={() => navigate(`/professor/assignments?${classQuery}`)}>
                          Assignments
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Subjects */}
          <div className="card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-600" /> Subjects ({filteredSubjects.length})
              </h2>
            </div>
            {filteredSubjects.length === 0 ? (
              <EmptyState title="No subjects found" description="Add a subject or adjust semester filter." />
            ) : (
              <div className="space-y-3">
                {filteredSubjects.map((s) => (
                  <div
                    key={s._id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge tone="indigo">{s.code}</Badge>
                        <Badge tone="emerald">Sem {s.semester}</Badge>
                      </div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white mt-1 truncate">{s.name}</p>
                      <p className="text-xs text-slate-500 truncate">{s.batch?.name || 'All Batches'}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: 'subject', item: s })}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Batch Modal */}
      <Modal isOpen={batchModalOpen} onClose={() => setBatchModalOpen(false)} title="Create Class / Batch">
        <form onSubmit={handleCreateBatch} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Branch</label>
            <select
              value={batchForm.department}
              onChange={(e) => setBatchForm({ ...batchForm, department: e.target.value })}
              className="input-field"
              required
            >
              {branches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Batch</label>
              <select
                value={batchForm.academicYear}
                onChange={(e) => setBatchForm({ ...batchForm, academicYear: e.target.value })}
                className="input-field"
                required
              >
                {academicBatches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Semester</label>
              <select
                value={batchForm.semester}
                onChange={(e) => setBatchForm({ ...batchForm, semester: Number(e.target.value) })}
                className="input-field"
                required
              >
                {semesters.map((sem) => (
                  <option key={sem} value={sem}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Class Name (optional)</label>
              <input
                type="text"
                value={batchForm.name}
                onChange={(e) => setBatchForm({ ...batchForm, name: e.target.value })}
                className="input-field"
                placeholder="Auto-generated if blank"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Class Code (optional)</label>
              <input
                type="text"
                value={batchForm.code}
                onChange={(e) => setBatchForm({ ...batchForm, code: e.target.value.toUpperCase() })}
                className="input-field"
                placeholder="Auto-generated if blank"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setBatchModalOpen(false)}>Cancel</Button>
            <Button type="submit">Create Class</Button>
          </div>
        </form>
      </Modal>

      {/* Add Subject Modal */}
      <Modal isOpen={subjectModalOpen} onClose={() => setSubjectModalOpen(false)} title="Add Subject">
        <form onSubmit={handleCreateSubject} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Subject Name</label>
              <input
                type="text"
                value={subjectForm.name}
                onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                className="input-field"
                placeholder="e.g. Computer Networks"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Subject Code</label>
              <input
                type="text"
                value={subjectForm.code}
                onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value.toUpperCase() })}
                className="input-field"
                placeholder="e.g. CS504"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Semester</label>
              <select
                value={subjectForm.semester}
                onChange={(e) => setSubjectForm({ ...subjectForm, semester: Number(e.target.value) })}
                className="input-field"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={sem}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Batch</label>
              <select
                value={subjectForm.batch}
                onChange={(e) => setSubjectForm({ ...subjectForm, batch: e.target.value })}
                className="input-field"
              >
                {batches.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.code}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setSubjectModalOpen(false)}>Cancel</Button>
            <Button type="submit">Add Subject</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(viewClassItem)}
        onClose={() => setViewClassItem(null)}
        title={viewClassItem ? `${viewClassItem.batch.name}` : 'Class Overview'}
      >
        {viewClassItem && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                <p className="text-slate-500">Branch</p>
                <p className="font-bold text-slate-900 dark:text-white mt-0.5">{viewClassItem.batch.department}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                <p className="text-slate-500">Batch & Semester</p>
                <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {viewClassItem.batch.academicYear} · Semester {viewClassItem.batch.semester}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                <p className="text-slate-500">Class Code</p>
                <p className="font-bold text-indigo-600 mt-0.5">{viewClassItem.batch.code}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                <p className="text-slate-500">Total Students</p>
                <p className="font-bold text-slate-900 dark:text-white mt-0.5">{viewClassItem.studentCount}</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                Subjects in this Class ({subjects.filter((s) => String(s.batch?._id || s.batch) === String(viewClassItem.batch._id)).length})
              </p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {subjects
                  .filter((s) => String(s.batch?._id || s.batch) === String(viewClassItem.batch._id))
                  .map((s) => (
                    <div key={s._id} className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{s.name}</span>
                      <Badge tone="indigo">{s.code}</Badge>
                    </div>
                  ))}
                {subjects.filter((s) => String(s.batch?._id || s.batch) === String(viewClassItem.batch._id)).length === 0 && (
                  <p className="text-xs text-slate-400">No subjects assigned to this class yet.</p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setViewClassItem(null)}>Close</Button>
              <Button
                onClick={() => {
                  const b = viewClassItem.batch;
                  setViewClassItem(null);
                  navigate(`/professor/students?batchId=${b._id}&department=${encodeURIComponent(b.department || '')}&semester=${b.semester}`);
                }}
              >
                Manage Students
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={deleteTarget?.type === 'batch' ? 'Delete Class / Batch' : 'Delete Subject'}
        message={`Are you sure you want to delete "${deleteTarget?.item?.name}"?`}
      />
    </div>
  );
}
