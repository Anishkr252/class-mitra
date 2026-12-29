import { useState, useEffect, useCallback } from 'react';
import { Plus, Download, Pencil, Trash2, BookOpen, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { formatDate, formatFileSize, getDownloadHref } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

export default function ClassroomMaterials() {
  const { user, profile } = useAuth();
  const activeSem = profile?.teachingSemester;

  const [materials, setMaterials] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [batches, setBatches] = useState([]);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [newSubject, setNewSubject] = useState({ name: '', code: '', semester: 1, batch: '' });
  const [savingSubject, setSavingSubject] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    subject: '',
    batch: '',
    resourceType: 'PDF',
    file: null,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [mats, subs, bats] = await Promise.all([
        api.getMaterials({ ...(search ? { search } : {}), ...(subjectFilter ? { subjectId: subjectFilter } : {}) }),
        api.getSubjects(),
        api.getBatches(),
      ]);
      const filteredSubs = activeSem ? subs.filter((s) => s.semester === activeSem) : subs;
      const filteredMats = activeSem
        ? mats.filter((m) => !m.subject?.semester || m.subject.semester === activeSem)
        : mats;
      setMaterials(filteredMats);
      setSubjects(filteredSubs);
      setBatches(bats);
    } catch (err) {
      toast.error(err.message || 'Failed to load materials');
    } finally {
      setLoading(false);
    }
  }, [search, subjectFilter, activeSem]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      description: '',
      subject: subjects[0]?._id || '',
      batch: batches[0]?._id || '',
      resourceType: 'PDF',
      file: null,
    });
    setModalOpen(true);
  };

  const openEdit = (mat) => {
    setEditing(mat);
    setForm({
      title: mat.title,
      description: mat.description || '',
      subject: mat.subject?._id || '',
      batch: mat.batch?._id || '',
      resourceType: mat.resourceType || 'PDF',
      file: null,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!editing && !form.file) {
      toast.error('Please select a PDF or book file');
      return;
    }

    const fd = new FormData();
    fd.append('title', form.title);
    fd.append('description', form.description);
    fd.append('subject', form.subject);
    fd.append('batch', form.batch);
    fd.append('resourceType', form.resourceType);
    if (form.file) fd.append('file', form.file);

    try {
      if (editing) {
        await api.updateMaterial(editing._id, fd);
        toast.success('Material updated');
      } else {
        await api.createMaterial(fd);
        toast.success('Study material uploaded');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Operation failed');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteMaterial(deleteTarget._id);
      toast.success('Study material deleted');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    }
  };

  const openSubjectManager = () => {
    setNewSubject({ name: '', code: '', semester: activeSem || 1, batch: batches[0]?._id || '' });
    setSubjectModalOpen(true);
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    if (!newSubject.name.trim() || !newSubject.code.trim()) {
      toast.error('Subject name and code are required');
      return;
    }
    setSavingSubject(true);
    try {
      await api.createSubject({
        ...newSubject,
        name: newSubject.name.trim(),
        code: newSubject.code.trim().toUpperCase(),
        batch: newSubject.batch || batches[0]?._id,
      });
      toast.success('Subject added');
      setNewSubject({ name: '', code: '', semester: 1, batch: batches[0]?._id || '' });
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to add subject');
    } finally {
      setSavingSubject(false);
    }
  };

  const handleDeleteSubject = async (sub) => {
    try {
      await api.deleteSubject(sub._id);
      toast.success(`Subject ${sub.code} deleted`);
      if (subjectFilter === sub._id) setSubjectFilter('');
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to delete subject');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Classroom Management"
        title="Study Materials & Books"
        subtitle="Upload lecture PDFs, reference books, and notes for your batches."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={BookOpen} onClick={openSubjectManager}>
              Manage Subjects
            </Button>
            <Button icon={Plus} onClick={openCreate}>
              Upload Material
            </Button>
          </div>
        }
      />

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search study materials..."
            className="input-field pl-9"
          />
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="input-field sm:w-56"
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s._id} value={s._id}>
              {s.code} — {s.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading classroom materials..." />
      ) : materials.length === 0 ? (
        <div className="card p-6">
          <EmptyState title="No study materials yet" description="Upload PDFs, books, or lecture notes using the button above." />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {materials.map((mat) => (
            <div key={mat._id} className="card-hover p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="indigo">{mat.subject?.code || 'SUB'}</Badge>
                    <Badge tone="emerald">{mat.resourceType}</Badge>
                    <Badge tone="slate">{mat.batch?.code || 'Batch'}</Badge>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{mat.title}</h3>
                  <p className="text-xs text-slate-500">{mat.description}</p>
                  <p className="text-[11px] text-slate-400">
                    {formatFileSize(mat.fileSize)} · Uploaded {formatDate(mat.createdAt)}
                  </p>
                </div>
                <BookOpen className="w-5 h-5 text-indigo-500 shrink-0" />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                <a
                  href={getDownloadHref(mat.fileUrl, mat.fileName)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  <Download className="w-4 h-4" />
                  <span>Download ({mat.fileName})</span>
                </a>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(mat)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(mat)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Study Material' : 'Upload Study Material'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea
              rows="2"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Subject</label>
              <select
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="input-field"
              >
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Batch</label>
              <select
                value={form.batch}
                onChange={(e) => setForm({ ...form, batch: e.target.value })}
                className="input-field"
              >
                {batches.map((b) => (
                  <option key={b._id} value={b._id}>
                    {user?.department || b.department} · Batch {profile?.academicBatch || b.academicYear} (Sem {activeSem || b.semester})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Type</label>
              <select
                value={form.resourceType}
                onChange={(e) => setForm({ ...form, resourceType: e.target.value })}
                className="input-field"
              >
                <option value="PDF">PDF</option>
                <option value="Book">Book</option>
                <option value="Notes">Notes</option>
                <option value="Slides">Slides</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              {editing ? 'Replace File (optional)' : 'Attach PDF / Document'}
            </label>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
              onChange={(e) => setForm({ ...form, file: e.target.files[0] })}
              className="input-field"
              required={!editing}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Save Changes' : 'Upload Resource'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Study Material"
        message={`Delete "${deleteTarget?.title}"? Students will no longer be able to download it.`}
      />

      <Modal
        isOpen={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        title="Manage Subjects"
      >
        <div className="space-y-5">
          <form onSubmit={handleAddSubject} className="space-y-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Add New Subject</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={newSubject.name}
                onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                className="input-field"
                placeholder="Subject Name (e.g. Computer Networks)"
                required
              />
              <input
                type="text"
                value={newSubject.code}
                onChange={(e) => setNewSubject({ ...newSubject, code: e.target.value.toUpperCase() })}
                className="input-field"
                placeholder="Code (e.g. CS504)"
                required
              />
              <select
                value={newSubject.semester}
                onChange={(e) => setNewSubject({ ...newSubject, semester: Number(e.target.value) })}
                className="input-field"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={sem}>
                    Semester {sem}
                  </option>
                ))}
              </select>
              <Button type="submit" icon={Plus} disabled={savingSubject}>
                {savingSubject ? 'Adding...' : 'Add Subject'}
              </Button>
            </div>
          </form>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Existing Subjects ({subjects.length})</p>
            {subjects.length === 0 ? (
              <p className="text-xs text-slate-500 py-3 text-center">No subjects found.</p>
            ) : (
              subjects.map((sub) => (
                <div
                  key={sub._id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {sub.code} — {sub.name}
                    </p>
                    <p className="text-[11px] text-slate-500">Semester {sub.semester}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteSubject(sub)}
                    aria-label={`Delete ${sub.code}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
