import { useState, useEffect, useCallback } from 'react';
import { FileText, Download, Plus, Trash2, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import { getDownloadHref, ACADEMIC_CONFIG } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

export default function SyllabusAndPyqs() {
  const { user, profile } = useAuth();
  const isProfessor = user?.role === 'professor';
  const activeSem = isProfessor && profile?.hasSelectedClass ? profile?.teachingSemester : null;

  const [tab, setTab] = useState('syllabus');
  const [syllabusList, setSyllabusList] = useState([]);
  const [pyqList, setPyqList] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({
    title: '',
    department: '',
    subject: '',
    semester: '5',
    year: '2025',
    examType: 'End-Sem',
    description: '',
    file: null,
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [syl, pyq, subs] = await Promise.all([
        api.getSyllabus({ ...(search ? { search } : {}), ...(subjectFilter ? { subjectId: subjectFilter } : {}) }),
        api.getPyqs({ ...(search ? { search } : {}), ...(subjectFilter ? { subjectId: subjectFilter } : {}) }),
        api.getSubjects(),
      ]);
      const filteredSubs = activeSem ? subs.filter((s) => s.semester === activeSem) : subs;
      const filteredSyl = activeSem ? syl.filter((item) => item.semester === activeSem) : syl;
      const filteredPyq = activeSem ? pyq.filter((item) => item.semester === activeSem) : pyq;
      setSyllabusList(filteredSyl);
      setPyqList(filteredPyq);
      setSubjects(filteredSubs);
      setForm((f) => ({
        ...f,
        semester: activeSem ? String(activeSem) : f.semester,
        subject: filteredSubs.some((s) => s._id === f.subject) ? f.subject : filteredSubs[0]?._id || '',
      }));
    } catch (err) {
      toast.error(err.message || 'Failed to load shared resources');
    } finally {
      setLoading(false);
    }
  }, [search, subjectFilter, activeSem]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!form.file) {
      toast.error('Please select a PDF file');
      return;
    }
    const fd = new FormData();
    fd.append('title', form.title);
    fd.append('department', form.department);
    fd.append('subject', form.subject);
    fd.append('semester', form.semester);
    fd.append('file', form.file);

    try {
      if (tab === 'syllabus') {
        fd.append('description', form.description);
        await api.createSyllabus(fd);
        toast.success('Syllabus uploaded');
      } else {
        fd.append('year', form.year);
        fd.append('examType', form.examType);
        await api.createPyq(fd);
        toast.success('Question paper uploaded');
      }
      setUploadOpen(false);
      setForm((f) => ({ ...f, title: '', description: '', file: null }));
      loadAll();
    } catch (err) {
      toast.error(err.message || 'Upload failed');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (tab === 'syllabus') await api.deleteSyllabus(deleteTarget._id);
      else await api.deletePyq(deleteTarget._id);
      toast.success('Resource removed');
      loadAll();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    }
  };

  const items = tab === 'syllabus' ? syllabusList : pyqList;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Shared Academic Hub"
        title="Syllabus & Previous Year Papers (PYQs)"
        subtitle="Unified repository of official course syllabi and past examination question papers."
        actions={
          isProfessor && (
            <Button icon={Plus} onClick={() => setUploadOpen(true)}>
              {tab === 'syllabus' ? 'Upload Syllabus' : 'Upload PYQ'}
            </Button>
          )
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setTab('syllabus')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              tab === 'syllabus' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Course Syllabus ({syllabusList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('pyqs')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              tab === 'pyqs' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Previous Year Papers ({pyqList.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or subject..."
              className="input-field pl-9 w-56"
            />
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="input-field w-48"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading shared academic resources..." />
      ) : items.length === 0 ? (
        <div className="card p-6">
          <EmptyState title="No resources found" description="Upload PDFs or adjust your subject/search filters." />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div key={item._id} className="card-hover p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="indigo">{item.subject?.code || 'SUB'}</Badge>
                    <Badge tone="slate">Sem {item.semester}</Badge>
                    {item.year && <Badge tone="emerald">{item.year} · {item.examType}</Badge>}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">{item.title}</h3>
                  {item.description && <p className="text-xs text-slate-500">{item.description}</p>}
                  <p className="text-[11px] text-slate-400">Uploaded by {item.uploadedBy?.user?.name || 'Faculty'}</p>
                </div>
                <FileText className="w-6 h-6 text-indigo-500 shrink-0" />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                <a
                  href={getDownloadHref(item.fileUrl, item.fileName)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PDF ({item.fileName})</span>
                </a>
                {isProfessor && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title={tab === 'syllabus' ? 'Upload Course Syllabus' : 'Upload Previous Year Paper'}
      >
        <form onSubmit={handleUpload} className="space-y-4">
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
            <label className="block text-xs font-semibold mb-1">Branch</label>
            <select
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="input-field"
            >
              <option value="">All Branches</option>
              {ACADEMIC_CONFIG.branches.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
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
              <label className="block text-xs font-semibold mb-1">Semester</label>
              <input
                type="number"
                min="1"
                max="8"
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
                className="input-field"
                required
              />
            </div>
          </div>

          {tab === 'pyqs' ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Exam Year</label>
                <input
                  type="number"
                  value={form.year}
                  onChange={(e) => setForm({ ...form, year: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Exam Type</label>
                <select
                  value={form.examType}
                  onChange={(e) => setForm({ ...form, examType: e.target.value })}
                  className="input-field"
                >
                  <option value="End-Sem">End-Sem</option>
                  <option value="Mid-Sem">Mid-Sem</option>
                </select>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold mb-1">Description</label>
              <textarea
                rows="2"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="input-field"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1">PDF File</label>
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => setForm({ ...form, file: e.target.files[0] })}
              className="input-field"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setUploadOpen(false)}>Cancel</Button>
            <Button type="submit">Upload PDF</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Resource"
        message={`Are you sure you want to remove "${deleteTarget?.title}"?`}
      />
    </div>
  );
}
