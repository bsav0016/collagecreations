import { expect, test, type Page } from '@playwright/test';
import { createHeartCollagePreview } from '../helpers/wizard';
import { tileFiles } from '../helpers/images';
import { CARD_DECLINED, CARD_OK, customer, enterCard, fillDownloadFormAndGoToBilling, explainingPayments, watchPayments } from '../helpers/checkout';

// Paying, with Stripe's TEST cards against a Stripe test account (see README.md). Skipped without test keys. The
// download is the cheapest order: no address, no shipping quote.
test.describe('checkout', () => {
  test.skip(!process.env.E2E_STRIPE, 'needs E2E_STRIPE_SECRET_KEY and E2E_STRIPE_PUBLISHABLE_KEY (Stripe test keys)');

  test('a customer pays for a download and gets a confirmation and their file', async ({ page }) => {
    const payments = watchPayments(page);
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await createHeartCollagePreview(page, tileFiles(5));
    await page.getByRole('button', { name: /^Download/ }).click();
    await expect(page).toHaveURL(/\/download\//);

    await fillDownloadFormAndGoToBilling(page);
    await enterCard(page, CARD_OK);
    await page.getByRole('button', { name: 'Complete Order' }).click();

    // The server authorizes the card, saves the order, then captures the payment.
    await explainingPayments(payments, () => expect(page).toHaveURL(/\/confirmation\//, { timeout: 90_000 }));
    await expect(page.getByText('Your order has been placed!')).toBeVisible();
    await expect(page.getByText(/Your order number is: \d+/)).toBeVisible();
    await expect(page.getByText(`A confirmation email has been sent to ${customer.email}.`)).toBeVisible();

    // A paid download comes with an access link to the full-size file.
    await page.getByRole('button', { name: 'Download Your Image' }).click();
    await expect(page).toHaveURL(/\/download-access\//);

    expect(pageErrors).toEqual([]);
  });

  test('a declined card shows the reason and no order is placed', async ({ page }) => {
    const payments = watchPayments(page);
    await createHeartCollagePreview(page, tileFiles(5));
    await page.getByRole('button', { name: /^Download/ }).click();
    await fillDownloadFormAndGoToBilling(page);
    await enterCard(page, CARD_DECLINED);
    await page.getByRole('button', { name: 'Complete Order' }).click();

    await explainingPayments(payments, () => expect(page.getByText(/declined/i)).toBeVisible({ timeout: 30_000 }));
    await expect(page).not.toHaveURL(/\/confirmation\//);
    // Still on the billing form, ready to try another card.
    await expect(page.getByRole('button', { name: 'Complete Order' })).toBeVisible();
  });

  // The backend seeds a half-price code, E2E50 (`seed_e2e_data`).
  const money = async (page: Page, label: string) => {
    const text = await page.getByText(new RegExp(`^${label}:`)).locator('xpath=following-sibling::div//strong').innerText();
    return Math.round(Number(text.replace(/[^0-9.]/g, '')) * 100);
  };

  test('a discount code halves the total, a wrong code is refused, and the discounted order goes through', async ({ page }) => {
    const payments = watchPayments(page);
    await createHeartCollagePreview(page, tileFiles(5));
    await page.getByRole('button', { name: /^Download/ }).click();
    await fillDownloadFormAndGoToBilling(page);
    const fullTotal = await money(page, 'Total Cost');
    expect(fullTotal).toBeGreaterThan(0);

    // A code the shop does not have: the page says so and the total stays as it was.
    const dialogs: string[] = [];
    page.on('dialog', (dialog) => { dialogs.push(dialog.message()); void dialog.accept(); });
    await page.getByPlaceholder('Discount Code').fill('NOT-A-CODE');
    await page.getByRole('button', { name: 'Apply Discount' }).click();
    await expect.poll(() => dialogs).toEqual(['Could not apply discount']);
    expect(await money(page, 'Total Cost')).toBe(fullTotal);
    await expect(page.getByText(/Discount \(/)).toHaveCount(0);

    // The real code: half comes off the download and the tax, and the discount line shows.
    await page.getByPlaceholder('Discount Code').fill('E2E50');
    await page.getByRole('button', { name: 'Apply Discount' }).click();
    await expect(page.getByText(/Discount \(50%\)/)).toBeVisible();
    const halfTotal = await money(page, 'Total Cost');
    expect(Math.abs(halfTotal - fullTotal / 2)).toBeLessThanOrEqual(1); // a cent of rounding at most
    expect(dialogs).toHaveLength(1);

    // And the discounted order is accepted by the server and by Stripe.
    await enterCard(page, CARD_OK);
    await page.getByRole('button', { name: 'Complete Order' }).click();
    await explainingPayments(payments, () => expect(page).toHaveURL(/\/confirmation\//, { timeout: 90_000 }));
    await expect(page.getByText('Your order has been placed!')).toBeVisible();
  });
});
