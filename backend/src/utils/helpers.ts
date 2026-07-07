import { Response } from 'express';
import { config } from '../config';

// ─── API Response Helpers ─────────────────────────────────
export function success(res: Response, data: any, message = 'Success', statusCode = 200) {
  return res.status(statusCode).json({ success: true, message, data });
}

export function created(res: Response, data: any, message = 'Created successfully') {
  return success(res, data, message, 201);
}

export function error(res: Response, message: string, statusCode = 400, errors?: any) {
  return res.status(statusCode).json({ success: false, message, errors });
}

// ─── Pagination ───────────────────────────────────────────
export interface PaginationResult<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export function paginate(page: number, limit: number) {
  const skip = (page - 1) * limit;
  return { skip, take: limit };
}

export function paginationResult<T>(
  data: T[],
  total: number,
  page: number,
  limit: number
): PaginationResult<T> {
  const totalPages = Math.ceil(total / limit);
  return {
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };
}

export function parsePagination(query: any) {
  const page = Math.max(1, parseInt(query.page || '1', 10));
  const limit = Math.min(
    config.pagination.maxLimit,
    Math.max(1, parseInt(query.limit || String(config.pagination.defaultLimit), 10))
  );
  return { page, limit };
}

// ─── Code Generators ──────────────────────────────────────
export function generateCode(prefix: string, number: number, padLength = 5): string {
  return `${prefix}${String(number).padStart(padLength, '0')}`;
}

export async function getNextCode(
  model: any,
  field: string,
  prefix: string,
  padLength = 5
): Promise<string> {
  const last = await model.findFirst({
    where: { [field]: { startsWith: prefix } },
    orderBy: { [field]: 'desc' },
    select: { [field]: true },
  });

  if (!last) return generateCode(prefix, 1, padLength);

  const lastNum = parseInt(last[field].replace(prefix, ''), 10);
  return generateCode(prefix, lastNum + 1, padLength);
}

// ─── Number to Words (for invoices) ───────────────────────
export function numberToWords(num: number): string {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  if (num === 0) return 'Zero';

  function convert(n: number): string {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + convert(n % 100) : '');
    if (n < 100000) return convert(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + convert(n % 1000) : '');
    if (n < 10000000) return convert(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + convert(n % 100000) : '');
    return convert(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + convert(n % 10000000) : '');
  }

  const intPart = Math.floor(Math.abs(num));
  const decPart = Math.round((Math.abs(num) - intPart) * 100);
  let result = convert(intPart) + ' Rupees';
  if (decPart > 0) result += ' and ' + convert(decPart) + ' Paise';
  return result + ' Only';
}

// ─── Date Helpers ─────────────────────────────────────────
export function getDateRange(period: string): { start: Date; end: Date } {
  const now = new Date();
  const start = new Date();
  const end = new Date();

  switch (period) {
    case 'today':
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case 'week':
      start.setDate(now.getDate() - 7);
      start.setHours(0, 0, 0, 0);
      break;
    case 'month':
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      break;
    case 'quarter':
      const quarter = Math.floor(now.getMonth() / 3);
      start.setMonth(quarter * 3, 1);
      start.setHours(0, 0, 0, 0);
      break;
    case 'year':
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
      break;
    case 'financial_year':
      const fyStart = now.getMonth() < 3 ? now.getFullYear() - 1 : now.getFullYear();
      start.setFullYear(fyStart, 3, 1);
      start.setHours(0, 0, 0, 0);
      end.setFullYear(fyStart + 1, 2, 31);
      end.setHours(23, 59, 59, 999);
      return { start, end };
    default:
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
  }

  return { start, end };
}
