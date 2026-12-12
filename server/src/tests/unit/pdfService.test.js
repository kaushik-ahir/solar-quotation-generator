import { beforeEach, describe, expect, it, vi } from 'vitest';

const { launch } = vi.hoisted(() => ({ launch: vi.fn() }));

vi.mock('puppeteer', () => ({
  default: { launch },
}));

import { generateQuotationPdfBuffer } from '../../services/pdfService.js';

describe('Quotation PDF generation', () => {
  beforeEach(() => {
    const page = {
      setContent: vi.fn().mockResolvedValue(undefined),
      pdf: vi.fn().mockResolvedValue(Buffer.from('%PDF-test')),
    };
    const browser = {
      newPage: vi.fn().mockResolvedValue(page),
      close: vi.fn().mockResolvedValue(undefined),
    };
    launch.mockResolvedValue(browser);
  });

  it('renders without waiting for network-idle and returns a PDF buffer', async () => {
    const pdf = await generateQuotationPdfBuffer({});
    const browser = await launch.mock.results[0].value;
    const page = await browser.newPage.mock.results[0].value;

    expect(page.setContent).toHaveBeenCalledWith(expect.any(String), {
      waitUntil: 'domcontentloaded',
    });
    expect(pdf).toEqual(Buffer.from('%PDF-test'));
    expect(browser.close).toHaveBeenCalledOnce();
  });
});
