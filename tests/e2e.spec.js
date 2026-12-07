// @ts-check
const { test, expect } = require('@playwright/test');

/** Mocked GPS: the walk-back flow without leaving the runner. */
test.use({
  // magnetometer → Chromium's "sensors" group: without it the explicit
  // permission list makes DeviceOrientationEvent.requestPermission() deny
  permissions: ['geolocation', 'magnetometer'],
  geolocation: { latitude: 8.5244, longitude: 76.9366, accuracy: 10 },
});

test('slide parks instantly → ticket opens', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#gpsChip')).toBeVisible();
  await page.locator('#slideKnob').focus();
  await page.locator('#slideKnob').press('Enter');
  await expect(page.locator('#sheet')).toBeVisible();
  await expect(page.locator('#sheetTitle')).toHaveText('Parking ticket');
});

test('save → find screen shows the guidance HUD', async ({ page }) => {
  await page.goto('/');
  await page.locator('#slideKnob').focus();
  await page.locator('#slideKnob').press('Enter');
  await expect(page.locator('#sheet')).toBeVisible();
  await page.locator('#btnSave').click();
  await expect(page.locator('#findHud')).toBeVisible();
  await expect(page.locator('#findHud canvas#radar')).toBeVisible();
  await expect(page.locator('#distVal')).not.toHaveText('–', { timeout: 8000 });
  await expect(page.locator('#dirText')).not.toBeEmpty();
});

test('settings: arrival removed, notify/compass toggles present', async ({ page }) => {
  await page.goto('/');
  await page.locator('#btnSettings').click();
  await expect(page.locator('#settings')).toBeVisible();
  await expect(page.locator('#setArrival')).toHaveCount(0);
  await expect(page.locator('#setNotify')).toBeChecked();
  // switch checkboxes are visually hidden by design — assert their labels
  await expect(page.locator('label.switch:has(#setCompass)')).toBeVisible();
  await expect(page.locator('label.switch:has(#setVoice)')).toBeVisible();
  await expect(page.locator('#setCompass')).toBeAttached();
});

test('calibration: figure-8 flow marks calibrated and persists', async ({ page }) => {
  await page.goto('/');
  await page.locator('#btnSettings').click();
  await expect(page.locator('#calibState')).toHaveText('not calibrated yet');
  await page.locator('#btnCalibStart').click();
  await expect(page.locator('#calibLive')).toBeVisible();
  await expect(page.locator('#calibState')).toHaveText('calibrating…');
  // spin the heading 540°+ in real time (15° per 150ms tick)
  for (let i = 0; i < 44; i++) {
    await page.evaluate((a) => {
      window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', {
        absolute: true, alpha: (360 - (a % 360) + 360) % 360, beta: 0, gamma: 0,
      }));
    }, (i * 15) % 360);
    await page.waitForTimeout(150);
  }
  await expect(page.locator('#calibState')).toHaveText('calibrated ✓', { timeout: 5000 });
  await expect(page.locator('#btnCalibReset')).toBeVisible();
  await page.reload();
  await page.locator('#btnSettings').click();
  await expect(page.locator('#calibState')).toHaveText('calibrated ✓');
});

test('photo card copy + no accuracy badges anywhere', async ({ page }) => {
  await page.goto('/');
  await page.locator('#slideKnob').focus();
  await page.locator('#slideKnob').press('Enter');
  await expect(page.locator('#sheet')).toBeVisible();
  await expect(page.locator('#btnPhoto')).toContainText('Take a photo of your parking');
  await expect(page.locator('#btnPhotoSub')).toContainText('so you recognise it when you walk back');
  // accuracy badges removed everywhere (ticket, history, HUD, settings)
  await page.locator('button[data-close="sheet"]').click();
  await page.locator('#btnSettings').click();
  for (const scope of ['#settings', 'body']) {
    const text = await page.locator(scope).innerText();
    expect(text.includes('±')).toBe(false);
  }
});

test('ticket sheet fits the viewport without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('#slideKnob').focus();
  await page.locator('#slideKnob').press('Enter');
  await expect(page.locator('#sheet')).toBeVisible();
  // wait out the 0.42s sheet-up animation: a mid-flight translateY(80px)
  // inflates scrollable overflow and would false-positive the fit check
  await page.waitForTimeout(600);
  const m = await page.locator('#sheet').evaluate((el) => ({
    scrollH: el.scrollHeight,
    clientH: el.clientHeight,
    innerH: Math.round((el.querySelector('.sheet.ticket') || el).getBoundingClientRect().height),
    viewport: window.innerHeight,
  }));
  console.log('sheet metrics:', JSON.stringify(m));
  expect(m.scrollH <= m.clientH + 8).toBe(true);
});
