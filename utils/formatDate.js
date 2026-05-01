import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import calendar from 'dayjs/plugin/calendar';
import isToday from 'dayjs/plugin/isToday';
import isYesterday from 'dayjs/plugin/isYesterday';

dayjs.extend(relativeTime);
dayjs.extend(calendar);
dayjs.extend(isToday);
dayjs.extend(isYesterday);

/**
 * Returns relative time string: "2 hours ago", "5 minutes ago", etc.
 * @param {string|Date} date
 */
export function formatRelative(date) {
  return dayjs(date).fromNow();
}

/**
 * Returns absolute formatted date: "Apr 16, 2026"
 * @param {string|Date} date
 */
export function formatAbsolute(date) {
  return dayjs(date).format('MMM D, YYYY');
}

/**
 * Returns date + time: "Apr 16, 2026 at 3:45 PM"
 * @param {string|Date} date
 */
export function formatDateTime(date) {
  return dayjs(date).format('MMM D, YYYY [at] h:mm A');
}

/**
 * Returns a group label for grouping notifications/messages:
 * "Today", "Yesterday", or the formatted date.
 * @param {string|Date} date
 */
export function getDateGroupLabel(date) {
  const d = dayjs(date);
  if (d.isToday()) return 'Today';
  if (d.isYesterday()) return 'Yesterday';
  return d.format('MMM D, YYYY');
}

/**
 * Returns time only: "3:45 PM"
 * @param {string|Date} date
 */
export function formatTime(date) {
  return dayjs(date).format('h:mm A');
}

/**
 * Returns countdown string from now to a future date: "3d 4h remaining" or "Ended"
 * @param {string|Date} endDate
 */
export function formatCountdown(endDate) {
  const end = dayjs(endDate);
  if (end.isBefore(dayjs())) return 'Ended';
  const days = end.diff(dayjs(), 'day');
  const hours = end.diff(dayjs(), 'hour') % 24;
  if (days > 0) return `${days}d ${hours}h remaining`;
  return `${hours}h remaining`;
}
