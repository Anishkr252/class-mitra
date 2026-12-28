import { useState, useEffect, useCallback } from 'react';
import { Upload, Clock, CheckCircle2, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import { formatDateTime, getDownloadHref } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

export default function AssignmentTracker() {
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [submitTarget, setSubmitTarget] = useState(null);
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [asgs, subs] = await Promise.all([api.getAssignments(), api.getSubmissions()]);
      setAssignments(asgs);
      setSubmissions(subs);
    } catch (err) {
      toast.error(err.message || 'Failed to load assignments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file || !submitTarget) {
      toast.error('Please select a file to upload');
      return;
    }
    setSubmitting(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await api.submitAssignment(submitTarget._id, fd);
      toast.success(`Assignment submitted (${res.status})`);
      setSubmitTarget(null);
      setFile(null);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Assignment Tracker"
        title="Assignments & Online Submissions"
        subtitle="Check deadlines, upload your PDF/document solutions, and track On Time vs Late status."
      />

      {loading ? (
        <LoadingSpinner label="Loading assignments..." />
      ) : assignments.length === 0 ? (
        <div className="card p-6">
          <EmptyState title="No assignments assigned" description="Your professors have not posted assignments yet." />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {assignments.map((asg) => {
            const sub = asg.mySubmission;
            const status = sub ? sub.status : 'Pending';
            const tone = status === 'On Time' ? 'emerald' : status === 'Late' ? 'amber' : 'rose';

            return (
              <div key={asg._id} className="card-hover p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="indigo">{asg.subject?.code}</Badge>
                    <Badge tone={tone}>{status}</Badge>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{asg.title}</h3>
                  <p className="text-xs text-slate-500">{asg.description}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-indigo-500" />
                    Deadline: <strong>{formatDateTime(asg.deadline)}</strong>
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  {sub ? (
                    <div className="flex items-center gap-2 text-xs text-emerald-600 font-semibold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Submitted: {sub.fileName}</span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">Not submitted yet</span>
                  )}
                  <Button size="sm" icon={Upload} onClick={() => setSubmitTarget(asg)}>
                    {sub ? 'Resubmit File' : 'Submit Online'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Submission History */}
      <div className="card p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">My Submission History</h2>
        {submissions.length === 0 ? (
          <p className="text-xs text-slate-500">No submissions recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {submissions.map((sub) => (
              <div key={sub._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {sub.assignment?.title} ({sub.assignment?.subject?.code})
                  </p>
                  <p className="text-xs text-slate-500">
                    Submitted {formatDateTime(sub.submittedAt)} · {sub.fileName}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={sub.status === 'On Time' ? 'emerald' : 'amber'}>{sub.status}</Badge>
                  <a
                    href={getDownloadHref(sub.fileUrl, sub.fileName)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    <Download className="w-3.5 h-3.5" /> File
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(submitTarget)}
        onClose={() => setSubmitTarget(null)}
        title={`Submit Assignment — ${submitTarget?.title || ''}`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-xs text-slate-500">
            Deadline: <strong>{formatDateTime(submitTarget?.deadline)}</strong>. Submissions after the deadline are automatically marked as <strong>Late</strong>.
          </p>
          <div>
            <label className="block text-xs font-semibold mb-1">Upload PDF / Document</label>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              onChange={(e) => setFile(e.target.files[0])}
              className="input-field"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSubmitTarget(null)}>Cancel</Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Uploading...' : 'Submit Assignment'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
