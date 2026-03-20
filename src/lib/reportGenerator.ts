import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { supabase } from './supabase';

interface ReportData {
    title: string;
    date: string;
    sections: {
        header: string;
        columns: string[];
        data: any[][];
    }[];
}

export const generatePDFReport = (reportData: ReportData) => {
    const doc = new jsPDF();

    // Title
    doc.setFontSize(20);
    doc.text(reportData.title, 14, 22);

    // Date
    doc.setFontSize(12);
    doc.text(`Date: ${reportData.date}`, 14, 32);

    let finalY = 40;

    reportData.sections.forEach((section) => {
        // Section Header
        doc.setFontSize(16);
        doc.text(section.header, 14, finalY);
        finalY += 6;

        // Table
        autoTable(doc, {
            startY: finalY,
            head: [section.columns],
            body: section.data,
            theme: 'grid',
            headStyles: { fillColor: [41, 128, 185], textColor: 255 },
            styles: { fontSize: 10, cellPadding: 3 },
        });

        // Update finalY for next section
        finalY = (doc as any).lastAutoTable.finalY + 15;
    });

    doc.save(`${reportData.title.replace(/\s+/g, '_')}_${reportData.date}.pdf`);
};

export const fetchDailyReportData = async (date: string) => {
    try {
        // 1. Fetch Attendance
        const { data: attendance, error: attError } = await supabase
            .from('attendance')
            .select('*, employee:employee_id(name, role, department)')
            .eq('date', date);

        if (attError) throw attError;

        // 2. Fetch Work Logs
        const { data: workLogs, error: logError } = await supabase
            .from('daily_work_logs')
            .select('*, employee:employee_id(name, role)')
            .eq('date', date);

        if (logError) throw logError;

        // Format for PDF
        const attendanceSection = {
            header: 'Attendance Records',
            columns: ['Employee', 'Role', 'Clock In', 'Clock Out', 'Status'],
            data: attendance?.map(a => [
                a.employee?.name || 'Unknown',
                a.employee?.role || '-',
                a.clock_in ? new Date(a.clock_in).toLocaleTimeString() : '-',
                a.clock_out ? new Date(a.clock_out).toLocaleTimeString() : '-',
                a.status
            ]) || []
        };

        const workLogSection = {
            header: 'Daily Work Logs',
            columns: ['Employee', 'Service', 'Status', 'Data', 'Clients'],
            data: workLogs?.map(w => [
                w.employee?.name || 'Unknown',
                w.service,
                w.work_status,
                w.data_collected || 0,
                w.clients_contacted || 0
            ]) || []
        };

        return {
            title: 'Daily Operations Report',
            date,
            sections: [attendanceSection, workLogSection]
        };

    } catch (error) {
        console.error('Error fetching report data:', error);
        throw error;
    }
};
