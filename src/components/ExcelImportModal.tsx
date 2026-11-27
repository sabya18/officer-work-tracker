import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { AlertTriangle, CheckCircle2, FileSpreadsheet, ShieldAlert, Upload, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { BillType, MBEntry } from '../types';
import { suggestNextPage } from '../utils/mbLogic';
import { isSensitiveColumnName, sanitizeImportedText } from '../utils/sensitiveIdGuard';

interface ExcelImportModalProps {
  onClose: () => void;
}

type TargetField =
  | 'ignore'
  | 'workOrderNo'
  | 'workOrderDate'
  | 'beneficiaryName'
  | 'block'
  | 'village'
  | 'scheme'
  | 'workDetails'
  | 'amount'
  | 'startPage'
  | 'endPage'
  | 'entryDate';

const FIELD_OPTIONS: Array<{ value: TargetField; label: string }> = [
  { value: 'ignore', label: '— Skip Column —' },
  { value: 'workOrderNo', label: 'Work Order No.' },
  { value: 'workOrderDate', label: 'Work Order Date' },
  { value: 'beneficiaryName', label: 'Beneficiary Name' },
  { value: 'block', label: 'Block' },
  { value: 'village', label: 'Village' },
  { value: 'scheme', label: 'Scheme' },
  { value: 'workDetails', label: 'Work Details' },
  { value: 'amount', label: 'Amount (INR)' },
  { value: 'startPage', label: 'MB Start Page' },
  { value: 'endPage', label: 'MB End Page' },
  { value: 'entryDate', label: 'Entry Date' },
];

function autoGuessField(header: string): TargetField {
  const h = header.toLowerCase().trim();
  if (isSensitiveColumnName(h)) return 'ignore';
  if (h.includes('work order') && h.includes('date')) return 'workOrderDate';
  if (h.includes('work order') || h.includes('wo no') || h === 'wo') return 'workOrderNo';
  if (h.includes('beneficiar') || h.includes('farmer') || h.includes('name')) return 'beneficiaryName';
  if (h.includes('block')) return 'block';
  if (h.includes('village') || h.includes('gp')) return 'village';
  if (h.includes('scheme')) return 'scheme';
  if (h.includes('detail') || h.includes('work') || h.includes('description')) return 'workDetails';
  if (h.includes('amount') || h.includes('cost')) return 'amount';
  if (h.includes('start') && h.includes('page')) return 'startPage';
  if (h.includes('end') && h.includes('page')) return 'endPage';
  if (h.includes('date')) return 'entryDate';
  return 'ignore';
}

export const ExcelImportModal: React.FC<ExcelImportModalProps> = ({ onClose }) => {
  const { mbBooks, mbEntries, bulkImportMBEntries } = useApp();
  const [targetBookId, setTargetBookId] = useState(
    mbBooks.find((b) => b.status === 'active')?.id || mbBooks[0]?.id || ''
  );
  const [billType, setBillType] = useState<BillType>('field_measurement');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [mapping, setMapping] = useState<Record<string, TargetField>>({});
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [importedCount, setImportedCount] = useState<number | null>(null);

  const sensitiveHeaders = useMemo(
    () => headers.filter((h) => isSensitiveColumnName(h)),
    [headers]
  );

  const handleFile = async (file: File | null) => {
    if (!file) return;
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const firstSheet = wb.Sheets[wb.SheetNames[0]];
    const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });
    if (json.length === 0) {
      alert('The selected spreadsheet is empty.');
      return;
    }
    const cols = Object.keys(json[0]);
    const initialMap: Record<string, TargetField> = {};
    for (const c of cols) {
      initialMap[c] = autoGuessField(c);
    }
    setHeaders(cols);
    setRows(json);
    setMapping(initialMap);
    setImportedCount(null);
  };

  const parsedPreview = useMemo(() => {
    const existingKeys = new Set(
      mbEntries.map(
        (e) =>
          `${e.workOrderNo.toLowerCase()}::${(e.beneficiaryName || '').toLowerCase()}`
      )
    );

    const book = mbBooks.find((b) => b.id === targetBookId);
    let nextPage = book ? suggestNextPage(book, mbEntries) : 1;

    return rows.map((row, index) => {
      const record: Partial<Omit<MBEntry, 'id' | 'createdAt' | 'updatedAt'>> = {
        mbBookId: targetBookId,
        billType,
        billStatus: 'Not started',
        attachments: [],
      };

      for (const col of headers) {
        const target = mapping[col];
        if (!target || target === 'ignore' || isSensitiveColumnName(col)) continue;
        const val = sanitizeImportedText(row[col]);
        if (!val) continue;

        if (target === 'amount' || target === 'startPage' || target === 'endPage') {
          const num = Number(val);
          if (!Number.isNaN(num)) record[target] = num;
        } else {
          (record as Record<string, unknown>)[target] = val;
        }
      }

      if (!record.workOrderNo) record.workOrderNo = `IMP-${index + 1}`;
      if (!record.workDetails) record.workDetails = 'Imported beneficiary / work order entry';
      if (!record.entryDate) record.entryDate = new Date().toISOString().slice(0, 10);

      if (!record.startPage) {
        record.startPage = nextPage;
        record.endPage = nextPage;
        nextPage += 1;
      } else if (!record.endPage) {
        record.endPage = record.startPage;
      }

      const dupKey = `${String(record.workOrderNo).toLowerCase()}::${String(
        record.beneficiaryName || ''
      ).toLowerCase()}`;
      const isDuplicate = existingKeys.has(dupKey);
      existingKeys.add(dupKey);

      return { record: record as Omit<MBEntry, 'id' | 'createdAt' | 'updatedAt'>, isDuplicate };
    });
  }, [rows, headers, mapping, targetBookId, billType, mbEntries, mbBooks]);

  const duplicateCount = parsedPreview.filter((p) => p.isDuplicate).length;
  const readyToImport = parsedPreview.filter((p) => !(skipDuplicates && p.isDuplicate));

  const handleImport = () => {
    const count = bulkImportMBEntries(readyToImport.map((p) => p.record));
    setImportedCount(count);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-[#0f4c81]" />
            <div>
              <h2 className="font-bold text-slate-900">Import Excel / CSV</h2>
              <p className="text-xs text-slate-500">
                Beneficiary lists, work orders, or past entries into archived MB 24/24-25
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Target Book & Bill Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target MB Book
              </label>
              <select
                value={targetBookId}
                onChange={(e) => setTargetBookId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                {mbBooks.map((b) => (
                  <option key={b.id} value={b.id}>
                    MB {b.bookNumber} ({b.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Default Bill Type
              </label>
              <select
                value={billType}
                onChange={(e) => setBillType(e.target.value as BillType)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                <option value="field_measurement">Field Measurement Bill</option>
                <option value="monitoring">Monitoring Bill</option>
                <option value="street_play_workshop">Street Play &amp; Workshop Bill</option>
              </select>
            </div>
          </div>

          {/* File Upload */}
          <label className="flex flex-col items-center justify-center p-6 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer transition">
            <Upload className="w-7 h-7 text-[#0f4c81] mb-2" />
            <span className="text-sm font-semibold text-slate-800">
              Choose Excel (.xlsx, .xls) or CSV file
            </span>
            <span className="text-xs text-slate-500 mt-1">
              Aadhaar &amp; sensitive ID columns are automatically blocked
            </span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0] || null)}
            />
          </label>

          {sensitiveHeaders.length > 0 && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Sensitive ID Columns Blocked:</strong>{' '}
                {sensitiveHeaders.join(', ')} will NOT be imported or stored.
              </span>
            </div>
          )}

          {headers.length > 0 && (
            <>
              <div>
                <h3 className="text-sm font-semibold text-slate-800 mb-2">Column Mapping</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {headers.map((h) => {
                    const blocked = isSensitiveColumnName(h);
                    return (
                      <div
                        key={h}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                      >
                        <span className="text-xs font-medium text-slate-700 truncate">{h}</span>
                        <select
                          disabled={blocked}
                          value={blocked ? 'ignore' : mapping[h] || 'ignore'}
                          onChange={(e) =>
                            setMapping((prev) => ({
                              ...prev,
                              [h]: e.target.value as TargetField,
                            }))
                          }
                          className="text-xs px-2 py-1.5 rounded-lg border border-slate-300 bg-white"
                        >
                          {FIELD_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-700 space-y-0.5">
                  <p>
                    Total rows: <strong>{rows.length}</strong> | Ready to import:{' '}
                    <strong>{readyToImport.length}</strong>
                  </p>
                  {duplicateCount > 0 && (
                    <p className="text-amber-700 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {duplicateCount} potential duplicate(s) detected (same Work Order + Beneficiary)
                    </p>
                  )}
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skipDuplicates}
                    onChange={(e) => setSkipDuplicates(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Skip duplicates
                </label>
              </div>
            </>
          )}

          {importedCount !== null && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Successfully imported {importedCount} entries into the MB Register!</span>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Close
          </button>
          {rows.length > 0 && importedCount === null && (
            <button
              type="button"
              disabled={readyToImport.length === 0}
              onClick={handleImport}
              className="px-5 py-2 rounded-xl bg-[#0f4c81] hover:bg-[#0c3d68] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              Import {readyToImport.length} Rows
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
