export function formatCurrency(amount) {
  if (amount == null || Number.isNaN(Number(amount))) return 'Estimate on visit';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

export function formatDate(dateStr, opts = {}) {
  if (!dateStr) return '—';
  const d = typeof dateStr === 'string' && dateStr.length === 10
    ? new Date(`${dateStr}T00:00:00`)
    : new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    weekday: opts.weekday,
    day: 'numeric',
    month: opts.month || 'short',
    year: opts.year !== false ? 'numeric' : undefined,
  }).format(d);
}

export function formatDateTime(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function formatTimeAgo(isoStr) {
  if (!isoStr) return '';
  const diffMs = Date.now() - new Date(isoStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateTicketNumber(existingBookings = []) {
  const year = new Date().getFullYear().toString().slice(-2);
  let maxNum = 1040;
  existingBookings.forEach((b) => {
    const match = String(b.ticketNumber || '').match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  });
  return `TKM-${year}-${maxNum + 1}`;
}

export function generateOtp() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function formatDayHeading(dateStr) {
  if (!dateStr) return 'Earlier';
  const dayIso = String(dateStr).slice(0, 10);
  const today = new Date();
  const todayIso = getTodayISO();
  const yest = new Date(today);
  yest.setDate(today.getDate() - 1);
  const yestIso = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`;
  const formatted = formatDate(dayIso, { weekday: 'long', month: 'short', year: true });
  if (dayIso === todayIso) return `Today · ${formatDate(dayIso, { month: 'short', year: true })}`;
  if (dayIso === yestIso) return `Yesterday · ${formatDate(dayIso, { month: 'short', year: true })}`;
  return formatted;
}

export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

export const BOOKING_STAGES = [
  'REQUESTED',
  'ACCEPTED',
  'ON THE WAY',
  'ARRIVED',
  'IN PROGRESS',
  'COMPLETED',
];

export const ACTIVE_BOOKING_STATUSES = [
  'REQUESTED',
  'ACCEPTED',
  'ON THE WAY',
  'ARRIVED',
  'IN PROGRESS',
];

export const NEXT_WORKER_STAGE = {
  ACCEPTED: { next: 'ON THE WAY', label: 'Start heading there', helper: 'Let the customer know you are on the way.' },
  'ON THE WAY': { next: 'ARRIVED', label: 'Mark as arrived', helper: 'Confirm once you reach the address.' },
  ARRIVED: { next: 'IN PROGRESS', label: 'Start work', helper: 'Begin the repair after inspecting with the customer.' },
  'IN PROGRESS': { next: 'COMPLETED', label: 'Mark as done', helper: 'Complete the job once the customer checks the work.' },
};

export const TIME_SLOTS = [
  '08:00 AM – 10:00 AM',
  '10:00 AM – 12:00 PM',
  '12:00 PM – 02:00 PM',
  '02:00 PM – 04:00 PM',
  '04:00 PM – 06:00 PM',
  '06:00 PM – 08:00 PM',
];
