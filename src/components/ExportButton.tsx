import { useState } from 'react';
import { Download, FileText, File, Printer } from 'lucide-react';
import { exportToCSV, exportToJSON, exportToHTML, printTable } from '../lib/exporters';

interface ExportButtonProps<T extends Record<string, any>> {
  data: T[];
  filename?: string;
  title?: string;
  className?: string;
}

export function ExportButton<T extends Record<string, any>>({
  data,
  filename = 'export',
  title = 'Data Export',
  className = '',
}: ExportButtonProps<T>) {
  const [isOpen, setIsOpen] = useState(false);

  const handleExport = (format: 'csv' | 'json' | 'html') => {
    const filenameWithExt = `${filename}.${format}`;

    switch (format) {
      case 'csv':
        exportToCSV(data, { filename: filenameWithExt });
        break;
      case 'json':
        exportToJSON(data, { filename: filenameWithExt });
        break;
      case 'html':
        exportToHTML(data, { filename: filenameWithExt, title });
        break;
    }

    setIsOpen(false);
  };

  const handlePrint = () => {
    printTable(data, { title });
    setIsOpen(false);
  };

  if (!data || data.length === 0) {
    return null;
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors ${className}`}
      >
        <Download className="w-4 h-4" />
        Export
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-slate-200 z-50 py-1">
            <button
              onClick={() => handleExport('csv')}
              className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              Export as CSV
            </button>
            <button
              onClick={() => handleExport('json')}
              className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
            >
              <File className="w-4 h-4" />
              Export as JSON
            </button>
            <button
              onClick={() => handleExport('html')}
              className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              Export as HTML
            </button>
            <hr className="my-1 border-slate-200" />
            <button
              onClick={handlePrint}
              className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
          </div>
        </>
      )}
    </div>
  );
}
