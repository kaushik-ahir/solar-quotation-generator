import fs from 'fs';
import puppeteer from 'puppeteer';
import { buildQuotationPdfHtml } from '../templates/quotationPdf.js';

function findFallbackExecutable() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH && fs.existsSync(process.env.PUPPETEER_EXECUTABLE_PATH)) {
    return process.env.PUPPETEER_EXECUTABLE_PATH;
  }
  const candidates = [
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  return candidates.find((p) => fs.existsSync(p)) || undefined;
}

/**
 * Render an A4 PDF Buffer for a quotation document using Puppeteer.
 */
export async function generateQuotationPdfBuffer(quotation) {
  const html = buildQuotationPdfHtml(quotation);
  const launchOptions = {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  };

  let browser;
  try {
    try {
      browser = await puppeteer.launch(launchOptions);
    } catch (primaryErr) {
      const fallbackPath = findFallbackExecutable();
      if (!fallbackPath) throw primaryErr;
      browser = await puppeteer.launch({ ...launchOptions, executablePath: fallbackPath });
    }

    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    const pdfUint8 = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '0mm',
        right: '0mm',
        bottom: '0mm',
        left: '0mm',
      },
    });
    return Buffer.from(pdfUint8);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}
