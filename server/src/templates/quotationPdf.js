import { escapeHtml } from '../utils/sanitize.js';
import { resolveUploadToDataUri } from '../utils/imageDataUri.js';

function formatINR(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(num) ? num : 0);
}

function formatDateDisplay(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function renderChargeCell(charge) {
  if (!charge) return null;
  if (charge.status === 'to_be_confirmed') {
    return 'To Be Confirmed';
  }
  return `₹ ${formatINR(charge.amount)}`;
}

/**
 * Build the 2-page A4 HTML template modeled after the reference quotation PDF.
 */
export function buildQuotationPdfHtml(quotation) {
  const company = quotation.companySnapshot || {};
  const customer = quotation.customer || {};
  const sys = quotation.systemConfig || {};
  const totals = quotation.totals || {};
  const charges = quotation.charges || {};
  const discount = quotation.discount || {};
  const tax = quotation.tax || {};
  const subsidy = quotation.subsidy || {};
  const payment = quotation.payment || {};
  const warranty = quotation.warranty || {};
  const items = [...(quotation.items || [])].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
  );

  const logoSrc = company.showLogo !== false ? resolveUploadToDataUri(company.companyLogoUrl) : '';
  const signatureSrc =
    company.showSignature !== false
      ? resolveUploadToDataUri(company.authorizedSignatureUrl)
      : '';

  const isCompactHeader = company.pdfHeaderAppearance === 'compact';
  const isPackageMode = quotation.pricingMethod === 'package';
  const showItemPrices = quotation.showItemWisePrices !== false;

  // Build Page 1 Line Rows
  const lineRows = [];
  let srNo = 1;

  if (isPackageMode) {
    const pkgTitle =
      quotation.packageSnapshot?.name ||
      `${sys.calculatedCapacityKwp || 0} kWp ${sys.systemType || 'On-Grid'} Solar Power Plant`;

    const includedBullets = [];
    if (sys.panelSnapshot?.name || sys.panelWattageWp) {
      const panelLabel = [
        'Solar Panel:',
        `${sys.panelWattageWp || ''} Wp`,
        sys.panelSnapshot?.brand || '',
        sys.panelSnapshot?.modelNumber || sys.panelSnapshot?.name || '',
        sys.panelQuantity ? `× ${sys.panelQuantity} Nos` : '',
        sys.panelSnapshot?.warrantyDuration ? `(${sys.panelSnapshot.warrantyDuration})` : '',
      ]
        .filter(Boolean)
        .join(' ');
      includedBullets.push(panelLabel);
    }

    if (sys.inverterSnapshot?.name || sys.inverterCapacityKw) {
      const invLabel = [
        'Solar Inverter:',
        sys.inverterSnapshot?.brand || '',
        sys.inverterCapacityKw ? `${sys.inverterCapacityKw} kW` : '',
        sys.inverterSnapshot?.modelNumber || '',
        sys.inverterSnapshot?.warrantyDuration ? `(${sys.inverterSnapshot.warrantyDuration})` : '',
      ]
        .filter(Boolean)
        .join(' ');
      includedBullets.push(invLabel);
    }

    items
      .filter((item) => item.packageClassification === 'included')
      .forEach((item) => {
        if (
          item.category === 'Solar Panel' ||
          item.category === 'Solar Inverter'
        ) {
          return;
        }
        const qtyTxt = item.quantityDisplayText
          ? item.quantityDisplayText
          : `${item.quantity} ${item.measurementUnit || ''}`.trim();
        const desc = [
          item.name,
          item.brand && item.brand.toUpperCase() !== 'STANDARD' ? `(${item.brand})` : '',
          item.specification ? `- ${item.specification}` : '',
          qtyTxt ? `— Qty: ${qtyTxt}` : '',
        ]
          .filter(Boolean)
          .join(' ');
        includedBullets.push(desc);
      });

    if (warranty.serviceWarranty) {
      includedBullets.push(`Service Warranty: ${warranty.serviceWarranty}`);
    }

    lineRows.push(`
      <tr>
        <td class="center top">${srNo++}</td>
        <td>
          <div class="pkg-title">${escapeHtml(pkgTitle)}</div>
          ${
            includedBullets.length
              ? `<ol class="pkg-list">${includedBullets
                  .map((b) => `<li>${escapeHtml(b)}</li>`)
                  .join('')}</ol>`
              : ''
          }
        </td>
        <td class="center top">${escapeHtml(String(sys.calculatedCapacityKwp ?? 0))} kWp</td>
        <td class="right top strong">₹ ${formatINR(totals.basePackageAmount)}</td>
      </tr>
    `);

    // Separately charged items in Package mode
    items
      .filter((item) => item.packageClassification === 'additional')
      .forEach((item) => {
        const qtyText = item.quantityDisplayText
          ? item.quantityDisplayText
          : `${item.quantity} ${item.measurementUnit || ''}`;
        lineRows.push(`
          <tr>
            <td class="center">${srNo++}</td>
            <td>
              <span class="strong">${escapeHtml(item.name)}</span>
              ${item.brand ? ` <span class="muted">(${escapeHtml(item.brand)})</span>` : ''}
              ${item.specification ? `<div class="sub-note">${escapeHtml(item.specification)}</div>` : ''}
            </td>
            <td class="center">${escapeHtml(qtyText)}</td>
            <td class="right strong">₹ ${formatINR(item.lineTotal)}</td>
          </tr>
        `);
      });
  } else {
    // Item-wise pricing mode
    const systemHeaderDesc = `${sys.calculatedCapacityKwp || 0} kWp ${sys.systemType || 'On-Grid'} Solar Power Plant (Item-wise Billing)`;
    lineRows.push(`
      <tr class="system-banner-row">
        <td class="center">${srNo++}</td>
        <td class="strong">${escapeHtml(systemHeaderDesc)}</td>
        <td class="center">${escapeHtml(String(sys.calculatedCapacityKwp ?? 0))} kWp</td>
        <td class="right strong">${showItemPrices ? 'Itemized Below' : `₹ ${formatINR(totals.packageOrItemsSubtotal)}`}</td>
      </tr>
    `);

    items.forEach((item) => {
      const qtyText = item.quantityDisplayText
        ? item.quantityDisplayText
        : `${item.quantity} ${item.measurementUnit || ''}`;
      lineRows.push(`
        <tr>
          <td class="center">${srNo++}</td>
          <td>
            <span class="strong">${escapeHtml(item.name)}</span>
            ${item.brand ? ` <span class="muted">(${escapeHtml(item.brand)})</span>` : ''}
            ${item.specification ? `<div class="sub-note">${escapeHtml(item.specification)}</div>` : ''}
            ${showItemPrices ? `<div class="sub-note">Unit Price: ₹ ${formatINR(item.unitPrice)}</div>` : ''}
          </td>
          <td class="center">${escapeHtml(qtyText)}</td>
          <td class="right strong">${showItemPrices ? `₹ ${formatINR(item.lineTotal)}` : 'Included'}</td>
        </tr>
      `);
    });
  }

  // Standard and Custom Charges rows
  const chargeRowsMeta = [
    { label: 'Structure Cost', data: charges.structure },
    { label: 'Installation & Commissioning Charges', data: charges.installation },
    { label: 'Transportation Charges', data: charges.transportation },
    { label: 'ELCB Charges', data: charges.elcb },
    { label: 'Meter / Net Metering Charges', data: charges.meter },
    ...(charges.customCharges || []).map((c) => ({ label: c.label, data: c })),
  ];

  chargeRowsMeta.forEach(({ label, data }) => {
    if (!data) return;
    const isTbc = data.status === 'to_be_confirmed';
    const hasAmount = Number(data.amount || 0) > 0;
    if (!isTbc && !hasAmount) return;

    lineRows.push(`
      <tr>
        <td class="center">${srNo++}</td>
        <td>
          <span class="strong ${isTbc ? 'tbc-text' : ''}">${escapeHtml(label)}</span>
          ${data.note ? `<div class="sub-note">${escapeHtml(data.note)}</div>` : ''}
        </td>
        <td class="center">${isTbc ? 'As Actual' : '1 Lot'}</td>
        <td class="right strong ${isTbc ? 'tbc-text' : ''}">${escapeHtml(renderChargeCell(data))}</td>
      </tr>
    `);
  });

  // Page 2 Warranty Rows (matching reference PDF: Solar Panel, Solar Inverter, Service of the System)
  const warrantyRows = [];
  const panelItem = items.find((i) => i.category === 'Solar Panel');
  const inverterItem = items.find((i) => i.category === 'Solar Inverter');

  if (panelItem?.warrantyDuration || sys.panelSnapshot?.warrantyDuration) {
    warrantyRows.push({
      marker: '*',
      label: 'Solar Panel',
      value: panelItem?.warrantyDuration || sys.panelSnapshot?.warrantyDuration,
    });
  }
  if (inverterItem?.warrantyDuration || sys.inverterSnapshot?.warrantyDuration) {
    warrantyRows.push({
      marker: '**',
      label: 'Solar Inverter',
      value: inverterItem?.warrantyDuration || sys.inverterSnapshot?.warrantyDuration,
    });
  }

  warrantyRows.push({
    marker: '***',
    label: 'Service of the System',
    value: warranty.serviceWarranty || '5 Years Service',
  });

  const termsList = (quotation.termsAndConditions || []).filter(Boolean);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Quotation ${escapeHtml(quotation.quotationNumber || '')}</title>
<style>
  @page {
    size: A4;
    margin: 10mm;
  }
  * {
    box-sizing: border-box;
  }
  body {
    margin: 0;
    padding: 0;
    font-family: 'Ubuntu', 'Segoe UI', Arial, sans-serif;
    color: #0f172a;
    font-size: 10.5px;
    line-height: 1.4;
    background: #ffffff;
  }
  .page-frame {
    border: 1.5px solid #1e293b;
    padding: ${isCompactHeader ? '12px 14px' : '16px 18px'};
    min-height: 274mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .page-frame-p2 {
    justify-content: flex-start;
  }
  .page-break {
    page-break-before: always;
    break-before: page;
  }
  .header-grid {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    margin-bottom: ${isCompactHeader ? '10px' : '14px'};
  }
  .company-block {
    max-width: 56%;
  }
  .company-logo {
    max-height: ${isCompactHeader ? '48px' : '64px'};
    max-width: 170px;
    object-fit: contain;
    margin-bottom: 6px;
    display: block;
  }
  .company-name {
    font-size: 14px;
    font-weight: 700;
    color: #1d4ed8;
    text-transform: uppercase;
    margin: 0 0 4px 0;
  }
  .meta-line {
    font-size: 10px;
    color: #1e293b;
    margin: 1px 0;
    white-space: pre-line;
  }
  .quote-block {
    text-align: right;
    min-width: 38%;
  }
  .quote-title {
    font-size: 18px;
    font-weight: 700;
    color: #1d4ed8;
    letter-spacing: 0.5px;
    margin: 0 0 4px 0;
  }
  .quote-num {
    font-size: 12px;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 3px;
  }
  .quote-dates {
    font-size: 10px;
    color: #334155;
    margin-bottom: 10px;
  }
  .quote-dates strong {
    color: #0f172a;
  }
  .bill-to-label {
    font-size: 10.5px;
    font-weight: 700;
    color: #1d4ed8;
    text-transform: uppercase;
    margin-bottom: 2px;
  }
  .customer-name {
    font-size: 12px;
    font-weight: 700;
    color: #1e40af;
    margin-bottom: 2px;
  }
  .items-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 12px;
  }
  .items-table thead th {
    background: #1d4ed8;
    color: #ffffff;
    font-weight: 700;
    font-size: 10.5px;
    padding: 7px 8px;
    text-align: left;
    border: 1px solid #1d4ed8;
  }
  .items-table thead th.center { text-align: center; }
  .items-table thead th.right { text-align: right; }
  .items-table tbody td {
    padding: 6px 8px;
    border-left: 1px solid #cbd5e1;
    border-right: 1px solid #cbd5e1;
    border-bottom: 1px solid #e2e8f0;
    vertical-align: middle;
  }
  .items-table tbody tr:last-child td {
    border-bottom: 1px solid #94a3b8;
  }
  .center { text-align: center; }
  .right { text-align: right; }
  .top { vertical-align: top !important; }
  .strong { font-weight: 700; }
  .muted { color: #475569; font-weight: 400; }
  .sub-note { font-size: 9.5px; color: #475569; margin-top: 2px; }
  .tbc-text { color: #b91c1c; }
  .pkg-title {
    font-size: 11px;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 4px;
  }
  .pkg-list {
    margin: 0;
    padding-left: 16px;
    font-size: 9.8px;
    color: #1e293b;
  }
  .pkg-list li {
    margin-bottom: 2px;
  }
  .summary-box {
    border: 1px solid #94a3b8;
    margin-bottom: 10px;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .summary-header {
    display: flex;
    background: #1d4ed8;
    color: #ffffff;
    font-weight: 700;
    font-size: 10.5px;
  }
  .summary-header-left {
    width: 52%;
    padding: 6px 10px;
    border-right: 1px solid #1e40af;
  }
  .summary-header-right {
    width: 48%;
    padding: 6px 10px;
    display: flex;
    justify-content: space-between;
  }
  .summary-body {
    display: flex;
  }
  .bank-col {
    width: 52%;
    padding: 8px 10px;
    border-right: 1px solid #cbd5e1;
    font-size: 9.8px;
  }
  .bank-row {
    display: flex;
    margin-bottom: 3px;
  }
  .bank-label {
    width: 95px;
    color: #475569;
    font-weight: 600;
    flex-shrink: 0;
  }
  .totals-col {
    width: 48%;
    padding: 8px 10px;
    font-size: 10px;
  }
  .total-row {
    display: flex;
    justify-content: space-between;
    padding: 3px 4px;
    border-bottom: 1px dashed #e2e8f0;
  }
  .total-row:last-child {
    border-bottom: none;
  }
  .subsidy-highlight {
    background: #fef08a;
    font-weight: 700;
    border-radius: 2px;
  }
  .payable-strip {
    background: #e2e8f0;
    padding: 6px 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 700;
    font-size: 11px;
    border-top: 1px solid #94a3b8;
  }
  .words-line {
    font-size: 10px;
    margin: 6px 0 8px 0;
  }
  .terms-box {
    border-top: 1px solid #cbd5e1;
    padding-top: 6px;
    font-size: 9px;
    color: #334155;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .terms-box ul {
    margin: 3px 0 0 0;
    padding-left: 15px;
  }
  .terms-box li {
    margin-bottom: 1.5px;
  }
  .signature-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-top: 10px;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .signature-box {
    text-align: right;
    min-width: 150px;
  }
  .signature-img {
    max-height: 44px;
    max-width: 140px;
    object-fit: contain;
    display: block;
    margin-left: auto;
    margin-bottom: 2px;
  }

  /* Page 2 */
  .p2-header-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 10px;
  }
  .p2-header-table td {
    border: 1.2px solid #1e293b;
    padding: 6px 10px;
  }
  .p2-logo-cell {
    width: 28%;
    text-align: center;
    vertical-align: middle;
  }
  .p2-company-title {
    font-size: 16px;
    font-weight: 700;
    text-align: center;
    color: #0f172a;
  }
  .p2-company-sub {
    font-size: 10px;
    text-align: center;
    color: #334155;
  }
  .p2-title-bar {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 0;
  }
  .p2-title-bar td {
    border: 1.2px solid #1e293b;
    padding: 6px 10px;
    font-size: 12px;
    font-weight: 700;
    background: #f8fafc;
  }
  .bom-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 12px;
  }
  .bom-table th {
    background: #dbeafe;
    color: #0f172a;
    font-weight: 700;
    font-size: 10px;
    padding: 6px 6px;
    border: 1.2px solid #1e293b;
    text-align: center;
  }
  .bom-table td {
    border: 1px solid #334155;
    padding: 5px 6px;
    font-size: 9.8px;
    vertical-align: middle;
  }
  .bom-table tr {
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .brand-cell {
    text-align: center;
  }
  .brand-logo {
    max-height: 24px;
    max-width: 85px;
    object-fit: contain;
    display: block;
    margin: 0 auto 2px auto;
  }
  .brand-text {
    font-weight: 700;
    font-size: 9.5px;
    color: #0f172a;
  }
  .warranty-table {
    width: 100%;
    border-collapse: collapse;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .warranty-table th {
    background: #f1f5f9;
    border: 1.2px solid #1e293b;
    padding: 6px 8px;
    font-size: 11px;
    font-weight: 700;
    text-align: center;
  }
  .warranty-table td {
    border: 1px solid #334155;
    padding: 6px 8px;
    font-size: 10px;
  }
  .warranty-table tbody tr:nth-child(even) {
    background: #f8fafc;
  }
  .warranty-val {
    color: #b91c1c;
    font-weight: 700;
    text-align: center;
  }
</style>
</head>
<body>
  <!-- PAGE 1: QUOTATION SUMMARY -->
  <div class="page-frame">
    <div>
      <div class="header-grid">
        <div class="company-block">
          ${logoSrc ? `<img class="company-logo" src="${logoSrc}" alt="Company Logo" />` : ''}
          <div class="company-name">${escapeHtml(company.companyName || 'Solar Company')}</div>
          ${company.address ? `<div class="meta-line">${escapeHtml(company.address)}</div>` : ''}
          ${company.contactNumber ? `<div class="meta-line"><strong>Contact:</strong> ${escapeHtml(company.contactNumber)}</div>` : ''}
          ${company.email ? `<div class="meta-line"><strong>Email:</strong> ${escapeHtml(company.email)}</div>` : ''}
          ${company.gstin ? `<div class="meta-line"><strong>GSTIN:</strong> ${escapeHtml(company.gstin)}</div>` : ''}
        </div>
        <div class="quote-block">
          <div class="quote-title">QUOTATION</div>
          <div class="quote-num">#${escapeHtml(quotation.quotationNumber || 'DRAFT')}</div>
          <div class="quote-dates">
            <div><strong>Date:</strong> ${escapeHtml(formatDateDisplay(quotation.quotationDate))}</div>
          </div>
          <div class="bill-to-label">BILL TO</div>
          <div class="customer-name">${escapeHtml(customer.name || '')}</div>
          ${customer.address ? `<div class="meta-line">${escapeHtml(customer.address)}</div>` : ''}
          ${
            customer.installationAddress && customer.installationAddress !== customer.address
              ? `<div class="meta-line"><strong>Site:</strong> ${escapeHtml(customer.installationAddress)}</div>`
              : ''
          }
          ${customer.mobile ? `<div class="meta-line"><strong>Mobile:</strong> ${escapeHtml(customer.mobile)}</div>` : ''}
        </div>
      </div>

      <table class="items-table">
        <thead>
          <tr>
            <th class="center" style="width: 7%;">Sr. No</th>
            <th style="width: 57%;">DESCRIPTION</th>
            <th class="center" style="width: 15%;">Qty / Cap.</th>
            <th class="right" style="width: 21%;">AMOUNT</th>
          </tr>
        </thead>
        <tbody>
          ${lineRows.join('')}
        </tbody>
      </table>
    </div>

    <div>
      <div class="summary-box">
        <div class="summary-header">
          <div class="summary-header-left">
            ${company.showBankDetails !== false ? 'Bank Details' : 'Payment Summary'}
          </div>
          <div class="summary-header-right">
            <span>Sub Total</span>
            <span>₹ ${formatINR(totals.subtotalBeforeDiscount)}</span>
          </div>
        </div>
        <div class="summary-body">
          <div class="bank-col">
            ${
              company.showBankDetails !== false
                ? `
              <div class="bank-row"><span class="bank-label">Bank Name:</span><span>${escapeHtml(company.bankName || '-')}</span></div>
              <div class="bank-row"><span class="bank-label">Account Name:</span><span>${escapeHtml(company.accountHolderName || company.companyName || '-')}</span></div>
              <div class="bank-row"><span class="bank-label">Account No.:</span><span>${escapeHtml(company.accountNumber || '-')}</span></div>
              <div class="bank-row"><span class="bank-label">IFSC Code:</span><span>${escapeHtml(company.ifscCode || '-')}</span></div>
              <div class="bank-row"><span class="bank-label">Branch:</span><span>${escapeHtml(company.branch || '-')}</span></div>
            `
                : `<div class="muted">Bank details hidden per quotation settings.</div>`
            }
            ${
              payment.paymentTerms
                ? `<div style="margin-top: 6px; padding-top: 4px; border-top: 1px dashed #cbd5e1;"><strong>Payment Terms:</strong> ${escapeHtml(payment.paymentTerms)}</div>`
                : ''
            }
          </div>
          <div class="totals-col">
            <div class="total-row">
              <span>Discount ${discount.type === 'percentage' && discount.value ? `(${discount.value}%)` : ''}</span>
              <span>- ₹ ${formatINR(totals.discountAmount)}</span>
            </div>
            ${
              tax.enabled
                ? `<div class="total-row">
                    <span>GST (${tax.ratePercentage}%)</span>
                    <span>₹ ${formatINR(totals.gstAmount)}</span>
                  </div>`
                : ''
            }
            <div class="total-row strong">
              <span>Total Quotation Amount</span>
              <span>₹ ${formatINR(totals.totalQuotationAmount)}</span>
            </div>
            ${
              Number(totals.estimatedSubsidy || 0) > 0
                ? `<div class="total-row subsidy-highlight">
                    <span>Estimated Subsidy*</span>
                    <span>₹ ${formatINR(totals.estimatedSubsidy)}</span>
                  </div>
                  <div class="total-row">
                    <span>Final Amount</span>
                    <span>₹ ${formatINR(totals.estimatedNetCostAfterSubsidy)}</span>
                  </div>`
                : ''
            }
          </div>
        </div>
        <div class="payable-strip">
          <span>Customer Payable Amount ${totals.hasTbcCharges ? '(Excludes TBC Items)' : ''}</span>
          <span>₹ ${formatINR(totals.customerPayableAmount)}</span>
        </div>
      </div>

      <div class="words-line">
        <strong>Amount in Words:</strong> ${escapeHtml(totals.amountInWords || '')}
      </div>

      ${
        Number(totals.estimatedSubsidy || 0) > 0
          ? `<div style="font-size: 8.8px; color: #475569; margin-bottom: 6px;">
              *Subsidy Note: ${escapeHtml(subsidy.note || 'Estimated subsidy is informational only and subject to government portal verification and approval. Customer Payable Amount is payable to the company as agreed.')}
            </div>`
          : ''
      }

      <div class="terms-box" style="text-align: center;">
        <div>*Certified that the particulars given above are true and correct.</div>
        <div>*This is computer generated Quotation No need of Signature. &amp; Valid For 7 Days From Mentioned Date</div>
      </div>

      <div class="signature-row">
        <div style="font-size: 9px; color: #475569;">
          *This is a computer-generated quotation.
        </div>
        ${
          company.showSignature !== false
            ? `<div class="signature-box">
                ${signatureSrc ? `<img class="signature-img" src="${signatureSrc}" alt="Authorized Signature" />` : '<div style="height: 26px;"></div>'}
                <div style="font-size: 9.5px; font-weight: 700; border-top: 1px solid #64748b; padding-top: 2px;">
                  ${escapeHtml(company.authorizedSignatoryName || 'Authorized Signatory')}
                </div>
              </div>`
            : ''
        }
      </div>
    </div>
  </div>

  <!-- PAGE 2: TECHNICAL SPECIFICATIONS -->
  <div class="page-break"></div>
  <div class="page-frame page-frame-p2">
    <div>
      <table class="p2-header-table">
        <tr>
          <td class="p2-logo-cell" rowspan="3">
            ${logoSrc ? `<img class="company-logo" style="margin: 0 auto;" src="${logoSrc}" alt="Company Logo" />` : `<div class="strong">${escapeHtml(company.companyName || '')}</div>`}
          </td>
          <td class="p2-company-title">${escapeHtml(company.companyName || 'Solar Company')}</td>
        </tr>
        <tr>
          <td class="p2-company-sub">${escapeHtml(company.address || '-')}</td>
        </tr>
        <tr>
          <td class="p2-company-sub">${escapeHtml([company.contactNumber, company.email].filter(Boolean).join(' | ') || '-')}</td>
        </tr>
      </table>

      <table class="p2-title-bar">
        <tr>
          <td style="width: 72%;">Technical Specification ( Bill Of Materials ) — ${escapeHtml(sys.systemType || 'On-Grid')} System</td>
          <td style="width: 28%; text-align: right;">System Capacity: ${escapeHtml(String(sys.calculatedCapacityKwp ?? 0))} kWp</td>
        </tr>
      </table>

      <table class="bom-table">
        <thead>
          <tr>
            <th style="width: 7%;">Sr No</th>
            <th style="width: 22%;">Product Description</th>
            <th style="width: 34%;">Specification</th>
            <th style="width: 17%;">Brand</th>
            <th style="width: 10%;">Qty</th>
            <th style="width: 10%;">Unit</th>
          </tr>
        </thead>
        <tbody>
          ${items
            .map((item, idx) => {
              const brandLogo = resolveUploadToDataUri(item.brandLogoUrl);
              const specParts = [
                item.capacity ? `${item.capacity} ${item.capacityUnit !== 'N/A' ? item.capacityUnit : ''}`.trim() : '',
                item.modelNumber || '',
                item.specification || '',
              ].filter(Boolean);
              const qtyDisplay = item.quantityDisplayText
                ? item.quantityDisplayText
                : String(item.quantity ?? 0);
              return `
                <tr>
                  <td class="center">${idx + 1}</td>
                  <td class="strong">${escapeHtml(item.name)}</td>
                  <td>${escapeHtml(specParts.join(' — ') || '-')}</td>
                  <td class="brand-cell">
                    ${brandLogo ? `<img class="brand-logo" src="${brandLogo}" alt="${escapeHtml(item.brand)}" />` : ''}
                    <span class="brand-text">${escapeHtml(item.brand || 'STANDARD')}</span>
                  </td>
                  <td class="center">${escapeHtml(qtyDisplay)}</td>
                  <td class="center">${escapeHtml(item.measurementUnit || 'Nos')}</td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>
    </div>

    <div>
      <table class="warranty-table">
        <thead>
          <tr>
            <th colspan="3">Product &amp; Service Warranty</th>
          </tr>
        </thead>
        <tbody>
          ${
            warrantyRows.length
              ? warrantyRows
                  .map(
                    (w) => `
                  <tr>
                    <td class="center" style="width: 8%;">${escapeHtml(w.marker)}</td>
                    <td style="width: 44%; font-weight: 600;">${escapeHtml(w.label)}</td>
                    <td class="warranty-val" style="width: 48%;">${escapeHtml(w.value)}</td>
                  </tr>
                `
                  )
                  .join('')
              : `<tr><td colspan="3" class="center muted">Standard manufacturer warranties apply as per product specifications.</td></tr>`
          }
        </tbody>
      </table>
      ${
        warranty.notes
          ? `<div style="font-size: 9.2px; color: #475569; margin-top: 6px;">
              <strong>Warranty Notes:</strong> ${escapeHtml(warranty.notes)}
            </div>`
          : ''
      }
    </div>
  </div>
</body>
</html>`;
}
