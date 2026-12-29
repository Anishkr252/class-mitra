import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Users, Download, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { formatDateTime, getDownloadHref } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

export default function AssignmentManager() {
  const { user, profile } = useAuth();
  const activeSem = profile?.teachingSemester;

  const [assignments, setAssignments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [submissionsModal, setSubmissionsModal] = useState({ open: false, assignment: null, list: [] });

  const [form, setForm] = useState({
    title: '',
    description: '',
    subject: '',
    batch: '',
    deadline: '',
    maxMarks: '100',
    file: null,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [asgs, subs, bats] = await Promise.all([
        api.getAssignments(),
        api.getSubjects(),
        api.getBatches(),
      ]);
      const filteredSubs = activeSem ? subs.filter((s) => s.semester === activeSem) : subs;
      const filteredAsgs = activeSem
        ? asgs.filter((a) => !a.subject?.semester || a.subject.semester === activeSem)
        : asgs;
      setAssignments(filteredAsgs);
      setSubjects(filteredSubs);
      setBatches(bats);
      setForm((f) => ({
        ...f,
        subject: filteredSubs.some((s) => s._id === f.subject) ? f.subject : filteredSubs[0]?._id || '',
        batch: f.batch || bats[0]?._id || '',
      }));
    } catch (err) {
      toast.error(err.message || 'Failed to load assignments');
    } finally {
      setLoading(false);
    }
  }, [activeSem]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('title', form.title);
    fd.append('description', form.description);
    fd.append('subject', form.subject);
    fd.append('batch', form.batch);
    fd.append('deadline', form.deadline);
    fd.append('maxMarks', form.maxMarks);
    if (form.file) fd.append('file', form.file);

    try {
      await api.createAssignment(fd);
      toast.success('Assignment created');
      setCreateOpen(false);
      setForm((f) => ({ ...f, title: '', description: '', deadline: '', file: null }));
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to create assignment');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteAssignment(deleteTarget._id);
      toast.success('Assignment deleted');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    }
  };

  const openSubmissions = async (asg) => {
    try {
      const list = await api.getSubmissions(asg._id);
      setSubmissionsModal({ open: true, assignment: asg, list });
    } catch (err) {
      toast.error(err.message || 'Failed to load submissions');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Assignment Management"
        title="Assignments & Submission Tracker"
        subtitle="Publish assignments with deadlines and monitor On Time, Late, and Pending student submissions."
        actions={
          <Button icon={Plus} onClick={() => setCreateOpen(true)}>
            Create Assignment
          </Button>
        }
      />

      {loading ? (
        <LoadingSpinner label="Loading assignments..." />
      ) : assignments.length === 0 ? (
        <div className="card p-6">
          <EmptyState title="No assignments created" description="Create your first assignment to start collecting submissions." />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {assignments.map((asg) => (
            <div key={asg._id} className="card-hover p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="indigo">{asg.subject?.code}</Badge>
                    <Badge tone="slate">{asg.batch?.code}</Badge>
                    <Badge tone="amber">Max {asg.maxMarks} Marks</Badge>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(asg)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="text-base font-bold text-slate-900 dark:text-white">{asg.title}</h3>
                <p className="text-xs text-slate-500">{asg.description}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-indigo-500" />
                  Deadline: <strong>{formatDateTime(asg.deadline)}</strong>
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge tone="emerald">On Time: {asg.stats?.onTimeCount ?? 0}</Badge>
                  <Badge tone="amber">Late: {asg.stats?.lateCount ?? 0}</Badge>
                  <Badge tone="rose">Pending: {asg.stats?.pendingCount ?? 0}</Badge>
                </div>
                <Button size="sm" variant="secondary" icon={Users} onClick={() => openSubmissions(asg)}>
                  View Submissions ({asg.stats?.submittedCount ?? 0})
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create New Assignment">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Assignment Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description & Instructions</label>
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
              <label className="block text-xs font-semibold mb-1">Deadline</label>
              <input
                type="datetime-local"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Max Marks</label>
              <input
                type="number"
                value={form.maxMarks}
                onChange={(e) => setForm({ ...form, maxMarks: e.target.value })}
                className="input-field"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Reference PDF (optional)</label>
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => setForm({ ...form, file: e.target.files[0] })}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Publish Assignment</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={submissionsModal.open}
        onClose={() => setSubmissionsModal({ open: false, assignment: null, list: [] })}
        title={`Submissions — ${submissionsModal.assignment?.title || ''}`}
        maxWidth="max-w-3xl"
      >
        {submissionsModal.list.length === 0 ? (
          <EmptyState title="No submissions yet" description="Students have not uploaded any files for this assignment yet." />
        ) : (
          <div className="space-y-3">
            {submissionsModal.list.map((sub) => (
              <div key={sub._id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {sub.student?.user?.name} <span className="font-mono text-xs text-slate-500">({sub.student?.rollNo})</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Submitted {formatDateTime(sub.submittedAt)} · File: {sub.fileName}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <Badge tone={sub.status === 'On Time' ? 'emerald' : 'amber'}>{sub.status}</Badge>
                  <a
                    href={getDownloadHref(sub.fileUrl, sub.fileName)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Assignment"
        message={`Delete "${deleteTarget?.title}" and all its submissions?`}
      />
    </div>
  );
}
