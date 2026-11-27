import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Plus, Save, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AttachmentItem, BillStatus, BillType, MBEntry } from '../types';
import { formatPageRange, suggestNextPage, validatePageRange } from '../utils/mbLogic';
import { AttachmentUploader } from './AttachmentUploader';

interface MBEntryModalProps {
  initialEntry?: MBEntry | null;
  defaultBillType?: BillType;
  onClose: () => void;
}

export const MBEntryModal: React.FC<MBEntryModalProps> = ({
  initialEntry,
  defaultBillType = 'field_measurement',
  onClose,
}) => {
  const { mbBooks, mbEntries, savedLists, isAdmin, saveMBEntry, addSavedListItem } = useApp();

  const activeOrFirstBook = useMemo(
    () => mbBooks.find((b) => b.status === 'active') || mbBooks[0],
    [mbBooks]
  );

  const [mbBookId, setMbBookId] = useState(initialEntry?.mbBookId || activeOrFirstBook?.id || '');
  const selectedBook = mbBooks.find((b) => b.id === mbBookId) || activeOrFirstBook;

  const suggested = useMemo(
    () => (selectedBook ? suggestNextPage(selectedBook, mbEntries) : 1),
    [selectedBook, mbEntries]
  );

  const [billType, setBillType] = useState<BillType>(initialEntry?.billType || defaultBillType);
  const [startPage, setStartPage] = useState<number>(initialEntry?.startPage || suggested);
  const [endPage, setEndPage] = useState<number>(initialEntry?.endPage || suggested);
  const [entryDate, setEntryDate] = useState(
    initialEntry?.entryDate || new Date().toISOString().slice(0, 10)
  );
  const [workOrderNo, setWorkOrderNo] = useState(initialEntry?.workOrderNo || '');
  const [workOrderDate, setWorkOrderDate] = useState(initialEntry?.workOrderDate || '');
  const [workDetails, setWorkDetails] = useState(initialEntry?.workDetails || '');

  const [block, setBlock] = useState(initialEntry?.block || savedLists.blocks[0] || '');
  const [village, setVillage] = useState(initialEntry?.village || '');
  const [scheme, setScheme] = useState(initialEntry?.scheme || savedLists.schemes[0] || '');
  const [beneficiaryName, setBeneficiaryName] = useState(initialEntry?.beneficiaryName || '');
  const [visitDate, setVisitDate] = useState(
    initialEntry?.visitDate || new Date().toISOString().slice(0, 10)
  );
  const [measurements, setMeasurements] = useState(initialEntry?.measurements || '');
  const [monitoringPeriod, setMonitoringPeriod] = useState(initialEntry?.monitoringPeriod || '');
  const [eventType, setEventType] = useState(initialEntry?.eventType || 'Street Play & Workshop');
  const [eventDate, setEventDate] = useState(initialEntry?.eventDate || '');

  const [amount, setAmount] = useState<string>(
    initialEntry?.amount !== undefined ? String(initialEntry.amount) : ''
  );
  const [billStatus, setBillStatus] = useState<BillStatus>(
    initialEntry?.billStatus || 'Not started'
  );
  const [paymentDate, setPaymentDate] = useState(initialEntry?.paymentDate || '');

  const [letterNo, setLetterNo] = useState(initialEntry?.letterNo || '');
  const [letterDate, setLetterDate] = useState(initialEntry?.letterDate || '');
  const [letterBrief, setLetterBrief] = useState(initialEntry?.letterBrief || '');
  const [attachments, setAttachments] = useState<AttachmentItem[]>(initialEntry?.attachments || []);

  const [newVillage, setNewVillage] = useState('');
  const [showAddVillage, setShowAddVillage] = useState(false);

  // Update suggested page when switching books for a new entry
  useEffect(() => {
    if (!initialEntry && selectedBook) {
      const next = suggestNextPage(selectedBook, mbEntries);
      setStartPage(next);
      setEndPage(next);
    }
  }, [mbBookId, initialEntry, selectedBook, mbEntries]);

  const validation = useMemo(() => {
    if (!selectedBook) return { valid: false, error: 'No MB Book selected' };
    return validatePageRange(selectedBook, mbEntries, startPage, endPage, {
      excludeEntryId: initialEntry?.id,
    });
  }, [selectedBook, mbEntries, startPage, endPage, initialEntry?.id]);

  const villagesForBlock = savedLists.villages[block] || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !validation.valid) return;

    saveMBEntry({
      id: initialEntry?.id,
      mbBookId,
      startPage,
      endPage,
      entryDate,
      billType,
      workOrderNo: workOrderNo.trim(),
      workOrderDate: workOrderDate || undefined,
      workDetails: workDetails.trim(),
      block: block || undefined,
      village: billType === 'field_measurement' ? village || undefined : undefined,
      scheme: scheme || undefined,
      beneficiaryName: billType === 'field_measurement' ? beneficiaryName.trim() : undefined,
      visitDate: billType === 'field_measurement' ? visitDate || undefined : undefined,
      measurements: billType === 'field_measurement' ? measurements.trim() : undefined,
      monitoringPeriod: billType === 'monitoring' ? monitoringPeriod.trim() : undefined,
      eventType: billType === 'street_play_workshop' ? eventType.trim() : undefined,
      eventDate: billType === 'street_play_workshop' ? eventDate || undefined : undefined,
      amount: amount ? Number(amount) : undefined,
      billStatus,
      paymentDate: paymentDate || undefined,
      letterNo: letterNo.trim() || undefined,
      letterDate: letterDate || undefined,
      letterBrief: letterBrief.trim() || undefined,
      attachments,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-white w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-bold text-slate-900 text-base">
              {initialEntry ? 'Edit Bill / MB Entry' : 'New Kendrapara Bill & MB Entry'}
            </h2>
            <p className="text-xs text-slate-500">
              Sequential MB page tracking across all three bill types
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-5">
          {/* Bill Type Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Bill Type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  { id: 'field_measurement', label: 'Field Measurement' },
                  { id: 'monitoring', label: 'Monitoring Bill' },
                  { id: 'street_play_workshop', label: 'Street Play / Workshop' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => setBillType(t.id)}
                  className={`py-2.5 px-3 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                    billType === t.id
                      ? 'bg-[#0f4c81] text-white border-[#0f4c81]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* MB Book & Page Numbers */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">MB Book</label>
                <select
                  value={mbBookId}
                  disabled={!isAdmin || Boolean(initialEntry)}
                  onChange={(e) => setMbBookId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium"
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
                  Start Page
                </label>
                <input
                  type="number"
                  min={1}
                  max={selectedBook?.totalPages || 200}
                  required
                  disabled={!isAdmin || Boolean(initialEntry)}
                  value={startPage}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setStartPage(v);
                    if (endPage < v) setEndPage(v);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">End Page</label>
                <input
                  type="number"
                  min={startPage}
                  max={selectedBook?.totalPages || 200}
                  required
                  disabled={!isAdmin || Boolean(initialEntry)}
                  value={endPage}
                  onChange={(e) => setEndPage(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600">
                Suggested next free page: <strong>{suggested}</strong> | Selected:{' '}
                <strong>Page {formatPageRange(startPage, endPage)}</strong>
              </span>
              {initialEntry && (
                <span className="text-slate-500">
                  Use &quot;Edit Page&quot; in the Register to change pages with audit log.
                </span>
              )}
            </div>

            {!validation.valid && validation.error && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {validation.error}
              </div>
            )}
            {validation.valid && validation.warning && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{validation.warning}</span>
              </div>
            )}
          </div>

          {/* Core Work Order Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Work Order No. *
              </label>
              <input
                type="text"
                required
                disabled={!isAdmin}
                value={workOrderNo}
                onChange={(e) => setWorkOrderNo(e.target.value)}
                placeholder="WO/KDP/2026/..."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Work Order Date
              </label>
              <input
                type="date"
                disabled={!isAdmin}
                value={workOrderDate}
                onChange={(e) => setWorkOrderDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Entry Date *</label>
              <input
                type="date"
                required
                disabled={!isAdmin}
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          {/* Location & Scheme */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Block</label>
              <select
                disabled={!isAdmin}
                value={block}
                onChange={(e) => {
                  setBlock(e.target.value);
                  setVillage('');
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                <option value="">Select Block</option>
                {savedLists.blocks.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            {billType === 'field_measurement' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-700">Village</label>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setShowAddVillage(!showAddVillage)}
                      className="text-[11px] text-[#0f4c81] font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add
                    </button>
                  )}
                </div>
                {showAddVillage ? (
                  <div className="flex gap-1">
                    <input
                      type="text"
                      value={newVillage}
                      onChange={(e) => setNewVillage(e.target.value)}
                      placeholder="New village"
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newVillage.trim()) {
                          addSavedListItem('village', newVillage, block);
                          setVillage(newVillage.trim());
                          setNewVillage('');
                          setShowAddVillage(false);
                        }
                      }}
                      className="px-2.5 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <select
                    disabled={!isAdmin}
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                  >
                    <option value="">Select Village</option>
                    {villagesForBlock.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className={billType === 'field_measurement' ? '' : 'sm:col-span-2'}>
              <label className="block text-xs font-medium text-slate-700 mb-1">Scheme</label>
              <select
                disabled={!isAdmin}
                value={scheme}
                onChange={(e) => setScheme(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                <option value="">Select Scheme</option>
                {savedLists.schemes.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Bill-type Specific Fields */}
          {billType === 'field_measurement' && (
            <div className="space-y-3 p-3.5 rounded-xl bg-blue-50/40 border border-blue-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Beneficiary Name (No Aadhaar/ID) *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!isAdmin}
                    value={beneficiaryName}
                    onChange={(e) => setBeneficiaryName(e.target.value)}
                    placeholder="Full name of beneficiary"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Date of Visit / Measurement
                  </label>
                  <input
                    type="date"
                    disabled={!isAdmin}
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Measurements (Depth, Casing, Water Level, Yield, etc.)
                </label>
                <textarea
                  rows={2}
                  disabled={!isAdmin}
                  value={measurements}
                  onChange={(e) => setMeasurements(e.target.value)}
                  placeholder="e.g. Drilling depth: 90m, Casing: 35m, SWL: 6.2m, Yield: 3.0 lps"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                />
              </div>
            </div>
          )}

          {billType === 'monitoring' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-indigo-50/40 border border-indigo-100">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Monitoring Period *
                </label>
                <input
                  type="text"
                  required
                  disabled={!isAdmin}
                  value={monitoringPeriod}
                  onChange={(e) => setMonitoringPeriod(e.target.value)}
                  placeholder="e.g. Oct 2026 - Nov 2026"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Bill Amount (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!isAdmin}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 42000"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                />
              </div>
            </div>
          )}

          {billType === 'street_play_workshop' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-emerald-50/40 border border-emerald-100">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Event Type *
                </label>
                <select
                  disabled={!isAdmin}
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                >
                  <option value="Street Play">Street Play (Pala / Nukkad)</option>
                  <option value="Community Workshop">Community Workshop</option>
                  <option value="Street Play & GP Workshop">Street Play &amp; GP Workshop</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Event Date</label>
                <input
                  type="date"
                  disabled={!isAdmin}
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Bill Amount (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!isAdmin}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 18500"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                />
              </div>
            </div>
          )}

          {/* Work Details */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Work Details *
            </label>
            <textarea
              rows={2}
              required
              disabled={!isAdmin}
              value={workDetails}
              onChange={(e) => setWorkDetails(e.target.value)}
              placeholder="Concise description of work executed..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          {/* Bill Status & Payment */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {billType === 'field_measurement' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Bill Amount (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!isAdmin}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Bill Status</label>
              <select
                disabled={!isAdmin}
                value={billStatus}
                onChange={(e) => setBillStatus(e.target.value as BillStatus)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium"
              >
                <option value="Not started">Not started</option>
                <option value="Entered on WAMIS">Entered on WAMIS</option>
                <option value="Submitted">Submitted</option>
                <option value="Approved">Approved</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Date of Payment
              </label>
              <input
                type="date"
                disabled={!isAdmin}
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          {/* Work Order / Letter Record */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <p className="text-xs font-semibold text-slate-700">
              Work Order / Letter Reference (Optional)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                disabled={!isAdmin}
                value={letterNo}
                onChange={(e) => setLetterNo(e.target.value)}
                placeholder="Letter No."
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
              <input
                type="date"
                disabled={!isAdmin}
                value={letterDate}
                onChange={(e) => setLetterDate(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
              <input
                type="text"
                disabled={!isAdmin}
                value={letterBrief}
                onChange={(e) => setLetterBrief(e.target.value)}
                placeholder="Short brief"
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
          </div>

          {/* Attachments */}
          <AttachmentUploader
            attachments={attachments}
            onChange={setAttachments}
            readOnly={!isAdmin}
            label="Site Photos, Work Order & Letter Scans"
          />

          <div className="pt-2 flex justify-end gap-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            {isAdmin && (
              <button
                type="submit"
                disabled={!validation.valid}
                className="px-5 py-2.5 rounded-xl bg-[#0f4c81] hover:bg-[#0c3d68] text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Save MB Entry
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
