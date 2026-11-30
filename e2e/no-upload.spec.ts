import { expect, test, type Page } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';

async function makePdfFile(name: string, pages: number) {
  const pdf = await PDFDocument.create();
  for (let i = 0; i < pages; i++) pdf.addPage();
  const bytes = await pdf.save();
  return { name, mimeType: 'application/pdf', buffer: Buffer.from(bytes) };
}

function trackUploads(page: Page) {
  const requestsWithBody: string[] = [];
  const writeRequests: string[] = [];

  page.on('request', (request) => {
    const body = request.postData();
    if (body && body.length > 0) {
      requestsWithBody.push(`${request.method()} ${request.url()}`);
    }
    if (['POST', 'PUT', 'PATCH'].includes(request.method())) {
      writeRequests.push(`${request.method()} ${request.url()}`);
    }
  });

  return { requestsWithBody, writeRequests };
}

function expectNoUploads(tracker: ReturnType<typeof trackUploads>) {
  expect(tracker.requestsWithBody).toEqual([]);
  expect(tracker.writeRequests).toEqual([]);
}

test('merge runs entirely in the browser with zero uploaded bytes', async ({ page }) => {
  const uploads = trackUploads(page);

  await page.goto('/merge-pdf');
  await page.locator('input[type=file]').setInputFiles(await makePdfFile('merge-a.pdf', 2));
  await expect(page.getByText('merge-a.pdf')).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Merge 1 PDF/ }).click(),
  ]);

  expect(download.suggestedFilename()).toBe('pdfjoinly-merged.pdf');
  expectNoUploads(uploads);
});

test('split burst runs entirely in the browser with zero uploaded bytes', async ({ page }) => {
  const uploads = trackUploads(page);

  await page.goto('/split-pdf');
  await page.locator('input[type=file]').setInputFiles(await makePdfFile('split-me.pdf', 3));
  await expect(page.getByText('split-me.pdf')).toBeVisible();

  await page.getByRole('button', { name: 'Burst All Pages' }).click();

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Split & Download' }).click(),
  ]);

  expect(download.suggestedFilename()).toBe('pdfjoinly-split-pages.zip');
  expectNoUploads(uploads);
});
