const { codeAt, currentStep } = require('../../server/utils/totp');
const { test, expect, logIn, call, bookSeats, findTrip, expectNoSidewaysScroll, ADMIN_URL, SITE_URL, PASSWORD } = require('./support');

const admin = (path = '') => `${ADMIN_URL}/#/${path}`;
const menu = (page) => page.getByRole('navigation', { name: 'Main' });

test('an administrator adds a route, a bus and a daily trip, then cancels one day', async ({ page }) => {
  const town = `Town ${Date.now()}`;
  const plate = `BA 9 ${Date.now() % 100000}`;
  await page.goto(ADMIN_URL);
  await page.getByLabel('Email').fill('admin@example.com');
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();

  await menu(page).getByRole('link', { name: 'Routes' }).click();
  await page.getByRole('button', { name: 'Add route' }).click();
  await page.getByLabel('From').fill('Dharan');
  await page.getByLabel('To', { exact: true }).fill(town);
  await page.getByLabel('Hours').fill('3');
  await page.getByLabel('Where people can get on').fill('Bus park\nClock tower');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('row', { name: new RegExp(`Dharan to ${town}`) })).toContainText('3h');

  await menu(page).getByRole('link', { name: 'Buses', exact: true }).click();
  await page.getByRole('button', { name: 'Add bus' }).click();
  await page.getByLabel('Number plate').fill(plate);
  await page.getByLabel('Category').selectOption('Deluxe');
  await page.getByLabel(/Usual price/).fill('900');
  await page.getByLabel('Contact number').fill('9800000000');
  await page.getByLabel('Number of seats').fill('12');
  await page.getByLabel('Seat arrangement').selectOption('2+1');
  await page.getByRole('button', { name: 'Seat 12, for sale' }).click();
  await page.getByRole('button', { name: 'WiFi' }).click();
  await page.getByRole('button', { name: 'Save bus' }).click();
  await expect(page.getByRole('row', { name: new RegExp(plate) })).toContainText('Rs. 900');

  await menu(page).getByRole('link', { name: 'Trips' }).click();
  await page.getByRole('button', { name: 'Add trip' }).click();
  await page.getByLabel('Route').selectOption({ label: `Dharan to ${town}` });
  await page.getByLabel('Bus', { exact: true }).selectOption({ label: `${plate} (12 seats)` });
  await expect(page.getByLabel(/Price per seat/)).toHaveValue('900');
  const day = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
  await page.getByLabel('Day', { exact: true }).fill(day(5));
  await page.getByLabel(/Leaves at/).fill('06:30');
  await page.getByLabel('Repeat this trip').check();
  await page.getByLabel('Last day').fill(day(7));
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('3 trips added.')).toBeVisible();

  await page.getByRole('button', { name: 'Find a place' }).click();
  await page.getByRole('searchbox', { name: 'Find a place' }).fill(town);
  await expect(page.getByText('3 found')).toBeVisible();
  await page.getByRole('link', { name: `Dharan to ${town}` }).first().click();
  await expect(page.getByText('11 of 12')).toBeVisible(); // seat 12 is not for sale
  await page.getByRole('button', { name: 'Cancel trip' }).click();
  await page.getByRole('button', { name: 'Yes, cancel it' }).click();
  await expect(page.getByText('Trip cancelled')).toBeVisible();

  await menu(page).getByRole('link', { name: 'Activity log' }).click();
  await expect(page.getByText('cancel trip').first()).toBeVisible();
});

