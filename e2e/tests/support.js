const base = require('@playwright/test');

const API_URL = 'http://localhost:5100';
const SITE_URL = 'http://localhost:5273';
const ADMIN_URL = 'http://localhost:5274';
const PASSWORD = 'correct-horse';

// A test also fails when the page logs an error, even if everything looks right.
// `allowedErrors` is for answers a test causes on purpose, such as a wrong password.
const test = base.test.extend({
  allowedErrors: [[], { option: true }],
  page: async ({ page, allowedErrors }, use) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => message.type() === 'error' && errors.push(`${message.text()} ${message.location().url}`));
    await use(page);
    base.expect(errors.filter((text) => !allowedErrors.some((pattern) => pattern.test(text))), 'errors in the browser console').toEqual([]);
  },
});
const { expect } = base;

// Logs in without the login page. The cookie is shared with the page.
const logIn = async (page, name, origin = SITE_URL) => {
  const answer = await page.request.post(`${API_URL}/api/auth/login`, { headers: { Origin: origin }, data: { email: `${name}@example.com`, password: PASSWORD } });
  expect(answer.ok()).toBe(true);
};

const call = async (page, method, path, data, origin = ADMIN_URL) => {
  const answer = await page.request.fetch(`${API_URL}${path}`, { method, headers: { Origin: origin }, data });
  expect(answer.ok(), `${method} ${path}: ${await answer.text()}`).toBe(true);
  return answer.json();
};

// The sample trips run from 2 to 9 days from now.
const dayFromNow = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

const findTrip = async (page, { days, time = '07:00', from = 'Kathmandu', to = 'Pokhara' }) => {
  const trips = await call(page, 'GET', `/api/trips?${new URLSearchParams({ from, to, date: dayFromNow(days) })}`);
  return trips.find((trip) => trip.time === time);
};

// Books free seats through the API, for tests that are about what comes after.
const bookSeats = async (page, trip, count = 1, fields = {}) => {
  const { takenSeats, disabledSeats, seats } = await call(page, 'GET', `/api/trips/${trip._id}`);
  const free = Array.from({ length: seats }, (_, index) => index + 1).filter((seat) => !takenSeats.includes(seat) && !disabledSeats.includes(seat));
  return call(page, 'POST', '/api/bookings', { tripId: trip._id, seats: free.slice(-count), passengerName: 'Sample Passenger', phone: '9811111111', ...fields }, SITE_URL);
};

const expectNoSidewaysScroll = async (page) => {
  const wide = await page.evaluate(() => {
    const limit = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth <= limit) return [];
    return [...document.querySelectorAll('body *')].filter((element) => element.getBoundingClientRect().right > limit + 1).slice(0, 5).map((element) => `${element.tagName} ${element.className}`);
  });
  expect(wide, `wider than the screen on ${page.url()}`).toEqual([]);
};

module.exports = { test, expect, logIn, call, dayFromNow, findTrip, bookSeats, expectNoSidewaysScroll, API_URL, SITE_URL, ADMIN_URL, PASSWORD };
