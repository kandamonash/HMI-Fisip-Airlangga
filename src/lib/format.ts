const MONTHS_FULL_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTHS_SHORT_ID = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MEI',
  'JUN',
  'JUL',
  'AGU',
  'SEP',
  'OKT',
  'NOV',
  'DES',
];

function parseDateSafe(input: string | null | undefined): Date | null {
  if (!input) return null;
  // Handle YYYY-MM-DD cleanly without timezone shift
  if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [y, m, d] = input.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const date = new Date(input);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateId(input: string | null | undefined): string {
  const date = parseDateSafe(input);
  if (!date) return 'Tanggal tidak tersedia';
  const day = date.getDate();
  const month = MONTHS_FULL_ID[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

export function formatDateRangeId(start: string, end: string | null): string {
  if (!end || end === start) return formatDateId(start);
  const startDate = parseDateSafe(start);
  const endDate = parseDateSafe(end);
  if (!startDate || !endDate) return formatDateId(start);

  if (
    startDate.getFullYear() === endDate.getFullYear() &&
    startDate.getMonth() === endDate.getMonth()
  ) {
    return `${startDate.getDate()} - ${endDate.getDate()} ${MONTHS_FULL_ID[startDate.getMonth()]} ${startDate.getFullYear()}`;
  }
  return `${formatDateId(start)} - ${formatDateId(end)}`;
}

export function formatDateTimeId(input: string | null | undefined): string {
  const date = parseDateSafe(input);
  if (!date) return '-';
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS_FULL_ID[date.getMonth()].slice(0, 3);
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hours}.${mins} WIB`;
}

export function getDateBadgeParts(input: string): {
  day: string;
  month: string;
  year: string;
} {
  const date = parseDateSafe(input);
  if (!date) return { day: '--', month: '---', year: '----' };
  return {
    day: String(date.getDate()).padStart(2, '0'),
    month: MONTHS_SHORT_ID[date.getMonth()],
    year: String(date.getFullYear()),
  };
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
