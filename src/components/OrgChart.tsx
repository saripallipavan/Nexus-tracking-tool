import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { User, ChevronDown, ChevronRight } from 'lucide-react';

interface EmployeeNode {
    id: string;
    name: string;
    role: string;
    department: string | null;
    children: EmployeeNode[];
}

export function OrgChart() {
    const [tree, setTree] = useState<EmployeeNode[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadOrgChart();
    }, []);

    const loadOrgChart = async () => {
        try {
            const { data: employees, error } = await supabase
                .from('employees')
                .select('id, name, role, department, manager_id')
                .eq('status', 'active');

            if (error) throw error;

            const buildTree = (employees: any[]) => {
                const map = new Map<string, EmployeeNode>();
                const roots: EmployeeNode[] = [];

                // Initialize nodes
                employees.forEach(emp => {
                    map.set(emp.id, { ...emp, children: [] });
                });

                // Build hierarchy
                employees.forEach(emp => {
                    const node = map.get(emp.id);
                    if (emp.manager_id && map.has(emp.manager_id)) {
                        map.get(emp.manager_id)!.children.push(node!);
                    } else {
                        roots.push(node!);
                    }
                });

                return roots;
            };

            setTree(buildTree(employees || []));
        } catch (error) {
            console.error('Error loading org chart:', error);
        } finally {
            setLoading(false);
        }
    };

    const TreeNode = ({ node, level = 0 }: { node: EmployeeNode; level?: number }) => {
        const [expanded, setExpanded] = useState(true);
        const hasChildren = node.children.length > 0;

        return (
            <div className="ml-6 relative">
                {level > 0 && (
                    <div className="absolute -left-6 top-6 w-6 h-px bg-slate-300 dark:bg-slate-600" />
                )}
                {level > 0 && (
                    <div className="absolute -left-6 -top-4 bottom-6 w-px bg-slate-300 dark:bg-slate-600" />
                )}

                <div className="flex items-center gap-2 mb-4">
                    <div
                        className={`p-3 rounded-xl border transition-all ${hasChildren
                                ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 shadow-sm'
                                : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-700'
                            }`}
                    >
                        <div className="flex items-center gap-3">
                            <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-full">
                                <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                                <p className="font-semibold text-slate-900 dark:text-white text-sm">{node.name}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">{node.role}</p>
                            </div>
                            {hasChildren && (
                                <button
                                    onClick={() => setExpanded(!expanded)}
                                    className="ml-2 p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
                                >
                                    {expanded ? (
                                        <ChevronDown className="w-4 h-4 text-slate-400" />
                                    ) : (
                                        <ChevronRight className="w-4 h-4 text-slate-400" />
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {expanded && hasChildren && (
                    <div className="border-l border-slate-300 dark:border-slate-600 ml-6 pl-6 pt-2">
                        {node.children.map(child => (
                            <TreeNode key={child.id} node={child} level={level + 1} />
                        ))}
                    </div>
                )}
            </div>
        );
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="p-6 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-x-auto">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Organization Structure</h3>
            <div className="min-w-[600px]">
                {tree.map(node => (
                    <TreeNode key={node.id} node={node} />
                ))}
                {tree.length === 0 && (
                    <p className="text-slate-500 dark:text-slate-400 text-center py-8">No organization structure found</p>
                )}
            </div>
        </div>
    );
}
