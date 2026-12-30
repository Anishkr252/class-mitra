import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, Megaphone } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { formatDate, ACADEMIC_CONFIG } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

export default function AnnouncementManager() {
  const { user, profile } = useAuth();
  const activeSem = profile?.hasSelectedClass ? profile?.teachingSemester : null;

  const [announcements, setAnnouncements] = useState([]);
  const [batches, setBatches] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    batch: '',
    subject: '',
    department: '',
    academicBatch: '',
    semester: '',
    pinned: false,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [anns, bats, subs] = await Promise.all([
        api.getAnnouncements(),
        api.getBatches(),
        api.getSubjects(),
      ]);
      const filteredSubs = activeSem ? subs.filter((s) => s.semester === activeSem) : subs;
      const filteredAnns = activeSem
        ? anns.filter((a) => !a.subject?.semester || a.subject.semester === activeSem)
        : anns;
      setAnnouncements(filteredAnns);
      setBatches(bats);
      setSubjects(filteredSubs);
    } catch (err) {
      toast.error(err.message || 'Failed to load announcements');
    } finally {
      setLoading(false);
    }
  }, [activeSem]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      description: '',
      batch: '',
      subject: '',
      department: '',
      academicBatch: '',
      semester: '',
      pinned: false,
    });
    setModalOpen(true);
  };

  const openEdit = (ann) => {
    setEditing(ann);
    setForm({
      title: ann.title,
      description: ann.description,
      batch: ann.batch?._id || '',
      subject: ann.subject?._id || '',
      department: ann.department || '',
      academicBatch: ann.academicBatch || '',
      semester: ann.semester ? String(ann.semester) : '',
      pinned: Boolean(ann.pinned),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: form.title,
        description: form.description,
        batch: form.batch || null,
        subject: form.subject || null,
        pinned: form.pinned,
      };
      if (editing) {
        await api.updateAnnouncement(editing._id, payload);
        toast.success('Announcement updated');
      } else {
        await api.createAnnouncement(payload);
        toast.success('Announcement published');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to save announcement');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteAnnouncement(deleteTarget._id);
      toast.success('Announcement deleted');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Announcement Management"
        title="Campus & Batch Notices"
        subtitle="Send targeted notices to specific batches and subjects."
        actions={
          <Button icon={Plus} onClick={openCreate}>
            New Announcement
          </Button>
        }
      />

      {loading ? (
        <LoadingSpinner label="Loading announcements..." />
      ) : announcements.length === 0 ? (
        <div className="card p-6">
          <EmptyState title="No announcements yet" description="Publish your first notice for students." />
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((ann) => (
            <div key={ann._id} className="card-hover p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Megaphone className="w-4 h-4 text-indigo-600" />
                  <Badge tone="indigo">{ann.batch?.code || 'All Batches'}</Badge>
                  <Badge tone="slate">{ann.subject?.code || 'All Subjects'}</Badge>
                  {ann.pinned && <Badge tone="amber">Pinned</Badge>}
                  <span className="text-xs text-slate-400">{formatDate(ann.createdAt)}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{ann.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">{ann.description}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(ann)}
                  className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(ann)}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Announcement' : 'Create Announcement'}>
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
            <label className="block text-xs font-semibold mb-1">Message</label>
            <textarea
              rows="3"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Target Branch</label>
              <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="input-field">
                <option value="">All Branches</option>
                {ACADEMIC_CONFIG.branches.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Target Academic Batch</label>
              <select value={form.academicBatch} onChange={(e) => setForm({ ...form, academicBatch: e.target.value })} className="input-field">
                <option value="">All Batches</option>
                {ACADEMIC_CONFIG.getBatches().map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Target Semester</label>
              <select value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} className="input-field">
                <option value="">All Semesters</option>
                {ACADEMIC_CONFIG.semesters.map((s) => (
                  <option key={s} value={s}>Semester {s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Target Subject</label>
              <select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="input-field">
                <option value="">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>{s.code} — {s.name}</option>
                ))}
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={form.pinned}
              onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
              className="w-4 h-4 accent-indigo-600"
            />
            Pin announcement to top
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Update' : 'Publish'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Announcement"
        message={`Remove "${deleteTarget?.title}"?`}
      />
    </div>
  );
}
