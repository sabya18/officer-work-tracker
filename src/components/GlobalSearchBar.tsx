import React, { useMemo, useState } from 'react';
import { BookOpen, Building2, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatPageRange } from '../utils/mbLogic';

interface GlobalSearchBarProps {
  onSelectResult: (tab: 'kendrapara' | 'headoffice') => void;
}

export const GlobalSearchBar: React.FC<GlobalSearchBarProps> = ({ onSelectResult }) => {
  const { mbEntries, mbBooks, headOfficeWorks } = useApp();
  const [query, setQuery] = useState('');

  const bookMap = useMemo(() => new Map(mbBooks.map((b) => [b.id, b.bookNumber])), [mbBooks]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { mb: [], ho: [] };

    const mb = mbEntries
      .filter((e) => {
        const pageStr = formatPageRange(e.startPage, e.endPage);
        return (
          e.workOrderNo.toLowerCase().includes(q) ||
          (e.beneficiaryName || '').toLowerCase().includes(q) ||
          (e.letterNo || '').toLowerCase().includes(q) ||
          e.workDetails.toLowerCase().includes(q) ||
          pageStr === q ||
          `p.${pageStr}` === q
        );
      })
      .slice(0, 5);

    const ho = headOfficeWorks
      .filter(
        (w) =>
          w.title.toLowerCase().includes(q) ||
          (w.letterNo || '').toLowerCase().includes(q) ||
          (w.department || '').toLowerCase().includes(q)
      )
      .slice(0, 5);

    return { mb, ho };
  }, [query, mbEntries, headOfficeWorks]);

  const hasResults = results.mb.length > 0 || results.ho.length > 0;

  return (
    <div className="relative w-full max-w-md">
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search WO no., beneficiary, MB page, letter no., title..."
          className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0f4c81]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {query.trim() && (
        <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-xl shadow-lg border border-slate-200 z-40 max-h-80 overflow-y-auto p-2 space-y-2">
          {!hasResults ? (
            <p className="text-xs text-slate-500 p-3 text-center">
              No matching MB entries or Head Office works.
            </p>
          ) : (
            <>
              {results.mb.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => {
                    onSelectResult('kendrapara');
                    setQuery('');
                  }}
                  className="w-full text-left p-2.5 rounded-lg hover:bg-slate-50 flex items-start gap-2.5 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-[#0f4c81] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {e.workOrderNo} • MB {bookMap.get(e.mbBookId)} p.
                      {formatPageRange(e.startPage, e.endPage)}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {e.beneficiaryName || e.workDetails}
                    </p>
                  </div>
                </button>
              ))}

              {results.ho.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    onSelectResult('headoffice');
                    setQuery('');
                  }}
                  className="w-full text-left p-2.5 rounded-lg hover:bg-slate-50 flex items-start gap-2.5 cursor-pointer"
                >
                  <Building2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{w.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {w.letterNo ? `Letter ${w.letterNo} • ` : ''}
                      {w.department}
                    </p>
                  </div>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
};
