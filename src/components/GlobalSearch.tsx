import { useState, useEffect, useRef } from 'react';
import { Search, X, Filter, Save } from 'lucide-react';
import { useSearch } from '../hooks/useSearch';

interface GlobalSearchProps {
  entityType: 'tasks' | 'papers' | 'authors' | 'attendance';
  onResultSelect?: (result: any) => void;
  placeholder?: string;
}

export function GlobalSearch({ entityType, onResultSelect, placeholder }: GlobalSearchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filterName, setFilterName] = useState('');
  const searchRef = useRef<HTMLDivElement>(null);

  const {
    filters,
    results,
    loading,
    savedFilters,
    search,
    updateFilters,
    clearFilters,
    saveFilter,
    loadSavedFilters,
    applySavedFilter,
    deleteSavedFilter,
  } = useSearch(entityType);

  useEffect(() => {
    loadSavedFilters();
  }, [loadSavedFilters]);

  useEffect(() => {
    if (filters.searchTerm) {
      search();
    }
  }, [filters, search]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSaveFilter = async () => {
    if (filterName.trim()) {
      await saveFilter(filterName);
      setFilterName('');
    }
  };

  return (
    <div className="relative w-full max-w-2xl" ref={searchRef}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
        <input
          type="text"
          placeholder={placeholder || `Search ${entityType}...`}
          value={filters.searchTerm}
          onChange={(e) => updateFilters({ searchTerm: e.target.value })}
          onFocus={() => setIsOpen(true)}
          className="w-full pl-10 pr-20 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`p-1.5 rounded hover:bg-slate-100 ${showFilters ? 'bg-blue-100 text-blue-600' : 'text-slate-600'}`}
            title="Filters"
          >
            <Filter className="h-4 w-4" />
          </button>
          {filters.searchTerm && (
            <button
              onClick={clearFilters}
              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded"
              title="Clear"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {showFilters && (
        <div className="absolute top-full mt-2 w-full bg-white rounded-lg shadow-lg border border-slate-200 p-4 z-50">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Advanced Filters</h3>

          <div className="space-y-3">
            {(entityType === 'tasks' || entityType === 'papers') && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    multiple
                    value={filters.status || []}
                    onChange={(e) =>
                      updateFilters({
                        status: Array.from(e.target.selectedOptions, (option) => option.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="not_started">Not Started</option>
                    <option value="in_progress">In Progress</option>
                    <option value="under_review">Under Review</option>
                    <option value="done">Done</option>
                  </select>
                </div>

                {entityType === 'tasks' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                    <select
                      multiple
                      value={filters.priority || []}
                      onChange={(e) =>
                        updateFilters({
                          priority: Array.from(e.target.selectedOptions, (option) => option.value),
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
                  <select
                    multiple
                    value={filters.type || []}
                    onChange={(e) =>
                      updateFilters({
                        type: Array.from(e.target.selectedOptions, (option) => option.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="long_paper">Long Paper</option>
                    <option value="short_paper">Short Paper</option>
                  </select>
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">From Date</label>
                <input
                  type="date"
                  value={filters.dateFrom || ''}
                  onChange={(e) => updateFilters({ dateFrom: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">To Date</label>
                <input
                  type="date"
                  value={filters.dateTo || ''}
                  onChange={(e) => updateFilters({ dateTo: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <input
                type="text"
                placeholder="Filter name..."
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <button
                onClick={handleSaveFilter}
                disabled={!filterName.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 text-sm"
              >
                <Save className="h-4 w-4" />
                Save
              </button>
            </div>

            {savedFilters.length > 0 && (
              <div className="pt-3 border-t border-slate-200">
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  Saved Filters
                </label>
                <div className="space-y-1">
                  {savedFilters.map((filter) => (
                    <div
                      key={filter.id}
                      className="flex items-center justify-between p-2 hover:bg-slate-50 rounded"
                    >
                      <button
                        onClick={() => {
                          applySavedFilter(filter.id);
                          setShowFilters(false);
                        }}
                        className="text-sm text-slate-700 hover:text-blue-600 flex-1 text-left"
                      >
                        {filter.name}
                      </button>
                      <button
                        onClick={() => deleteSavedFilter(filter.id)}
                        className="p-1 text-slate-400 hover:text-red-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {isOpen && filters.searchTerm && (
        <div className="absolute top-full mt-2 w-full bg-white rounded-lg shadow-lg border border-slate-200 max-h-96 overflow-y-auto z-40">
          {loading ? (
            <div className="p-8 text-center text-slate-500">Searching...</div>
          ) : results.length === 0 ? (
            <div className="p-8 text-center text-slate-500">No results found</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {results.map((result: any) => (
                <button
                  key={result.id}
                  onClick={() => {
                    onResultSelect?.(result);
                    setIsOpen(false);
                  }}
                  className="w-full p-4 text-left hover:bg-slate-50 transition-colors"
                >
                  <div className="font-medium text-slate-900">
                    {result.title || result.name || 'Untitled'}
                  </div>
                  {result.description && (
                    <div className="text-sm text-slate-600 line-clamp-2 mt-1">
                      {result.description}
                    </div>
                  )}
                  <div className="text-xs text-slate-400 mt-1">
                    {new Date(result.created_at).toLocaleDateString()}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
