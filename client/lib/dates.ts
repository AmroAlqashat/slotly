const APP_TIMEZONE = 'Asia/Amman';
const BOOKING_MAX_DAYS_AHEAD = 60;

const dateFormat = new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIMEZONE });
const longDateFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: APP_TIMEZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: APP_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
});

export function todayDate() {
  return dateFormat.format(new Date());
}

export function lastBookingDate() {
  return dateFormat.format(
    Date.now() + BOOKING_MAX_DAYS_AHEAD * 24 * 60 * 60 * 1000,
  );
}

export function formatTime(iso: string) {
  return timeFormat.format(new Date(iso));
}

export function formatDate(iso: string) {
  return longDateFormat.format(new Date(iso));
}
