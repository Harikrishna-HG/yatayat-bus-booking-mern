const fs = require('node:fs/promises');
const { test, expect, logIn, call, dayFromNow, findTrip, bookSeats, PASSWORD } = require('./support');

// Desktop and phone run at the same time, so each works on its own days.
const daysFor = (testInfo, desktop) => desktop + (testInfo.project.name === 'phone' ? 1 : 0);
const freeSeat = (page) => page.getByRole('button', { name: /^Seat \d+, available$/ });

const openMenu = async (page) => {
  const menu = page.getByRole('button', { name: 'Menu' });
  if (await menu.isVisible()) await menu.click();
};

test('a new customer registers, finds a bus, pays, gets the ticket and cancels', async ({ page }, testInfo) => {
  const email = `new-${testInfo.project.name}-${Date.now()}@example.com`;
  const day = dayFromNow(daysFor(testInfo, 3));

  await page.goto('/');
  await page.getByLabel('From', { exact: true }).fill('kathmandu');
  await page.getByLabel('To', { exact: true }).fill('Pokhara');
  await page.getByLabel('Day of travel').fill(day);
  await page.getByLabel('Passengers').selectOption('2');
  await page.getByRole('button', { name: 'Search buses' }).click();

  await page.getByRole('link', { name: /Choose seats, Test Himal Deluxe/ }).click();
  await freeSeat(page).first().click();
  await freeSeat(page).first().click();
  await expect(page.getByText('Rs. 2,400')).toBeVisible();
  await page.getByLabel('Full name').fill('Asha Rai');
  await page.getByLabel('Mobile number').fill('9800000099');
  await page.getByLabel('Where will you get on?').selectOption('Kalanki');
  await page.getByRole('button', { name: 'Log in and continue' }).click();

  await page.getByRole('link', { name: 'Create an account' }).click();
  await page.getByLabel('Full name').fill('Asha Rai');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mobile number').fill('9800000099');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL('**/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();

  // Back at the seats, with the choice still there.
  await page.waitForURL('**/trips/**');
  await page.getByLabel('Where will you get on?').selectOption('Kalanki');
  await page.getByRole('button', { name: 'Continue to payment' }).click();
  await expect(page.getByText(/Seats reserved for/)).toBeVisible();
  await page.getByRole('radio', { name: 'eSewa' }).check();
  await page.getByRole('button', { name: 'Pay Rs. 2,400' }).click();
  await page.getByRole('link', { name: 'Pay now' }).click(); // the stand-in gateway
  await page.getByRole('link', { name: 'Show my ticket' }).click();

  await expect(page.getByRole('img', { name: /^Code of ticket TK-/ })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download PDF' }).click();
  const pdf = await fs.readFile(await (await download).path());
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');

  await page.getByRole('link', { name: 'All bookings' }).click();
  await page.getByRole('link', { name: /^Show ticket/ }).click();
  await page.getByRole('button', { name: 'Cancel booking' }).click();
  await expect(page.getByText('You get back Rs. 2,400 of Rs. 2,400.')).toBeVisible();
  await page.getByRole('button', { name: 'Yes, cancel' }).click();
  await expect(page.getByText('Refund on its way')).toBeVisible();

  await page.getByRole('link', { name: 'All bookings' }).click();
  await expect(page.getByText('You have no trips coming up.')).toBeVisible();
  await page.getByRole('tab', { name: 'Cancelled' }).click();
  await expect(page.getByText(/2 seats/)).toBeVisible();

  await openMenu(page);
  await page.getByRole('link', { name: 'Log out' }).filter({ visible: true }).click();
  await openMenu(page);
  await expect(page.getByRole('link', { name: 'Log in' }).filter({ visible: true })).toBeVisible();
  await page.goto('/mybookings');
  await page.waitForURL('**/login');
});

test('a payment cancelled at Khalti keeps the seats, and can be tried again', async ({ page }, testInfo) => {
  await logIn(page, 'bibek');
  const booking = await bookSeats(page, await findTrip(page, { days: daysFor(testInfo, 5) }));
  await page.goto(`/bookings/${booking._id}/pay`);
  await page.getByRole('radio', { name: 'Khalti' }).check();
  await page.getByRole('button', { name: /^Pay Rs/ }).click();
  await page.getByRole('link', { name: 'Cancel payment' }).click();
  await expect(page.getByRole('heading', { name: 'You cancelled the payment' })).toBeVisible();
  await page.getByRole('link', { name: 'Try again' }).click();
  await page.getByRole('radio', { name: 'Khalti' }).check();
  await page.getByRole('button', { name: /^Pay Rs/ }).click();
  await page.getByRole('link', { name: 'Pay now' }).click();
  await expect(page.getByRole('heading', { name: 'Your ticket is ready' })).toBeVisible();
});

test.describe('when two people want the same seat', () => {
  test.use({ allowedErrors: [/409/] });
  test('only the first gets it, and the second sees why', async ({ page, browser }, testInfo) => {
    await logIn(page, 'chandra');
    const trip = await findTrip(page, { days: daysFor(testInfo, 7) });
    await page.goto(`/trips/${trip._id}`);
    const seat = freeSeat(page).first();
    const name = await seat.getAttribute('aria-label');
    await seat.click();
    await page.getByLabel('Where will you get on?').selectOption('Kalanki');

    const other = await browser.newContext();
    const otherPage = await other.newPage();
    await logIn(otherPage, 'dipa');
    await call(otherPage, 'POST', '/api/bookings', { tripId: trip._id, seats: [Number(name.match(/\d+/)[0])], passengerName: 'Dipa', phone: '9811111112' });

    await page.getByRole('button', { name: 'Continue to payment' }).click();
    await expect(page.getByText(/taken|no longer/i).first()).toBeVisible();
    await expect(page.getByRole('button', { name: name.replace('available', 'held by someone else') })).toBeDisabled();
    await other.close();
  });
});

test('results can be filtered and sorted, and the search can be changed', async ({ page }) => {
  await page.goto(`/booknow?from=Kathmandu&to=Pokhara&date=${dayFromNow(4)}&passengers=1`);
  const buses = page.getByRole('article').getByRole('heading');
  await expect(buses).toHaveText(['Test Himal Deluxe', 'Test VIP Sofa', 'Test Night Sleeper']);
  await page.getByLabel('Sort by').selectOption({ label: 'Lowest price' });
  await expect(buses.first()).toHaveText('Test Himal Deluxe');

  const filters = page.getByRole('button', { name: /^Filters/ });
  if (await filters.isVisible()) await filters.click();
  await page.getByLabel('Bus company').selectOption('Test Blue Yatayat');
  await expect(buses).toHaveText(['Test Night Sleeper']);

  await page.getByRole('button', { name: /^Kathmandu to Pokhara,/ }).click();
  await page.getByLabel('From', { exact: true }).fill('Pokhara');
  await page.getByLabel('To', { exact: true }).fill('Kathmandu');
  await page.getByRole('button', { name: 'Search buses' }).click();
  await expect(page.getByRole('heading', { name: 'Pokhara to Kathmandu' })).toBeVisible();
});

test.describe('with a wrong password', () => {
  test.use({ allowedErrors: [/401/] });
  test('the login page says so and keeps the email', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('esha@example.com');
    await page.getByLabel('Password').fill('not-the-password');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page.getByRole('alert')).toHaveText('Invalid email or password');
    await expect(page.getByLabel('Email')).toHaveValue('esha@example.com');
  });
});
