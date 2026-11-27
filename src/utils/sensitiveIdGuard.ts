// Guard against storing Aadhaar or other sensitive government ID numbers.

const SENSITIVE_COLUMN_KEYWORDS = [
  'aadhaar',
  'aadhar',
  'uidai',
  'uid_no',
  'uid no',
  'pan_no',
  'pan card',
  'passport',
  'voter id',
  'epic',
  'driving licen',
  'ration card',
];

const AADHAAR_REGEX = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;

export function isSensitiveColumnName(columnName: string): boolean {
  const normalized = columnName.trim().toLowerCase();
  return SENSITIVE_COLUMN_KEYWORDS.some((kw) => normalized.includes(kw));
}

export function containsAadhaarPattern(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  const str = String(value).trim();
  return AADHAAR_REGEX.test(str);
}

export function sanitizeImportedText(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value).trim();
  if (AADHAAR_REGEX.test(str)) {
    return str.replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED-ID]');
  }
  return str;
}
