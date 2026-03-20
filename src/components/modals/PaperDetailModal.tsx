import { X, Calendar, FileText, User, Tag, DollarSign } from 'lucide-react';
import type { Database } from '../../lib/database.types';

type Paper = Database['public']['Tables']['papers']['Row'] & {
    status?: Database['public']['Tables']['statuses']['Row'];
    paper_authors?: Array<{
        author: Database['public']['Tables']['authors']['Row'];
        is_corresponding: boolean;
    }>;
};

interface PaperDetailModalProps {
    paper: Paper | null;
    isOpen: boolean;
    onClose: () => void;
}

export function PaperDetailModal({ paper, isOpen, onClose }: PaperDetailModalProps) {
    if (!isOpen || !paper) return null;

    const getPaymentStatusColor = (status: string | null) => {
        switch (status) {
            case 'paid': return 'text-green-600 bg-green-50 dark:bg-green-900/20 dark:text-green-400';
            case 'pending': return 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 dark:text-yellow-400';
            case 'failed': return 'text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400';
            default: return 'text-slate-600 bg-slate-50 dark:bg-slate-800 dark:text-slate-400';
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="flex items-start justify-between p-6 border-b border-slate-200 dark:border-slate-700">
                    <div>
                        <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{paper.title}</h3>
                        <div className="flex items-center gap-2 mt-2">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 capitalize">
                                {paper.type.replace('_', ' ')}
                            </span>
                            {paper.status && (
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                                    {paper.status.name}
                                </span>
                            )}
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors p-1"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <div>
                                <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Details</h4>
                                <div className="space-y-2">
                                    {paper.subject_area && (
                                        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                            <Tag className="w-4 h-4 text-slate-400" />
                                            <span>{paper.subject_area}</span>
                                        </div>
                                    )}
                                    <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                        <Calendar className="w-4 h-4 text-slate-400" />
                                        <span>Created {new Date(paper.created_at).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Authors</h4>
                                <div className="space-y-2">
                                    {paper.paper_authors && paper.paper_authors.length > 0 ? (
                                        paper.paper_authors.map(({ author, is_corresponding }, index) => {
                                            if (!author) return null;
                                            return (
                                                <div key={author.id || index} className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                                    <User className="w-4 h-4 text-slate-400" />
                                                    <span>{author.name}</span>
                                                    {is_corresponding && (
                                                        <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-1.5 py-0.5 rounded">
                                                            Corresponding
                                                        </span>
                                                    )}
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <span className="text-slate-500 italic">No authors listed</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="bg-slate-50 dark:bg-slate-700/30 rounded-lg p-4">
                                <h4 className="text-sm font-medium text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                                    <DollarSign className="w-4 h-4" />
                                    Payment Information
                                </h4>
                                <div className="space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-slate-500 dark:text-slate-400">Status:</span>
                                        <span className={`font-medium capitalize ${getPaymentStatusColor(paper.payment_status)}`}>
                                            {paper.payment_status}
                                        </span>
                                    </div>
                                    {paper.payment_amount && (
                                        <div className="flex justify-between text-slate-700 dark:text-slate-300">
                                            <span className="text-slate-500 dark:text-slate-400">Amount:</span>
                                            <span>${paper.payment_amount.toFixed(2)}</span>
                                        </div>
                                    )}
                                    {paper.payment_date && (
                                        <div className="flex justify-between text-slate-700 dark:text-slate-300">
                                            <span className="text-slate-500 dark:text-slate-400">Date:</span>
                                            <span>{new Date(paper.payment_date).toLocaleDateString()}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {paper.description && (
                                <div>
                                    <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Description</h4>
                                    <p className="text-slate-600 dark:text-slate-300 text-sm whitespace-pre-wrap">
                                        {paper.description}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {paper.file_url && (
                        <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                            <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">Attachments</h4>
                            <a
                                href={paper.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors text-sm font-medium"
                            >
                                <FileText className="w-4 h-4" />
                                View Attached File
                            </a>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