test('company staff take cash, check the ticket, and an administrator closes the refund', async ({ page, browser }) => {
  const passenger = `Cash ${Date.now()}`;
  const customer = await browser.newContext();
  const customerPage = await customer.newPage();
  await logIn(customerPage, 'dipa');
  const booking = await bookSeats(customerPage, await findTrip(customerPage, { days: 6 }), 2, { passengerName: passenger });

  await logIn(page, 'red', ADMIN_URL);
  await page.goto(admin('bookings'));
  await expect(menu(page).getByRole('link', { name: 'Users' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Name, phone or reference' }).click();
  await page.getByRole('searchbox').fill(passenger);
  await page.getByRole('link', { name: booking.reference }).click();
  await page.getByRole('button', { name: 'Record cash' }).click();
  await page.getByRole('button', { name: 'Yes, I have the money' }).click();
  await expect(page.getByText('Confirmed', { exact: true })).toBeVisible();
  const number = await page.getByText(/^TK-/).textContent();

  await menu(page).getByRole('link', { name: 'Check tickets' }).click();
  await page.getByLabel('Ticket number').fill(number.toLowerCase());
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(page.getByText('Valid ticket')).toBeVisible();
  await page.getByRole('button', { name: 'Let them board' }).click();
  await expect(page.getByText('It is too early to board this trip')).toBeVisible();

  await call(customerPage, 'POST', `/api/bookings/${booking._id}/cancel`, undefined, SITE_URL);
  await customer.close();
  await page.goto(admin('refunds'));
  await expect(page.getByRole('row', { name: new RegExp(booking.reference) })).toContainText('To pay back');

  await logIn(page, 'admin', ADMIN_URL);
  await page.reload();
  await page.getByRole('button', { name: `Close it, refund of ${booking.reference}` }).click();
  await page.getByLabel('Refund id or receipt number').fill('R-1001');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('tab', { name: 'Paid back' }).click();
  await expect(page.getByRole('row', { name: new RegExp(booking.reference) })).toContainText('R-1001');
});

test.describe('company staff', () => {
  test.use({ allowedErrors: [/404/] });
  test('do not see what belongs to another company', async ({ page }) => {
    await logIn(page, 'blue', ADMIN_URL);
    const trip = await findTrip(page, { days: 4 }); // a bus of Red Travels
    await page.goto(admin('buses'));
    await expect(page.getByText('Test Night Sleeper')).toBeVisible();
    await expect(page.getByText('Test Himal Deluxe')).toHaveCount(0);
    await page.goto(admin(`trips/${trip._id}`));
    await expect(page.getByRole('alert')).toContainText('Trip not found');
    await page.goto(admin('settings'));
    await expect(page.getByText('There is no such page.')).toBeVisible();
  });
});

test.describe('two-step login', () => {
  test.use({ allowedErrors: [/401/] });
  test('asks for the code once it is on', async ({ page }) => {
    test.setTimeout(100_000); // waits for a fresh code, because each works only once
    await logIn(page, 'second-admin', ADMIN_URL);
    await page.goto(admin('account'));
    await page.getByLabel('Your password').fill(PASSWORD);
    await page.getByRole('button', { name: 'Set it up' }).click();
    const secret = await page.getByText(/^Type|Cannot scan it/).locator('strong').textContent();
    let used = currentStep();
    await page.getByLabel('6-digit code').fill(codeAt(secret, used));
    await page.getByRole('button', { name: 'Turn on' }).click();
    await expect(page.getByText('It is on.')).toBeVisible();
    const nextCode = async () => {
      await expect.poll(currentStep, { timeout: 40_000 }).toBeGreaterThan(used);
      used = currentStep();
      return codeAt(secret, used);
    };

    await page.getByRole('button', { name: 'Log out', exact: true }).click();
    await page.getByLabel('Email').fill('second-admin@example.com');
    await page.getByLabel('Password').fill(PASSWORD);
    await page.getByRole('button', { name: 'Log in' }).click();
    await page.getByLabel(/Code from your authenticator/).fill(await nextCode());
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page.getByRole('heading', { name: 'Your account' })).toBeVisible();

    await page.getByLabel('6-digit code').fill(await nextCode());
    await page.getByRole('button', { name: 'Turn off' }).click();
    await expect(page.getByRole('button', { name: 'Set it up' })).toBeVisible();
  });
});

for (const width of [320, 768, 1024, 1440]) {
  test(`every admin page fits a screen of ${width} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await logIn(page, 'admin', ADMIN_URL);
    const [trip] = await call(page, 'GET', '/api/admin/trips?view=upcoming');
    const [booking] = await call(page, 'GET', '/api/admin/bookings');
    const paths = [
      'overview', 'bookings', 'trips', 'tickets', 'buses', 'routes', 'reviews', 'payments', 'refunds', 'users', 'companies', 'messages', 'settings', 'activity', 'account',
      `trips/${trip._id}`, ...(booking ? [`bookings/${booking._id}`] : []),
    ];
    await page.goto(ADMIN_URL);
    for (const path of paths) {
      await page.evaluate((hash) => { window.location.hash = hash; }, `#/${path}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('main .skeleton')).toHaveCount(0);
      await expectNoSidewaysScroll(page);
    }
  });
}
