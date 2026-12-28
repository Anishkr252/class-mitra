import { useState, useEffect } from 'react';
import { Phone, Mail, MapPin, BookOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api';
import { getInitials } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import Badge from '../../components/Badge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

export default function FacultyContact() {
  const [professors, setProfessors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getProfessors()
      .then(setProfessors)
      .catch((err) => toast.error(err.message || 'Failed to load faculty directory'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Faculty Directory"
        title="Faculty Contact"
        subtitle="Quick access to your professors' subjects, phone numbers, and institutional email links."
      />

      {loading ? (
        <LoadingSpinner label="Loading faculty directory..." />
      ) : professors.length === 0 ? (
        <div className="card p-6">
          <EmptyState title="No faculty found" description="Faculty contacts will appear here once registered." />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {professors.map((prof) => (
            <div key={prof._id} className="card-hover p-5 space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                  {getInitials(prof.user?.name)}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">{prof.user?.name}</h3>
                  <p className="text-xs text-slate-500">{prof.designation} · {prof.department}</p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-start gap-2">
                  <BookOpen className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                  <div className="flex flex-wrap gap-1.5">
                    {prof.subjects?.length ? (
                      prof.subjects.map((sub) => (
                        <Badge key={sub._id} tone="indigo">{sub.code} — {sub.name}</Badge>
                      ))
                    ) : (
                      <span className="text-slate-400">No subjects assigned</span>
                    )}
                  </div>
                </div>
                <p className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{prof.office || 'Faculty Block'}</span>
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                {prof.phone && (
                  <a
                    href={`tel:${prof.phone.replace(/[^+\d]/g, '')}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{prof.phone}</span>
                  </a>
                )}
                {prof.user?.email && (
                  <a
                    href={`mailto:${prof.user.email}`}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Email</span>
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
