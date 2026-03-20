export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type EmployeeRole = 'Admin' | 'HR' | 'Manager' | 'Team Lead' | 'Employee' | 'Intern';
export type EmployeeStatus = 'active' | 'probation' | 'exited';
export type WorkMode = 'office' | 'wfh';
export type AttendanceStatus = 'present' | 'absent' | 'on_leave';
export type LeaveType = 'casual' | 'sick' | 'annual' | 'wfh';
export type TaskType = 'long_paper' | 'short_paper';
export type TaskStatus = 'not_started' | 'in_progress' | 'under_review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';
export type PaperType = 'long_paper' | 'short_paper';
export type OnboardingStatus = 'in_progress' | 'completed';
export type OffboardingStatus = 'pending' | 'completed';
export type NotificationType = 'task' | 'attendance' | 'paper' | 'author' | 'hr' | 'system';
export type LeaveRequestStatus = 'pending' | 'approved' | 'rejected';
export type ClientStatus = 'active' | 'inactive' | 'prospect' | 'lead';
export type SubtaskStatus = 'not_started' | 'in_progress' | 'done';
export type ReviewStatus = 'draft' | 'submitted' | 'completed';
export type SubmissionStatus = 'submitted' | 'under_review' | 'revision_requested' | 'accepted' | 'rejected' | 'published';

