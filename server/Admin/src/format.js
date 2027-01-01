// All times are shown in Nepal time, wherever the visitor is.
const TIME_ZONE = 'Asia/Kathmandu';

const day = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TIME_ZONE });
const isoDay = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: TIME_ZONE });

export const rupees = (amount) => `Rs. ${Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

// "2027-03-10" to "Wed, 10 Mar 2027"
export const longDate = (date) => day.format(new Date(`${date}T00:00:00Z`));

export const nepalTime = (instant) => clock.format(new Date(instant));
export const nepalDate = (instant = new Date()) => isoDay.format(new Date(instant));

export const minutesBetween = (start, end) => Math.round((new Date(end) - new Date(start)) / 60_000);

export const duration = (minutes) => {
  const hours = Math.floor(minutes / 60);
  return [hours && `${hours}h`, minutes % 60 && `${minutes % 60}m`].filter(Boolean).join(' ') || '0m';
};

// "Arrives the next day" matters for night buses.
export const daysLater = (start, end) =>
  Math.round((Date.parse(nepalDate(end)) - Date.parse(nepalDate(start))) / 86_400_000);

export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

export const BOOKING_STATUS = {
  held: { label: 'Waiting for payment', tone: 'warn', icon: 'clock' },
  payment_pending: { label: 'Waiting for payment', tone: 'warn', icon: 'clock' },
  confirmed: { label: 'Confirmed', tone: 'good', icon: 'check' },
  cancelled: { label: 'Cancelled', tone: 'bad', icon: 'ban' },
  expired: { label: 'Time ran out', tone: 'plain', icon: 'hourglass' },
  failed: { label: 'Payment failed', tone: 'bad', icon: 'xmark' },
};

export const REFUND_STATUS = {
  requested: { label: 'To pay back', tone: 'warn', icon: 'clock' },
  completed: { label: 'Paid back', tone: 'good', icon: 'check' },
  rejected: { label: 'Rejected', tone: 'bad', icon: 'xmark' },
};

export const PAYMENT_STATUS = {
  pending: { label: 'Started', tone: 'plain', icon: 'clock' },
  initiated: { label: 'Waiting', tone: 'warn', icon: 'clock' },
  success: { label: 'Paid', tone: 'good', icon: 'check' },
  failed: { label: 'Failed', tone: 'bad', icon: 'xmark' },
  cancelled: { label: 'Cancelled', tone: 'bad', icon: 'ban' },
  refunded: { label: 'Refunded', tone: 'plain', icon: 'rotate-left' },
};

export const ROLE = { admin: 'Administrator', operator: 'Bus company staff', customer: 'Customer' };
export const PROVIDER = { esewa: 'eSewa', khalti: 'Khalti', cash: 'Cash' };

// "1 Jan 2027, 14:05" in Nepal time
const moment = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: TIME_ZONE });
export const dateTime = (instant) => moment.format(new Date(instant));

// Text fields that hold a list: one value per line.
export const toLines = (list) => (list ?? []).join('\n');
export const fromLines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);
