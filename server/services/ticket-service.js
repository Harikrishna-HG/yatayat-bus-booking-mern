const path = require('path');
const mongoose = require('mongoose');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const Booking = require('../models/booking-model');
const HttpError = require('../utils/http-error');

const NEPALI_FONT = path.join(__dirname, '..', 'assets', 'NotoSansDevanagari-Regular.ttf');
const BLUE = '#1e3a8a';
const GREY = '#475569';
const HOUR = 60 * 60 * 1000;
// Passengers board shortly before the bus leaves, and a late bus still boards.
const CHECK_IN_BEFORE = 12 * HOUR;
const CHECK_IN_AFTER = 12 * HOUR;

// The ticket of a booking the user owns. Everything else looks like it does not exist.
const findOwnTicket = async (id, user) => {
  const booking = await Booking.findOne({ _id: id, user: user._id }).select('+ticketCode');
  if (!booking) throw new HttpError(404, 'Booking not found');
  if (booking.status !== 'confirmed') throw new HttpError(409, 'There is no valid ticket for this booking');
  return booking;
};

// The QR code holds only a random code. It means nothing without staff access to this API.
const qrImage = (booking, options) =>
  QRCode.toDataURL(booking.ticketCode, { errorCorrectionLevel: 'M', margin: 1, width: 320, ...options });

// The built-in PDF font has no Nepali letters and the Nepali font has no Latin ones,
// so each part of the text gets the font that can draw it.
const writeText = (doc, text, x, y, { size = 11, color = '#0f172a', bold = false } = {}) => {
  doc.fontSize(size).fillColor(color);
  const parts = String(text).match(/[\u0900-\u097F\u200C\u200D]+|[^\u0900-\u097F\u200C\u200D]+/g) ?? [''];
  let left = x;
  for (const part of parts) {
    const isNepali = /[\u0900-\u097F]/.test(part);
    doc.font(isNepali ? 'nepali' : bold ? 'Helvetica-Bold' : 'Helvetica');
    doc.text(part, left, y, { lineBreak: false });
    left += doc.widthOfString(part);
  }
};

const ticketPdf = async (booking) => {
  const doc = new PDFDocument({
    size: 'A5',
    margin: 36,
    info: { Title: `Ticket ${booking.ticketNumber}`, Author: 'Yatayat' },
  });
  doc.registerFont('nepali', NEPALI_FONT);

  doc.rect(0, 0, doc.page.width, 64).fill(BLUE);
  writeText(doc, 'Yatayat', 36, 20, { size: 22, color: '#ffffff', bold: true });
  writeText(doc, 'Bus ticket', doc.page.width - 110, 27, { size: 12, color: '#ffffff' });

  const from = booking.from.length + booking.to.length > 34 ? 13 : 17;
  writeText(doc, `${booking.from} to ${booking.to}`, 36, 84, { size: from, bold: true });

  const rows = [
    ['Passenger', booking.passengerName],
    ['Date', booking.date],
    ['Departure', `${booking.time} (Nepal time)`],
    ['Boarding point', booking.boardingPoint || booking.from],
    ['Bus', [booking.busName, booking.busnumber].filter(Boolean).join(', ')],
    ['Seats', booking.seats.join(', ')],
    ['Fare paid', `Rs. ${booking.totalPrice.toLocaleString('en-IN')}`],
    ['Ticket number', booking.ticketNumber],
    ['Booking reference', booking.reference],
  ];
  rows.forEach(([label, value], index) => {
    const y = 122 + index * 23;
    writeText(doc, label, 36, y, { size: 10, color: GREY });
    writeText(doc, String(value).slice(0, 48), 150, y, { size: 11, bold: true });
  });

  doc.image(Buffer.from((await qrImage(booking)).split(',')[1], 'base64'), 36, 340, { width: 130 });
  writeText(doc, 'Show this code to the bus staff when boarding.', 180, 360, { size: 10, color: GREY });
  writeText(doc, 'Please arrive 30 minutes before departure.', 180, 378, { size: 10, color: GREY });
  doc.end();
  return doc;
};

// Staff scan the QR code or type the ticket number. Only tickets of their own company are found.
const verifyTicket = async ({ code, checkIn }, scope) => {
  const filter = { $or: [{ ticketCode: code }, { ticketNumber: code.toUpperCase() }], ...scope };
  const booking = await Booking.findOne(filter);
  if (!booking) throw new HttpError(404, 'No ticket matches this code');

  const answer = (valid, reason, current = booking) => ({
    valid,
    reason,
    ticket: {
      _id: current._id, ticketNumber: current.ticketNumber, passengerName: current.passengerName,
      seats: current.seats, from: current.from, to: current.to, date: current.date, time: current.time,
      busnumber: current.busnumber, boardingPoint: current.boardingPoint, checkedInAt: current.checkedInAt,
    },
  });
  if (booking.status !== 'confirmed') return answer(false, 'This booking was cancelled');
  if (booking.checkedInAt) return answer(false, 'This ticket has already been used');
  const untilDeparture = booking.departureAt - Date.now();
  if (untilDeparture < -CHECK_IN_AFTER) return answer(false, 'This trip has already left');
  if (!checkIn) return answer(true, 'Valid ticket');
  if (untilDeparture > CHECK_IN_BEFORE) return answer(false, 'It is too early to board this trip');

  // Two scans at the same moment: only one of them boards.
  const boarded = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'confirmed', checkedInAt: mongoose.trusted({ $exists: false }) },
    { checkedInAt: new Date() },
    { returnDocument: 'after' },
  );
  return boarded ? answer(true, 'Boarded', boarded) : answer(false, 'This ticket has already been used');
};

module.exports = { findOwnTicket, qrImage, ticketPdf, verifyTicket };
