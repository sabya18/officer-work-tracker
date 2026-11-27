import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { HeadOfficeWork, MBBook, MBEntry, ReminderItem } from '../types';
import { formatPageRange } from './mbLogic';
import type { LocalStoreSnapshot } from '../services/offlineDb';

const BILL_TYPE_LABELS: Record<MBEntry['billType'], string> = {
  field_measurement: 'Field Measurement',
  monitoring: 'Monitoring Bill',
  street_play_workshop: 'Street Play & Workshop',
};

export function exportMBRegisterToExcel(entries: MBEntry[], books: MBBook[], filename = 'MB_Register_Kendrapara.xlsx') {
  const bookMap = new Map(books.map((b) => [b.id, b.bookNumber]));
  const rows = entries.map((e) => ({
    'MB Book No.': bookMap.get(e.mbBookId) || e.mbBookId,
    'Page No(s)': formatPageRange(e.startPage, e.endPage),
    'Entry Date': e.entryDate,
    'Bill Type': BILL_TYPE_LABELS[e.billType],
    'Work Order No.': e.workOrderNo,
    'Work Order Date': e.workOrderDate || '',
    'Beneficiary / Event': e.beneficiaryName || e.eventType || e.monitoringPeriod || '',
    Block: e.block || '',
    Village: e.village || '',
    Scheme: e.scheme || '',
    'Work Details': e.workDetails,
    Measurements: e.measurements || '',
    'Amount (INR)': e.amount ?? '',
    'Bill Status': e.billStatus,
    'Payment Date': e.paymentDate || '',
    'Letter No.': e.letterNo || '',
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'MB Register');
  XLSX.writeFile(wb, filename);
}

export function exportFullWorkbookToExcel(
  entries: MBEntry[],
  books: MBBook[],
  headOfficeWorks: HeadOfficeWork[],
  reminders: ReminderItem[]
) {
  const bookMap = new Map(books.map((b) => [b.id, b.bookNumber]));
  const wb = XLSX.utils.book_new();

  const mbRows = entries.map((e) => ({
    'MB Book': bookMap.get(e.mbBookId) || e.mbBookId,
    'Pages': formatPageRange(e.startPage, e.endPage),
    'Entry Date': e.entryDate,
    'Bill Type': BILL_TYPE_LABELS[e.billType],
    'Work Order No': e.workOrderNo,
    'Block': e.block || '',
    'Village': e.village || '',
    'Beneficiary': e.beneficiaryName || '',
    'Work Details': e.workDetails,
    'Amount': e.amount ?? '',
    'Status': e.billStatus,
    'Payment Date': e.paymentDate || '',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(mbRows), 'MB Register');

  const hoRows = headOfficeWorks.map((h) => ({
    'Task Type': h.taskType,
    Title: h.title,
    Department: h.department || '',
    Priority: h.priority,
    'Assigned Date': h.assignedDate,
    'Due Date': h.dueDate || '',
    Status: h.status,
    'Letter No': h.letterNo || '',
    'Letter Date': h.letterDate || '',
    Remarks: h.remarks || '',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(hoRows), 'Head Office Works');

  const remRows = reminders.map((r) => ({
    Title: r.title,
    Category: r.category,
    'Due Date': r.dueDate,
    Completed: r.isCompleted ? 'Yes' : 'No',
    Description: r.description || '',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(remRows), 'Reminders');

  XLSX.writeFile(wb, `Officer_Work_Tracker_Export_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportMBRegisterToPDF(entries: MBEntry[], books: MBBook[], title = 'Kendrapara Division — MB Register') {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const bookMap = new Map(books.map((b) => [b.id, b.bookNumber]));

  doc.setFontSize(13);
  doc.text('Directorate of Ground Water Development, Odisha', 14, 14);
  doc.setFontSize(10);
  doc.text(`${title} | Generated: ${new Date().toLocaleDateString('en-IN')}`, 14, 20);

  autoTable(doc, {
    startY: 25,
    head: [['MB No.', 'Pages', 'Date', 'Bill Type', 'Work Order', 'Block / Village', 'Work Details', 'Status', 'Payment Date']],
    body: entries.map((e) => [
      bookMap.get(e.mbBookId) || '',
      formatPageRange(e.startPage, e.endPage),
      e.entryDate,
      BILL_TYPE_LABELS[e.billType],
      e.workOrderNo,
      [e.block, e.village].filter(Boolean).join(' / '),
      e.workDetails.slice(0, 70),
      e.billStatus,
      e.paymentDate || '-',
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [15, 76, 129] },
  });

  doc.save(`MB_Register_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportHeadOfficeToPDF(works: HeadOfficeWork[]) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFontSize(13);
  doc.text('Directorate of Ground Water Development, Odisha — Head Office Works', 14, 14);
  doc.setFontSize(10);
  doc.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, 14, 20);

  autoTable(doc, {
    startY: 25,
    head: [['Type', 'Title', 'Department', 'Priority', 'Due Date', 'Status', 'Letter No.', 'Remarks']],
    body: works.map((w) => [
      w.taskType,
      w.title,
      w.department || '-',
      w.priority,
      w.dueDate || '-',
      w.status,
      w.letterNo || '-',
      (w.remarks || '-').slice(0, 50),
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [15, 76, 129] },
  });

  doc.save(`Head_Office_Works_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function downloadFullBackupJson(snapshot: LocalStoreSnapshot) {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'Officer Work Tracker — DGWD Odisha',
    version: 1,
    data: snapshot,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `OWT_Full_Backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
