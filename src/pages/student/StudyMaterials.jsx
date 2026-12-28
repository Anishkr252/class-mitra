import { useState, useEffect, useCallback } from 'react';
import { Download, BookOpen, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import { formatDate, formatFileSize, getDownloadHref } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import Badge from '../../components/Badge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

export default function StudyMaterials() {
  const [materials, setMaterials] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [mats, subs] = await Promise.all([
        api.getMaterials({ ...(search ? { search } : {}), ...(subjectFilter ? { subjectId: subjectFilter } : {}) }),
        api.getSubjects(),
      ]);
      setMaterials(mats);
      setSubjects(subs);
    } catch (err) {
      toast.error(err.message || 'Failed to load study materials');
    } finally {
      setLoading(false);
    }
  }, [search, subjectFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Study Resources"
        title="Study Materials & Books"
        subtitle="Access lecture PDFs, reference books, and notes uploaded by your professors."
      />

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search PDFs, books, or topics..."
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
        <LoadingSpinner label="Loading study materials..." />
      ) : materials.length === 0 ? (
        <div className="card p-6">
          <EmptyState title="No study materials found" description="Try clearing your search or selecting another subject." />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {materials.map((mat) => (
            <div key={mat._id} className="card-hover p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="indigo">{mat.subject?.code}</Badge>
                    <Badge tone="emerald">{mat.resourceType}</Badge>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{mat.title}</h3>
                  <p className="text-xs text-slate-500">{mat.description}</p>
                  <p className="text-[11px] text-slate-400">
                    By {mat.uploadedBy?.user?.name || 'Professor'} · {formatFileSize(mat.fileSize)} · {formatDate(mat.createdAt)}
                  </p>
                </div>
                <BookOpen className="w-5 h-5 text-indigo-500 shrink-0" />
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <a
                  href={getDownloadHref(mat.fileUrl, mat.fileName)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  <Download className="w-4 h-4" />
                  <span>Download {mat.fileName}</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
