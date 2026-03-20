export interface ExportOptions {
  filename?: string;
  includeHeaders?: boolean;
  dateFormat?: string;
}

export function exportToCSV<T extends Record<string, any>>(
  data: T[],
  options: ExportOptions = {}
): void {
  const {
    filename = 'export.csv',
    includeHeaders = true,
    dateFormat = 'YYYY-MM-DD'
  } = options;

  if (!data || data.length === 0) {
    console.warn('No data to export');
    return;
  }

  const headers = Object.keys(data[0]);

  const csvContent = [
    includeHeaders ? headers.join(',') : null,
    ...data.map(row =>
      headers
        .map(header => {
          const value = row[header];

          if (value === null || value === undefined) {
            return '';
          }

          if (value instanceof Date) {
            return formatDate(value, dateFormat);
          }

          const stringValue = String(value);

          if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
            return `"${stringValue.replace(/"/g, '""')}"`;
          }

          return stringValue;
        })
        .join(',')
    ),
  ]
    .filter(Boolean)
    .join('\n');

  downloadFile(csvContent, filename, 'text/csv;charset=utf-8;');
}

export function exportToJSON<T>(
  data: T,
  options: ExportOptions = {}
): void {
  const { filename = 'export.json' } = options;

  const jsonContent = JSON.stringify(data, null, 2);
  downloadFile(jsonContent, filename, 'application/json');
}

export function exportToHTML<T extends Record<string, any>>(
  data: T[],
  options: ExportOptions & { title?: string } = {}
): void {
  const {
    filename = 'export.html',
    title = 'Data Export',
    includeHeaders = true
  } = options;

  if (!data || data.length === 0) {
    console.warn('No data to export');
    return;
  }

  const headers = Object.keys(data[0]);

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      margin: 20px;
      background: #f5f5f5;
    }
    h1 {
      color: #333;
    }
    table {
      border-collapse: collapse;
      width: 100%;
      background: white;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    th, td {
      border: 1px solid #ddd;
      padding: 12px;
      text-align: left;
    }
    th {
      background-color: #4CAF50;
      color: white;
      font-weight: bold;
    }
    tr:nth-child(even) {
      background-color: #f2f2f2;
    }
    tr:hover {
      background-color: #e8e8e8;
    }
  </style>
</head>
<body>
  <h1>${title}</h1>
  <p>Generated on: ${new Date().toLocaleString()}</p>
  <table>
    ${includeHeaders ? `
    <thead>
      <tr>
        ${headers.map(h => `<th>${escapeHTML(h)}</th>`).join('')}
      </tr>
    </thead>
    ` : ''}
    <tbody>
      ${data.map(row => `
      <tr>
        ${headers.map(h => `<td>${escapeHTML(String(row[h] || ''))}</td>`).join('')}
      </tr>
      `).join('')}
    </tbody>
  </table>
</body>
</html>
  `.trim();

  downloadFile(htmlContent, filename, 'text/html');
}

function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  link.style.display = 'none';

  document.body.appendChild(link);
  link.click();

  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 100);
}

function formatDate(date: Date, format: string): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  return format
    .replace('YYYY', String(year))
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds);
}

function escapeHTML(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

export function printTable<T extends Record<string, any>>(
  data: T[],
  options: { title?: string } = {}
): void {
  const { title = 'Data Export' } = options;

  if (!data || data.length === 0) {
    console.warn('No data to print');
    return;
  }

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    console.error('Could not open print window');
    return;
  }

  const headers = Object.keys(data[0]);

  printWindow.document.write(`
<!DOCTYPE html>
<html>
<head>
  <title>${title}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; }
    h1 { color: #333; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background-color: #4CAF50; color: white; }
    @media print {
      button { display: none; }
    }
  </style>
</head>
<body>
  <h1>${title}</h1>
  <button onclick="window.print()">Print</button>
  <button onclick="window.close()">Close</button>
  <br><br>
  <table>
    <thead>
      <tr>
        ${headers.map(h => `<th>${escapeHTML(h)}</th>`).join('')}
      </tr>
    </thead>
    <tbody>
      ${data.map(row => `
      <tr>
        ${headers.map(h => `<td>${escapeHTML(String(row[h] || ''))}</td>`).join('')}
      </tr>
      `).join('')}
    </tbody>
  </table>
</body>
</html>
  `);

  printWindow.document.close();
}
