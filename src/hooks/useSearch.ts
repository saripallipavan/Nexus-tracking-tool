import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface SearchFilters {
  searchTerm: string;
  status?: string[];
  priority?: string[];
  type?: string[];
  dateFrom?: string;
  dateTo?: string;
  assignedTo?: string[];
  department?: string[];
}

export function useSearch<T>(
  entityType: 'tasks' | 'papers' | 'authors' | 'attendance',
  initialFilters: SearchFilters = { searchTerm: '' }
) {
  const [filters, setFilters] = useState<SearchFilters>(initialFilters);
  const [results, setResults] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [savedFilters, setSavedFilters] = useState<any[]>([]);

  const search = useCallback(async () => {
    setLoading(true);
    try {
      let query = supabase.from(entityType).select('*');

      if (filters.searchTerm) {
        if (entityType === 'tasks' || entityType === 'papers') {
          query = query.or(`title.ilike.%${filters.searchTerm}%,description.ilike.%${filters.searchTerm}%`);
        } else if (entityType === 'authors') {
          query = query.or(`name.ilike.%${filters.searchTerm}%,email.ilike.%${filters.searchTerm}%,affiliation.ilike.%${filters.searchTerm}%`);
        }
      }

      if (filters.status && filters.status.length > 0) {
        query = query.in('status', filters.status);
      }

      if (filters.priority && filters.priority.length > 0) {
        query = query.in('priority', filters.priority);
      }

      if (filters.type && filters.type.length > 0) {
        query = query.in('type', filters.type);
      }

      if (filters.dateFrom) {
        query = query.gte('created_at', filters.dateFrom);
      }

      if (filters.dateTo) {
        query = query.lte('created_at', filters.dateTo);
      }

      if (filters.assignedTo && filters.assignedTo.length > 0) {
        query = query.in('assigned_to', filters.assignedTo);
      }

      const { data, error } = await query;

      if (error) throw error;
      setResults((data as T[]) || []);
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [entityType, filters]);

  const updateFilters = useCallback((newFilters: Partial<SearchFilters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({ searchTerm: '' });
    setResults([]);
  }, []);

  const saveFilter = useCallback(
    async (name: string, isDefault: boolean = false) => {
      try {
        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) return;

        const { error } = await supabase.from('saved_filters').insert({
          employee_id: userData.user.id,
          name,
          entity_type: entityType,
          filters: filters as any,
          is_default: isDefault,
        });

        if (error) throw error;
        await loadSavedFilters();
      } catch (error) {
        console.error('Error saving filter:', error);
      }
    },
    [entityType, filters]
  );

  const loadSavedFilters = useCallback(async () => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;

      const { data, error } = await supabase
        .from('saved_filters')
        .select('*')
        .eq('employee_id', userData.user.id)
        .eq('entity_type', entityType);

      if (error) throw error;
      setSavedFilters(data || []);
    } catch (error) {
      console.error('Error loading saved filters:', error);
    }
  }, [entityType]);

  const applySavedFilter = useCallback((filterId: string) => {
    const filter = savedFilters.find((f) => f.id === filterId);
    if (filter) {
      setFilters(filter.filters);
    }
  }, [savedFilters]);

  const deleteSavedFilter = useCallback(
    async (filterId: string) => {
      try {
        const { error } = await supabase.from('saved_filters').delete().eq('id', filterId);

        if (error) throw error;
        await loadSavedFilters();
      } catch (error) {
        console.error('Error deleting filter:', error);
      }
    },
    [loadSavedFilters]
  );

  return {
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
  };
}
