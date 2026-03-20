import { useState, useEffect, useRef } from 'react';
import { Search, X, FileText, Users, ClipboardList, Briefcase, Command } from 'lucide-react';
import { useGlobalSearch, SearchResult } from '../hooks/useGlobalSearch';
import { useDebounce } from '../hooks/useDebounce';

interface GlobalSearchBarProps {
    onNavigate?: (view: string, id?: string) => void;
}

export function GlobalSearchBar({ onNavigate }: GlobalSearchBarProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const debouncedQuery = useDebounce(query, 300);
    const { results, loading, search } = useGlobalSearch();
    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                setIsOpen(true);
                setTimeout(() => inputRef.current?.focus(), 100);
            }
            if (e.key === 'Escape') {
                setIsOpen(false);
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, []);

    useEffect(() => {
        if (debouncedQuery) {
            search(debouncedQuery);
        }
    }, [debouncedQuery, search]);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    const getIcon = (type: SearchResult['type']) => {
        switch (type) {
            case 'task': return <ClipboardList className="w-4 h-4 text-blue-500" />;
            case 'paper': return <FileText className="w-4 h-4 text-purple-500" />;
            case 'employee': return <Users className="w-4 h-4 text-green-500" />;
            case 'client': return <Briefcase className="w-4 h-4 text-amber-500" />;
            default: return <Search className="w-4 h-4 text-slate-400" />;
        }
    };

    const handleSelect = (result: SearchResult) => {
        setIsOpen(false);
        setQuery('');

        // Map result types to views
        // This depends on how Layout handles navigation and if it supports passing IDs
        // For now, we'll just navigate to the main view
        let view = 'dashboard';
        switch (result.type) {
            case 'task': view = 'tasks'; break;
            case 'paper': view = 'papers'; break;
            case 'employee': view = 'employees'; break;
            case 'client': view = 'clients'; break;
        }

        if (onNavigate) {
            onNavigate(view, result.id);
        }
    };

    if (!isOpen) {
        return (
            <button
                onClick={() => {
                    setIsOpen(true);
                    setTimeout(() => inputRef.current?.focus(), 100);
                }}
                className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-500 dark:text-slate-400 transition-colors text-sm w-full sm:w-64 border border-transparent hover:border-slate-300 dark:hover:border-slate-500"
            >
                <Search className="w-4 h-4" />
                <span className="flex-1 text-left hidden sm:block">Search...</span>
                <span className="flex-1 text-left sm:hidden">Search</span>
                <kbd className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Command className="w-3 h-3" />
                    K
                </kbd>
            </button>
        );
    }

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/50 backdrop-blur-sm p-4">
            <div
                ref={containerRef}
                className="w-full max-w-2xl bg-white dark:bg-slate-800 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh] animate-in fade-in zoom-in-95 duration-200"
            >
                <div className="flex items-center gap-3 p-4 border-b border-slate-200 dark:border-slate-700">
                    <Search className="w-5 h-5 text-slate-400" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search tasks, papers, employees..."
                        className="flex-1 bg-transparent border-none outline-none text-lg text-slate-900 dark:text-white placeholder-slate-400"
                    />
                    <button
                        onClick={() => setIsOpen(false)}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
                    >
                        <X className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                    </button>
                </div>

                <div className="overflow-y-auto p-2">
                    {loading ? (
                        <div className="py-8 text-center text-slate-500 dark:text-slate-400">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                            Searching...
                        </div>
                    ) : results.length > 0 ? (
                        <div className="space-y-1">
                            {results.map((result) => (
                                <button
                                    key={`${result.type}-${result.id}`}
                                    onClick={() => handleSelect(result)}
                                    className="w-full flex items-center gap-3 p-3 hover:bg-slate-100 dark:hover:bg-slate-700/50 rounded-lg transition-colors text-left group"
                                >
                                    <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-lg group-hover:bg-white dark:group-hover:bg-slate-600 transition-colors">
                                        {getIcon(result.type)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-slate-900 dark:text-white truncate">
                                            {result.title}
                                        </p>
                                        {result.subtitle && (
                                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                                {result.subtitle}
                                            </p>
                                        )}
                                    </div>
                                    <span className="text-xs font-medium px-2 py-1 rounded bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 capitalize">
                                        {result.type}
                                    </span>
                                </button>
                            ))}
                        </div>
                    ) : query ? (
                        <div className="py-12 text-center text-slate-500 dark:text-slate-400">
                            <Search className="w-12 h-12 mx-auto mb-3 opacity-20" />
                            <p>No results found for "{query}"</p>
                        </div>
                    ) : (
                        <div className="py-12 text-center text-slate-500 dark:text-slate-400">
                            <Command className="w-12 h-12 mx-auto mb-3 opacity-20" />
                            <p>Type to search across Nexus</p>
                        </div>
                    )}
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 flex justify-between px-4">
                    <span>
                        <kbd className="font-sans px-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded">↑</kbd>
                        <kbd className="font-sans px-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded ml-1">↓</kbd> to navigate
                    </span>
                    <span>
                        <kbd className="font-sans px-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded">Enter</kbd> to select
                    </span>
                    <span>
                        <kbd className="font-sans px-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded">Esc</kbd> to close
                    </span>
                </div>
            </div>
        </div>
    );
}
