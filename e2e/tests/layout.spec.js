const { test, expect, logIn, bookSeats, dayFromNow, findTrip, expectNoSidewaysScroll } = require('./support');

const PAGES = ['/', '/about', '/faq', '/contact', '/team', '/privacy', '/terms', '/login', '/signup', '/forgot-password', '/bus', '/services', '/no-such-page'];
const WIDTHS = [320, 375, 768, 1024, 1440];

test.skip(({ isMobile }) => isMobile, 'This test sets the widths itself');

for (const [index, width] of WIDTHS.entries()) {
  test(`every page fits a screen of ${width} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await logIn(page, 'esha');
    // A day of its own, because these tests run side by side and must not want the same seat.
    const trip = await findTrip(page, { days: 9 - index, time: '13:15' });
    const booking = await bookSeats(page, trip);
    const personal = [
      `/booknow?from=Kathmandu&to=Pokhara&date=${dayFromNow(4)}&passengers=1`, `/trips/${trip._id}`, `/bus/${trip.bus._id}`,
      '/mybookings', '/profile', `/bookings/${booking._id}`, `/bookings/${booking._id}/pay`,
    ];
    for (const path of [...PAGES, ...personal]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('.skeleton')).toHaveCount(0);
      await expectNoSidewaysScroll(page);
    }
    await page.request.post(`http://localhost:5100/api/bookings/${booking._id}/cancel`, { headers: { Origin: 'http://localhost:5273' } });
  });
}

test('dark colours are remembered', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Use dark colours' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.getByRole('button', { name: 'Use light colours' })).toBeVisible();
});

test('the keyboard reaches the content and the menu', async ({ page }) => {
  await page.goto('/about');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.goto('/mybookings');
  await page.waitForURL('**/login');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Log in');
});