export interface Database {
  public: {
    Tables: {
      employees: {
        Row: {
          id: string;
          name: string;
          email: string;
          phone: string | null;
          department: string | null;
          role: EmployeeRole;
          manager_id: string | null;
          skills: string[];
          status: EmployeeStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email: string;
          phone?: string | null;
          department?: string | null;
          role?: EmployeeRole;
          manager_id?: string | null;
          skills?: string[];
          status?: EmployeeStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          email?: string;
          phone?: string | null;
          department?: string | null;
          role?: EmployeeRole;
          manager_id?: string | null;
          skills?: string[];
          status?: EmployeeStatus;
          created_at?: string;
          updated_at?: string;
        };
      };
      attendance: {
        Row: {
          id: string;
          employee_id: string;
          date: string;
          clock_in: string | null;
          clock_out: string | null;
          wifi_ssid: string | null;
          ip_address: string | null;
          work_mode: WorkMode;
          status: AttendanceStatus;
          leave_type: LeaveType | null;
          approved_by: string | null;
          created_at: string;
          break_start: string | null;
          break_end: string | null;
          break_duration_minutes: number | null;
          total_work_hours: number | null;
        };
        Insert: {
          id?: string;
          employee_id: string;
          date: string;
          clock_in?: string | null;
          clock_out?: string | null;
          wifi_ssid?: string | null;
          ip_address?: string | null;
          work_mode?: WorkMode;
          status?: AttendanceStatus;
          leave_type?: LeaveType | null;
          approved_by?: string | null;
          created_at?: string;
          break_start?: string | null;
          break_end?: string | null;
          break_duration_minutes?: number | null;
          total_work_hours?: number | null;
        };
        Update: {
          id?: string;
          employee_id?: string;
          date?: string;
          clock_in?: string | null;
          clock_out?: string | null;
          wifi_ssid?: string | null;
          ip_address?: string | null;
          work_mode?: WorkMode;
          status?: AttendanceStatus;
          leave_type?: LeaveType | null;
          approved_by?: string | null;
          created_at?: string;
          break_start?: string | null;
          break_end?: string | null;
          break_duration_minutes?: number | null;
          total_work_hours?: number | null;
        };
      };
      tasks: {
        Row: {
          id: string;
          title: string;
          type: TaskType;
          description: string | null;
          assigned_to: string;
          assigned_by: string;
          status: TaskStatus;
          deadline: string | null;
          priority: TaskPriority;
          file_url: string | null;
          created_at: string;
          updated_at: string;
          approved_by: string | null;
          approved_at: string | null;
        };
        Insert: {
          id?: string;
          title: string;
          type: TaskType;
          description?: string | null;
          assigned_to: string;
          assigned_by: string;
          status?: TaskStatus;
          deadline?: string | null;
          priority?: TaskPriority;
          file_url?: string | null;
          created_at?: string;
          updated_at?: string;
          approved_by?: string | null;
          approved_at?: string | null;
        };
        Update: {
          id?: string;
          title?: string;
          type?: TaskType;
          description?: string | null;
          assigned_to?: string;
          assigned_by?: string;
          status?: TaskStatus;
          deadline?: string | null;
          priority?: TaskPriority;
          file_url?: string | null;
          created_at?: string;
          updated_at?: string;
          approved_by?: string | null;
          approved_at?: string | null;
        };
      };
      authors: {
        Row: {
          id: string;
          name: string;
          email: string;
          phone: string | null;
          affiliation: string | null;
          orcid: string | null;
          notes: string | null;
          approved_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email: string;
          phone?: string | null;
          affiliation?: string | null;
          orcid?: string | null;
          notes?: string | null;
          approved_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          email?: string;
          phone?: string | null;
          affiliation?: string | null;
          orcid?: string | null;
          notes?: string | null;
          approved_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      papers: {
        Row: {
          id: string;
          title: string;
          type: PaperType;
          subject_area: string | null;
          description: string | null;
          status_id: string | null;
          file_url: string | null;
          corresponding_author_id: string | null;
          created_by: string;
          approved_by: string | null;
          created_at: string;
          updated_at: string;
          payment_status: string | null;
          payment_amount: number | null;
          payment_date: string | null;
          payment_method: string | null;
          payment_notes: string | null;
        };
        Insert: {
          id?: string;
          title: string;
          type: PaperType;
          subject_area?: string | null;
          description?: string | null;
          status_id?: string | null;
          file_url?: string | null;
          corresponding_author_id?: string | null;
          created_by: string;
          approved_by?: string | null;
          created_at?: string;
          updated_at?: string;
          payment_status?: string | null;
          payment_amount?: number | null;
          payment_date?: string | null;
          payment_method?: string | null;
          payment_notes?: string | null;
        };
        Update: {
          id?: string;
          title?: string;
          type?: PaperType;
          subject_area?: string | null;
          description?: string | null;
          status_id?: string | null;
          file_url?: string | null;
          corresponding_author_id?: string | null;
          created_by?: string;
          approved_by?: string | null;
          created_at?: string;
          updated_at?: string;
          payment_status?: string | null;
          payment_amount?: number | null;
          payment_date?: string | null;
          payment_method?: string | null;
          payment_notes?: string | null;
        };
      };
      paper_authors: {
        Row: {
          id: string;
          paper_id: string;
          author_id: string;
          is_corresponding: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          paper_id: string;
          author_id: string;
          is_corresponding?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          paper_id?: string;
          author_id?: string;
          is_corresponding?: boolean;
          created_at?: string;
        };
      };
      statuses: {
        Row: {
          id: string;
          name: string;
          color: string;
          order_index: number;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          color?: string;
          order_index?: number;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          color?: string;
          order_index?: number;
          created_by?: string | null;
          created_at?: string;
        };
      };
      hr_onboarding: {
        Row: {
          id: string;
          employee_id: string;
          joining_date: string;
          documents_url: string | null;
          probation_end_date: string | null;
          status: OnboardingStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          joining_date: string;
          documents_url?: string | null;
          probation_end_date?: string | null;
          status?: OnboardingStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          employee_id?: string;
          joining_date?: string;
          documents_url?: string | null;
          probation_end_date?: string | null;
          status?: OnboardingStatus;
          created_at?: string;
          updated_at?: string;
        };
      };
      hr_offboarding: {
        Row: {
          id: string;
          employee_id: string;
          exit_date: string;
          reassigned_to: string | null;
          notes: string | null;
          assets_returned: boolean;
          status: OffboardingStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          exit_date: string;
          reassigned_to?: string | null;
          notes?: string | null;
          assets_returned?: boolean;
          status?: OffboardingStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          employee_id?: string;
          exit_date?: string;
          reassigned_to?: string | null;
          notes?: string | null;
          assets_returned?: boolean;
          status?: OffboardingStatus;
          created_at?: string;
          updated_at?: string;
        };
      };
      notifications: {
        Row: {
          id: string;
          recipient_id: string;
          type: NotificationType;
          message: string;
          is_read: boolean;
          created_at: string;
          sender_id: string | null;
          title: string;
          link: string | null;
        };
        Insert: {
          id?: string;
          recipient_id: string;
          type: NotificationType;
          message: string;
          is_read?: boolean;
          created_at?: string;
          sender_id?: string | null;
          title: string;
          link?: string | null;
        };
        Update: {
          id?: string;
          recipient_id?: string;
          type?: NotificationType;
          message?: string;
          is_read?: boolean;
          created_at?: string;
          sender_id?: string | null;
          title?: string;
          link?: string | null;
        };
      };
      daily_work_logs: {
        Row: {
          id: string;
          employee_id: string;
          date: string;
          service: string;
          country_set: string[];
          data_collected: number;
          data_sent: number;
          clients_contacted: number;
          positive_clients: number;
          remarks: string;
          work_status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          date: string;
          service: string;
          country_set?: string[];
          data_collected?: number;
          data_sent?: number;
          clients_contacted?: number;
          positive_clients?: number;
          remarks?: string;
          work_status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          employee_id?: string;
          date?: string;
          service?: string;
          country_set?: string[];
          data_collected?: number;
          data_sent?: number;
          clients_contacted?: number;
          positive_clients?: number;
          remarks?: string;
          work_status?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      leave_requests: {
        Row: {
          id: string;
          employee_id: string;
          leave_type: LeaveType;
          start_date: string;
          end_date: string;
          reason: string;
          status: LeaveRequestStatus;
          approved_by: string | null;
          approved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          leave_type: LeaveType;
          start_date: string;
          end_date: string;
          reason?: string;
          status?: LeaveRequestStatus;
          approved_by?: string | null;
          approved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          employee_id?: string;
          leave_type?: LeaveType;
          start_date?: string;
          end_date?: string;
          reason?: string;
          status?: LeaveRequestStatus;
          approved_by?: string | null;
          approved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      leave_balance: {
        Row: {
          id: string;
          employee_id: string;
          casual_leave_total: number;
          sick_leave_total: number;
          annual_leave_total: number;
          casual_leave_used: number;
          sick_leave_used: number;
          annual_leave_used: number;
          year: number;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          casual_leave_total?: number;
          sick_leave_total?: number;
          annual_leave_total?: number;
          casual_leave_used?: number;
          sick_leave_used?: number;
          annual_leave_used?: number;
          year?: number;
          updated_at?: string;
        };
        Update: {
          id?: string;
          employee_id?: string;
          casual_leave_total?: number;
          sick_leave_total?: number;
          annual_leave_total?: number;
          casual_leave_used?: number;
          sick_leave_used?: number;
          annual_leave_used?: number;
          year?: number;
          updated_at?: string;
        };
      };
      clients: {
        Row: {
          id: string;
          name: string;
          email: string | null;
          phone: string | null;
          company: string | null;
          status: ClientStatus;
          industry: string | null;
          website: string | null;
          address: string | null;
          notes: string | null;
          notion_id: string | null;
          last_synced_at: string | null;
          assigned_to: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email?: string | null;
          phone?: string | null;
          company?: string | null;
          status?: ClientStatus;
          industry?: string | null;
          website?: string | null;
          address?: string | null;
          notes?: string | null;
          notion_id?: string | null;
          last_synced_at?: string | null;
          assigned_to?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          email?: string | null;
          phone?: string | null;
          company?: string | null;
          status?: ClientStatus;
          industry?: string | null;
          website?: string | null;
          address?: string | null;
          notes?: string | null;
          notion_id?: string | null;
          last_synced_at?: string | null;
          assigned_to?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      comments: {
        Row: {
          id: string;
          entity_type: string;
          entity_id: string;
          employee_id: string;
          content: string;
          mentions: string[] | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          entity_type: string;
          entity_id: string;
          employee_id: string;
          content: string;
          mentions?: string[] | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          entity_type?: string;
          entity_id?: string;
          employee_id?: string;
          content?: string;
          mentions?: string[] | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      activity_log: {
        Row: {
          id: string;
          employee_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string;
          changes: Json | null;
          ip_address: string | null;
          user_agent: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          employee_id?: string | null;
          action: string;
          entity_type: string;
          entity_id: string;
          changes?: Json | null;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          employee_id?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string;
          changes?: Json | null;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
      };
      performance_reviews: {
        Row: {
          id: string;
          employee_id: string;
          reviewer_id: string;
          review_period_start: string;
          review_period_end: string;
          overall_rating: number | null;
          technical_skills: number | null;
          communication: number | null;
          teamwork: number | null;
          achievements: string | null;
          areas_for_improvement: string | null;
          goals: string | null;
          comments: string | null;
          status: ReviewStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          reviewer_id: string;
          review_period_start: string;
          review_period_end: string;
          overall_rating?: number | null;
          technical_skills?: number | null;
          communication?: number | null;
          teamwork?: number | null;
          achievements?: string | null;
          areas_for_improvement?: string | null;
          goals?: string | null;
          comments?: string | null;
          status?: ReviewStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          employee_id?: string;
          reviewer_id?: string;
          review_period_start?: string;
          review_period_end?: string;
          overall_rating?: number | null;
          technical_skills?: number | null;
          communication?: number | null;
          teamwork?: number | null;
          achievements?: string | null;
          areas_for_improvement?: string | null;
          goals?: string | null;
          comments?: string | null;
          status?: ReviewStatus;
          created_at?: string;
          updated_at?: string;
        };
      };
      subtasks: {
        Row: {
          id: string;
          parent_task_id: string;
          title: string;
          description: string | null;
          assigned_to: string | null;
          status: SubtaskStatus;
          order_index: number;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          parent_task_id: string;
          title: string;
          description?: string | null;
          assigned_to?: string | null;
          status?: SubtaskStatus;
          order_index?: number;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          parent_task_id?: string;
          title?: string;
          description?: string | null;
          assigned_to?: string | null;
          status?: SubtaskStatus;
          order_index?: number;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      task_dependencies: {
        Row: {
          id: string;
          task_id: string;
          depends_on_task_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          task_id: string;
          depends_on_task_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          task_id?: string;
          depends_on_task_id?: string;
          created_at?: string;
        };
      };
      journal_submissions: {
        Row: {
          id: string;
          paper_id: string;
          journal_name: string;
          submission_date: string;
          manuscript_id: string | null;
          status: SubmissionStatus;
          reviewer_comments: string | null;
          revision_deadline: string | null;
          decision_date: string | null;
          publication_date: string | null;
          doi: string | null;
          impact_factor: number | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          paper_id: string;
          journal_name: string;
          submission_date: string;
          manuscript_id?: string | null;
          status?: SubmissionStatus;
          reviewer_comments?: string | null;
          revision_deadline?: string | null;
          decision_date?: string | null;
          publication_date?: string | null;
          doi?: string | null;
          impact_factor?: number | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          paper_id?: string;
          journal_name?: string;
          submission_date?: string;
          manuscript_id?: string | null;
          status?: SubmissionStatus;
          reviewer_comments?: string | null;
          revision_deadline?: string | null;
          decision_date?: string | null;
          publication_date?: string | null;
          doi?: string | null;
          impact_factor?: number | null;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      error_logs: {
        Row: {
          id: string;
          error_type: string;
          severity: string;
          message: string;
          user_message: string;
          code: string | null;
          context: Json | null;
          user_id: string | null;
          user_agent: string | null;
          url: string | null;
          timestamp: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          error_type: string;
          severity: string;
          message: string;
          user_message: string;
          code?: string | null;
          context?: Json | null;
          user_id?: string | null;
          user_agent?: string | null;
          url?: string | null;
          timestamp: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          error_type?: string;
          severity?: string;
          message?: string;
          user_message?: string;
          code?: string | null;
          context?: Json | null;
          user_id?: string | null;
          user_agent?: string | null;
          url?: string | null;
          timestamp?: string;
          created_at?: string;
        };
      };
      employee_payment_details: {
        Row: {
          id: string;
          employee_id: string;
          account_holder_name: string;
          bank_name: string;
          account_number: string;
          ifsc_code: string;
          pan_number: string;
          upi_id: string | null;
          payment_method: string;
          status: string;
          approved_by: string | null;
          approved_at: string | null;
          rejection_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          account_holder_name: string;
          bank_name: string;
          account_number: string;
          ifsc_code: string;
          pan_number: string;
          upi_id?: string | null;
          payment_method?: string;
          status?: string;
          approved_by?: string | null;
          approved_at?: string | null;
          rejection_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          employee_id?: string;
          account_holder_name?: string;
          bank_name?: string;
          account_number?: string;
          ifsc_code?: string;
          pan_number?: string;
          upi_id?: string | null;
          payment_method?: string;
          status?: string;
          approved_by?: string | null;
          approved_at?: string | null;
          rejection_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Functions: {
      get_work_log_streak: {
        Args: { emp_id: string };
        Returns: number;
      };
    };
  };
}
