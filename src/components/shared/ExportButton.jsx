import React, { useState } from 'react';
import { Download, FileText, FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

function exportCSV(filename, columns, rows) {
  const header = columns.map(c => `"${c.label}"`).join(',');
  const body = rows.map(row =>
    columns.map(c => {
      const val = c.value(row);
      return `"${String(val ?? '').replace(/"/g, '""')}"`;
    }).join(',')
  ).join('\n');
  const blob = new Blob([header + '\n' + body], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportPDF(title, columns, rows) {
  const tableRows = rows.map(row =>
    `<tr>${columns.map(c => `<td>${String(c.value(row) ?? '').replace(/</g, '&lt;')}</td>`).join('')}</tr>`
  ).join('');

  const html = `
    <html><head><style>
      body { font-family: Arial, sans-serif; font-size: 11px; margin: 20px; }
      h2 { color: #1e293b; margin-bottom: 12px; }
      table { border-collapse: collapse; width: 100%; }
      th { background: #1e293b; color: white; padding: 6px 10px; text-align: left; font-size: 10px; }
      td { border-bottom: 1px solid #e2e8f0; padding: 5px 10px; }
      tr:nth-child(even) td { background: #f8fafc; }
      .footer { margin-top: 16px; font-size: 9px; color: #94a3b8; }
    </style></head>
    <body>
      <h2>${title}</h2>
      <table>
        <thead><tr>${columns.map(c => `<th>${c.label}</th>`).join('')}</tr></thead>
        <tbody>${tableRows}</tbody>
      </table>
      <div class="footer">Exported ${new Date().toLocaleString()} — Colorado Landlord Compliance App</div>
    </body></html>
  `;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  if (win) {
    win.onload = () => { win.print(); URL.revokeObjectURL(url); };
  }
}

/**
 * ExportButton — drop-in CSV/PDF export for any data table.
 * Props:
 *   filename: string (no extension)
 *   title: string (used in PDF header)
 *   columns: Array<{ label: string, value: (row) => any }>
 *   data: Array<object>
 */
export default function ExportButton({ filename, title, columns, data }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Download className="w-4 h-4" /> Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => exportCSV(filename, columns, data)}>
          <FileSpreadsheet className="w-4 h-4 mr-2 text-emerald-600" /> Export as CSV
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => exportPDF(title, columns, data)}>
          <FileText className="w-4 h-4 mr-2 text-red-500" /> Export as PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}