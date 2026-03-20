import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';

interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  type: 'task' | 'paper' | 'leave';
  priority?: string;
  status?: string;
}

interface WorkLog {
  id: string;
  service: string;
  work_status: string;
  remarks: string;
  data_collected: number;
  clients_contacted: number;
  date: string;
}

interface Users {
  id: string;
  name: string;
  role: string;
}

export function CalendarView() {
  const { employee } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [workLogs, setWorkLogs] = useState<WorkLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'month' | 'week'>('month');

  // Team View Logic
  const [teamMembers, setTeamMembers] = useState<Users[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>(''); // Default to self later
  const canViewOthers = employee?.role && ['Admin', 'HR', 'Manager', 'Team Lead'].includes(employee.role);


  useEffect(() => {
    if (employee) {
      // Initialize selectedUserId to self
      if (!selectedUserId) setSelectedUserId(employee.id);

      if (canViewOthers) {
        loadTeamMembers();
      }
    }
  }, [employee]);

  useEffect(() => {
    if (selectedUserId) {
      loadCalendarEvents();
      if (selectedDate) loadWorkLogsForDate(selectedDate);
    }
  }, [selectedUserId, currentDate, view, selectedDate]); // Reload when user changes

  const loadTeamMembers = async () => {
    try {
      let query = supabase.from('employees').select('id, name, role').eq('status', 'active');

      // Filter by department for Team Lead / Manager if needed, but 'Admin'/'HR' see all.
      // For simplicity, let's just let them see everyone or filter by department if they have one.
      if (employee?.role === 'Team Lead' || employee?.role === 'Manager') {
        if (employee.department) {
          query = query.eq('department', employee.department);
        }
      }

      const { data } = await query.order('name');
      if (data) {
        // Filter out Admins from the list as requested ("showing admin also" -> remove)
        setTeamMembers(data.filter(u => u.role !== 'Admin'));
      }
    } catch (e) {
      console.error("Error loading team members", e);
    }
  }

  const loadCalendarEvents = async () => {
    if (!selectedUserId) return;
    setLoading(true);
    try {
      const startDate = getStartDate();
      const endDate = getEndDate();

      const tasksPromise = supabase
        .from('tasks')
        .select('id, title, deadline, priority, status')
        .eq('assigned_to', selectedUserId)
        .not('deadline', 'is', null)
        .gte('deadline', startDate.toISOString())
        .lte('deadline', endDate.toISOString());

      const papersPromise = supabase
        .from('papers')
        .select('id, title, created_at, status')
        .eq('created_by', selectedUserId)
        .not('created_at', 'is', null)
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      const [tasksResult, papersResult] = await Promise.all([tasksPromise, papersPromise]);

      const taskEvents: CalendarEvent[] = (tasksResult.data || []).map(task => ({
        id: task.id,
        title: task.title,
        date: task.deadline!,
        type: 'task',
        priority: task.priority,
        status: task.status,
      }));

      const paperEvents: CalendarEvent[] = (papersResult.data || []).map(paper => ({
        id: paper.id,
        title: paper.title,
        date: paper.created_at!,
        type: 'paper',
        status: paper.status,
      }));

      setEvents([...taskEvents, ...paperEvents]);
    } catch (error) {
      console.error('Error loading calendar events:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadWorkLogsForDate = async (date: Date) => {
    if (!selectedUserId) return;

    try {
      // Format date as YYYY-MM-DD
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;

      const { data, error } = await supabase
        .from('daily_work_logs')
        .select('id, service, work_status, remarks, data_collected, clients_contacted, date')
        .eq('employee_id', selectedUserId)
        .eq('date', dateStr);

      if (error) throw error;
      setWorkLogs(data || []);
    } catch (error) {
      console.error("Error loading daily work logs", error);
      setWorkLogs([]);
    }
  }

  const getStartDate = () => {
    if (view === 'month') {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const day = date.getDay();
      date.setDate(date.getDate() - day);
      return date;
    } else {
      const date = new Date(currentDate);
      const day = date.getDay();
      date.setDate(date.getDate() - day);
      return date;
    }
  };

  const getEndDate = () => {
    if (view === 'month') {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
      const day = date.getDay();
      date.setDate(date.getDate() + (6 - day));
      return date;
    } else {
      const date = new Date(currentDate);
      const day = date.getDay();
      date.setDate(date.getDate() + (6 - day));
      return date;
    }
  };

  const getDaysInMonth = () => {
    const startDate = getStartDate();
    const endDate = getEndDate();
    const days = [];
    const current = new Date(startDate);

    while (current <= endDate) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    return days;
  };

  const getEventsForDate = (date: Date) => {
    return events.filter(event => {
      const eventDate = new Date(event.date);
      return eventDate.toDateString() === date.toDateString();
    });
  };

  const previousPeriod = () => {
    const newDate = new Date(currentDate);
    if (view === 'month') {
      newDate.setMonth(newDate.getMonth() - 1);
    } else {
      newDate.setDate(newDate.getDate() - 7);
    }
    setCurrentDate(newDate);
  };

  const nextPeriod = () => {
    const newDate = new Date(currentDate);
    if (view === 'month') {
      newDate.setMonth(newDate.getMonth() + 1);
    } else {
      newDate.setDate(newDate.getDate() + 7);
    }
    setCurrentDate(newDate);
  };

  const goToToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isCurrentMonth = (date: Date) => {
    return date.getMonth() === currentDate.getMonth();
  };

  const getEventColor = (event: CalendarEvent) => {
    if (event.type === 'task') {
      if (event.priority === 'high') return 'bg-red-500 text-white';
      if (event.priority === 'medium') return 'bg-yellow-500 text-white';
      return 'bg-blue-500 text-white';
    }
    return 'bg-purple-500 text-white';
  };

  const formatMonthYear = () => {
    return currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Calendar</h2>
          <p className="text-slate-600 mt-1">View your tasks, papers, and deadlines</p>
        </div>
        <div className="flex items-center gap-2">
          {canViewOthers && teamMembers.length > 0 && (
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500"
            >
              <option value={employee?.id}>My Calendar</option>
              <optgroup label="Team Members">
                {teamMembers.filter(m => m.id !== employee?.id).map(m => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </optgroup>
            </select>
          )}
          <button
            onClick={() => setView('month')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${view === 'month'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
              }`}
          >
            Month
          </button>
          <button
            onClick={() => setView('week')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${view === 'week'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
              }`}
          >
            Week
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-slate-900">{formatMonthYear()}</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={goToToday}
              className="px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            >
              Today
            </button>
            <button
              onClick={previousPeriod}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-slate-600" />
            </button>
            <button
              onClick={nextPeriod}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <ChevronRight className="w-5 h-5 text-slate-600" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-px bg-slate-200 rounded-lg overflow-hidden">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div
              key={day}
              className="bg-slate-50 py-2 text-center text-sm font-semibold text-slate-700"
            >
              {day}
            </div>
          ))}

          {getDaysInMonth().map((day, index) => {
            const dayEvents = getEventsForDate(day);
            const today = isToday(day);
            const currentMonth = isCurrentMonth(day);
            // Highlight selected date
            const isSelected = selectedDate && day.toDateString() === selectedDate.toDateString();

            return (
              <div
                key={index}
                onClick={() => setSelectedDate(day)}
                className={`bg-white min-h-24 p-2 cursor-pointer hover:bg-slate-50 transition-colors ${!currentMonth ? 'opacity-50' : ''
                  } ${isSelected ? 'ring-2 ring-indigo-500 ring-inset z-10' : ''}`}
              >
                <div
                  className={`text-sm font-medium mb-1 ${today
                    ? 'bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center'
                    : 'text-slate-700'
                    }`}
                >
                  {day.getDate()}
                </div>
                <div className="space-y-1">
                  {dayEvents.slice(0, 2).map(event => (
                    <div
                      key={event.id}
                      className={`text-xs px-2 py-1 rounded truncate ${getEventColor(event)}`}
                      title={event.title}
                    >
                      {event.title}
                    </div>
                  ))}
                  {dayEvents.length > 2 && (
                    <div className="text-xs text-slate-500 px-2">
                      +{dayEvents.length - 2} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedDate && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">
              Events for {selectedDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </h3>
            <div className="space-y-3">
              {getEventsForDate(selectedDate).map(event => (
                <div
                  key={event.id}
                  className="flex items-center gap-3 p-4 border border-slate-200 rounded-lg hover:border-blue-300 transition-colors"
                >
                  <div className={`w-3 h-3 rounded-full ${getEventColor(event)}`}></div>
                  <div className="flex-1">
                    <p className="font-medium text-slate-900">{event.title}</p>
                    <p className="text-sm text-slate-500 capitalize">
                      {event.type} {event.priority && `• ${event.priority} priority`}
                    </p>
                  </div>
                  {event.status && (
                    <span className="text-xs px-3 py-1 rounded-full bg-slate-100 text-slate-700 capitalize">
                      {event.status.replace('_', ' ')}
                    </span>
                  )}
                </div>
              ))}
              {getEventsForDate(selectedDate).length === 0 && (
                <div className="text-center py-8 text-slate-500">
                  <CalendarIcon className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                  <p>No events on this day</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">
              Work Done on {selectedDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </h3>
            <div className="space-y-3">
              {workLogs.length > 0 ? (
                workLogs.map(log => (
                  <div key={log.id} className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className='flex flex-wrap gap-2 mb-2'>
                      <span className="text-xs font-semibold px-2 py-1 bg-blue-100 text-blue-800 rounded">{log.service}</span>
                      <span className="text-xs font-semibold px-2 py-1 bg-green-100 text-green-800 rounded">Status: {log.work_status}</span>
                    </div>
                    <div className='flex justify-between items-start mb-2'>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>Data: {log.data_collected}</span>
                        <span>•</span>
                        <span>Clients: {log.clients_contacted}</span>
                      </div>
                    </div>
                    <p className="text-slate-600 text-sm whitespace-pre-wrap mt-2">{log.remarks}</p>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <p>No work logs found for this date.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
