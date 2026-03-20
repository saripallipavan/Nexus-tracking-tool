import { ChevronRight, Home } from 'lucide-react';

interface BreadcrumbsProps {
    items: { label: string; onClick?: () => void }[];
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
    return (
        <nav className="flex" aria-label="Breadcrumb">
            <ol className="inline-flex items-center space-x-1 md:space-x-3">
                <li className="inline-flex items-center">
                    <button
                        onClick={items[0]?.onClick}
                        className="inline-flex items-center text-sm font-medium text-slate-700 hover:text-blue-600 dark:text-slate-400 dark:hover:text-white"
                    >
                        <Home className="w-4 h-4 mr-2" />
                        Home
                    </button>
                </li>
                {items.slice(1).map((item, index) => (
                    <li key={index}>
                        <div className="flex items-center">
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                            <button
                                onClick={item.onClick}
                                className={`ml-1 text-sm font-medium md:ml-2 ${index === items.length - 2
                                        ? 'text-slate-500 dark:text-slate-400 cursor-default'
                                        : 'text-slate-700 hover:text-blue-600 dark:text-slate-400 dark:hover:text-white'
                                    }`}
                                disabled={index === items.length - 2}
                            >
                                {item.label}
                            </button>
                        </div>
                    </li>
                ))}
            </ol>
        </nav>
    );
}
