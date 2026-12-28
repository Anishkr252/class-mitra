import { useState, useEffect, useCallback } from 'react';
import { Megaphone, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import { formatDate } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import Badge from '../../components/Badge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

export default function StudentAnnouncements() {
  const [announcements, setAnnouncements] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subjectFilter, setSubjectFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [anns, subs] = await Promise.all([
        api.getAnnouncements({ ...(subjectFilter ? { subjectId: subjectFilter } : {}), ...(search ? { search } : {}) }),
        api.getSubjects(),
      ]);
      setAnnouncements(anns);
      setSubjects(subs);
    } catch (err) {
      toast.error(err.message || 'Failed to load announcements');
    } finally {
      setLoading(false);
    }
  }, [subjectFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Notices & Updates"
        title="Announcements"
        subtitle="Stay updated with official notices from your professors."
      />

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search announcements..."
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
            <option key={s._id} value={s._id}>{s.code} — {s.name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading announcements..." />
      ) : announcements.length === 0 ? (
        <div className="card p-6">
          <EmptyState title="No announcements" description="No notices match your current filter." />
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((ann) => (
            <div key={ann._id} className="card-hover p-5 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Megaphone className="w-4 h-4 text-indigo-600" />
                <Badge tone="indigo">{ann.subject?.code || 'General'}</Badge>
                <Badge tone="slate">{ann.batch?.code || 'All Batches'}</Badge>
                {ann.pinned && <Badge tone="amber">Pinned</Badge>}
                <span className="text-xs text-slate-400 ml-auto">{formatDate(ann.createdAt)}</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{ann.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">{ann.description}</p>
              <p className="text-xs text-slate-400">Posted by {ann.author?.user?.name || 'Professor'}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
