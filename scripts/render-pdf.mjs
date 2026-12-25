import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

export async function renderCoverPdf(htmlContent, outputPath) {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const htmlTemplate = fs.readFileSync(path.resolve('templates/cover.html'), 'utf-8');
  const fullHtml = htmlTemplate.replace('{{{content}}}', htmlContent);
  await page.setContent(fullHtml);
  await page.pdf({ path: outputPath, format: 'A4', margin: { top: '2cm', bottom: '2cm', left: '2cm', right: '2cm' } });
  await browser.close();
}
