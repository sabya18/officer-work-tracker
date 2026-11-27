import { describe, expect, it } from 'vitest';
import { getBookUsage, suggestNextPage, validatePageRange } from '../mbLogic';
import { containsAadhaarPattern, isSensitiveColumnName, sanitizeImportedText } from '../sensitiveIdGuard';
import type { MBBook, MBEntry } from '../../types';

const activeBook: MBBook = {
  id: 'mb-09',
  bookNumber: '09/26-27',
  totalPages: 200,
  status: 'active',
  createdAt: '2026-04-01T00:00:00.000Z',
};

const archivedBook: MBBook = {
  id: 'mb-24',
  bookNumber: '24/24-25',
  totalPages: 200,
  status: 'archived',
  createdAt: '2024-04-01T00:00:00.000Z',
};

const sampleEntries: MBEntry[] = [
  {
    id: 'e1',
    mbBookId: 'mb-09',
    startPage: 1,
    endPage: 3,
    entryDate: '2026-10-01',
    billType: 'field_measurement',
    workOrderNo: 'WO/1',
    workDetails: 'Borewell',
    billStatus: 'Approved',
    attachments: [],
    createdAt: '2026-10-01T00:00:00Z',
    updatedAt: '2026-10-01T00:00:00Z',
  },
  {
    id: 'e2',
    mbBookId: 'mb-09',
    startPage: 4,
    endPage: 5,
    entryDate: '2026-10-05',
    billType: 'monitoring',
    workOrderNo: 'WO/2',
    workDetails: 'Piezometer monitoring',
    billStatus: 'Submitted',
    attachments: [],
    createdAt: '2026-10-05T00:00:00Z',
    updatedAt: '2026-10-05T00:00:00Z',
  },
];

describe('MB Register Logic', () => {
  it('suggests the next sequential free page across bill types', () => {
    expect(suggestNextPage(activeBook, sampleEntries)).toBe(6);
    expect(suggestNextPage(activeBook, [])).toBe(1);
  });

  it('blocks overlapping or duplicate pages', () => {
    const res = validatePageRange(activeBook, sampleEntries, 3, 6);
    expect(res.valid).toBe(false);
    expect(res.error).toContain('overlap');
  });

  it('warns on skipped pages while allowing valid entry', () => {
    const res = validatePageRange(activeBook, sampleEntries, 8, 9);
    expect(res.valid).toBe(true);
    expect(res.warning).toContain('Skipped page(s) 6-7');
  });

  it('blocks normal entries into archived MB books unless import is allowed', () => {
    const blocked = validatePageRange(archivedBook, [], 1, 1);
    expect(blocked.valid).toBe(false);

    const allowed = validatePageRange(archivedBook, [], 1, 2, { allowArchivedImport: true });
    expect(allowed.valid).toBe(true);
  });

  it('flags nearly full MB books when remaining pages <= threshold', () => {
    const nearFullEntries: MBEntry[] = [
      { ...sampleEntries[0], startPage: 1, endPage: 185 },
    ];
    const usage = getBookUsage(activeBook, nearFullEntries, 20);
    expect(usage.remainingPages).toBe(15);
    expect(usage.isNearlyFull).toBe(true);
  });
});

describe('Sensitive ID / Aadhaar Guard', () => {
  it('detects sensitive column names', () => {
    expect(isSensitiveColumnName('Beneficiary Aadhaar No')).toBe(true);
    expect(isSensitiveColumnName('PAN Card')).toBe(true);
    expect(isSensitiveColumnName('Beneficiary Name')).toBe(false);
  });

  it('detects and redacts 12-digit Aadhaar patterns', () => {
    expect(containsAadhaarPattern('1234 5678 9012')).toBe(true);
    expect(sanitizeImportedText('Name: Ramesh, UID: 1234-5678-9012')).toBe(
      'Name: Ramesh, UID: [REDACTED-ID]'
    );
  });
});
