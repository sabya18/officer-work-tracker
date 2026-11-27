import type { MBBook, MBEntry } from '../types';

export interface BookUsageStats {
  usedPagesCount: number;
  remainingPages: number;
  highestPage: number;
  nextFreePage: number;
  percentUsed: number;
  isNearlyFull: boolean;
  isFull: boolean;
}

export interface PageValidationResult {
  valid: boolean;
  error?: string;
  warning?: string;
  conflictingEntry?: MBEntry;
}

export function formatPageRange(startPage: number, endPage: number): string {
  return startPage === endPage ? `${startPage}` : `${startPage}-${endPage}`;
}

export function getBookEntries(bookId: string, entries: MBEntry[]): MBEntry[] {
  return entries
    .filter((e) => e.mbBookId === bookId)
    .sort((a, b) => a.startPage - b.startPage || a.endPage - b.endPage);
}

export function getBookUsage(
  book: MBBook,
  entries: MBEntry[],
  lowPagesThreshold = 20
): BookUsageStats {
  const bookEntries = getBookEntries(book.id, entries);

  if (book.status === 'archived' && bookEntries.length === 0) {
    // Archived pre-loaded book (e.g., 24/24-25) is treated as fully used unless past entries are imported
    return {
      usedPagesCount: book.totalPages,
      remainingPages: 0,
      highestPage: book.totalPages,
      nextFreePage: book.totalPages + 1,
      percentUsed: 100,
      isNearlyFull: true,
      isFull: true,
    };
  }

  let highestPage = 0;
  const usedSet = new Set<number>();

  for (const entry of bookEntries) {
    if (entry.endPage > highestPage) highestPage = entry.endPage;
    for (let p = entry.startPage; p <= entry.endPage; p++) {
      usedSet.add(p);
    }
  }

  const usedPagesCount = usedSet.size;
  const remainingPages = Math.max(0, book.totalPages - highestPage);
  const nextFreePage = highestPage + 1;
  const percentUsed = Math.min(100, Math.round((highestPage / book.totalPages) * 100));

  return {
    usedPagesCount,
    remainingPages,
    highestPage,
    nextFreePage,
    percentUsed,
    isNearlyFull: remainingPages <= lowPagesThreshold && remainingPages > 0,
    isFull: highestPage >= book.totalPages,
  };
}

export function suggestNextPage(book: MBBook, entries: MBEntry[]): number {
  const usage = getBookUsage(book, entries);
  return Math.min(book.totalPages, Math.max(1, usage.nextFreePage));
}

export function validatePageRange(
  book: MBBook,
  entries: MBEntry[],
  startPage: number,
  endPage: number,
  options?: {
    excludeEntryId?: string;
    allowArchivedImport?: boolean;
  }
): PageValidationResult {
  if (book.status === 'archived' && !options?.allowArchivedImport) {
    return {
      valid: false,
      error: `MB Book ${book.bookNumber} is archived (read-only). Only past-entry imports are permitted.`,
    };
  }

  if (!Number.isInteger(startPage) || !Number.isInteger(endPage)) {
    return { valid: false, error: 'Page numbers must be whole numbers.' };
  }

  if (startPage < 1) {
    return { valid: false, error: 'Start page must be at least 1.' };
  }

  if (endPage < startPage) {
    return { valid: false, error: 'End page cannot be less than start page.' };
  }

  if (endPage > book.totalPages) {
    return {
      valid: false,
      error: `Page ${endPage} exceeds MB Book ${book.bookNumber} limit (${book.totalPages} pages).`,
    };
  }

  const bookEntries = getBookEntries(book.id, entries).filter(
    (e) => e.id !== options?.excludeEntryId
  );

  // Check overlapping or duplicate pages
  for (const existing of bookEntries) {
    const overlaps = startPage <= existing.endPage && endPage >= existing.startPage;
    if (overlaps) {
      return {
        valid: false,
        error: `Page(s) ${formatPageRange(startPage, endPage)} overlap with existing entry on page(s) ${formatPageRange(existing.startPage, existing.endPage)} (WO: ${existing.workOrderNo}).`,
        conflictingEntry: existing,
      };
    }
  }

  // Warn about skipped pages
  let highestBefore = 0;
  for (const existing of bookEntries) {
    if (existing.endPage < startPage && existing.endPage > highestBefore) {
      highestBefore = existing.endPage;
    }
  }

  if (startPage > highestBefore + 1) {
    const skippedStart = highestBefore + 1;
    const skippedEnd = startPage - 1;
    return {
      valid: true,
      warning: `Skipped page(s) ${formatPageRange(skippedStart, skippedEnd)} in MB ${book.bookNumber}. Verify if intentional.`,
    };
  }

  return { valid: true };
}
