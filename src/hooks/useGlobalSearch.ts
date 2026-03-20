import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';


export interface SearchResult {
    id: string;
    type: 'task' | 'paper' | 'employee' | 'client';
    title: string;
    subtitle?: string;
    url?: string; // For navigation if we had a router, or just an identifier for the view
    metadata?: any;
}

export function useGlobalSearch() {
    const [results, setResults] = useState<SearchResult[]>([]);
    const [loading, setLoading] = useState(false);

    const search = useCallback(async (term: string) => {
        if (!term.trim()) {
            setResults([]);
            return;
        }

        setLoading(true);
        try {
            // Parallel queries
            const tasksPromise = supabase
                .from('tasks')
                .select('id, title, status, priority')
                .or(`title.ilike.%${term}%,description.ilike.%${term}%`)
                .limit(5);

            const papersPromise = supabase
                .from('papers')
                .select('id, title, status_id, type')
                .or(`title.ilike.%${term}%,abstract.ilike.%${term}%`)
                .limit(5);

            const employeesPromise = supabase
                .from('employees')
                .select('id, name, role, email')
                .or(`name.ilike.%${term}%,email.ilike.%${term}%`)
                .limit(5);

            const clientsPromise = supabase
                .from('clients')
                .select('id, name, email, company')
                .or(`name.ilike.%${term}%,company.ilike.%${term}%`)
                .limit(5);

            const [tasks, papers, employees, clients] = await Promise.all([
                tasksPromise,
                papersPromise,
                employeesPromise,
                clientsPromise
            ]);

            const combinedResults: SearchResult[] = [];

            if (tasks.data) {
                tasks.data.forEach((task: any) => {
                    combinedResults.push({
                        id: task.id,
                        type: 'task',
                        title: task.title,
                        subtitle: `Status: ${task.status} • Priority: ${task.priority}`,
                        metadata: task
                    });
                });
            }

            if (papers.data) {
                papers.data.forEach((paper: any) => {
                    combinedResults.push({
                        id: paper.id,
                        type: 'paper',
                        title: paper.title,
                        subtitle: `Type: ${paper.type}`,
                        metadata: paper
                    });
                });
            }

            if (employees.data) {
                employees.data.forEach((emp: any) => {
                    combinedResults.push({
                        id: emp.id,
                        type: 'employee',
                        title: emp.name,
                        subtitle: `${emp.role} • ${emp.email}`,
                        metadata: emp
                    });
                });
            }

            if (clients.data) {
                clients.data.forEach((client: any) => {
                    combinedResults.push({
                        id: client.id,
                        type: 'client',
                        title: client.name,
                        subtitle: client.company,
                        metadata: client
                    });
                });
            }

            setResults(combinedResults);
        } catch (error) {
            console.error('Global search error:', error);
            setResults([]);
        } finally {
            setLoading(false);
        }
    }, []);

    return {
        results,
        loading,
        search
    };
}
