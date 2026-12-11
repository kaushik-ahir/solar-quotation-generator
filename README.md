# Solar Quotation Generator

A focused, production-ready **Solar Quotation Generator** built with Node.js, Express, MongoDB, Mongoose, Puppeteer, and a bundled React UI served directly from `server/public`.

## Features
- **Authentication:** HTTP-only JWT cookie login, Remember Session, Change Password, and Admin user management.
- **User-Wise Access Control:** Staff users view and manage their own quotations; Admins view and manage all users' quotations and activity.
- **Dashboard:** Live database counts (Total, Draft, Finalized, This Month) and recent quotations.
- **Company Settings:** Company profile, logo & signature uploads, bank details, default pricing method, GST defaults, and PDF visibility toggles.
- **Product Catalog:** 12 solar product categories, brand logos/images, search/filter, soft deactivation, and delete protection when referenced.
- **Solar Packages:** Reusable packages with automatic `kWp` calculation (`Wattage × Qty / 1000`) and per-item `Included in Package` vs `Additional Charge` classification.
- **6-Step Quotation Wizard:**
  1. Customer Details (safe backend sequence numbers like `PES-2026-0001`)
  2. Solar System Configuration (W, Wp, kW, kWp units + non-blocking DC/AC compatibility warnings)
  3. Product Selection & BOM Snapshots (catalog pick, custom items, ordering, inline overrides)
  4. Dual Pricing Methods: **Package Pricing** & **Item-wise Pricing** with confirmation on switching
  5. Charges, Discount, GST, Manual Subsidy Estimate (never subtracted from Customer Payable Amount), and `"To Be Confirmed"` charges
  6. Review, Preview, Save Draft, Finalize (immutable snapshot + revision history), Preview/Download PDF
- **2-Page A4 PDF Generator & Cloud Storage:** Server-side Puppeteer HTML/CSS template modeled after the two-page quotation reference structure, with optional **Cloudinary** storage for finalized PDFs.

## Prerequisites
- Node.js 20+
- MongoDB (local MongoDB Server or MongoDB Atlas)

## Installation & Running

All application code and built UI assets live inside `server/`:

```powershell
cd d:\SOLAR\server
copy .env.example .env
npm install
npm run seed
npm start
```

Open **http://localhost:5000** in your browser.

Default seeded admin credentials:
- **Email:** `admin@solarquote.local`
- **Password:** `Admin@12345`

## Running Tests

```powershell
cd d:\SOLAR\server
npm test
```

## Calculation Rules
1. `Solar Capacity (kWp) = round((Panel Wattage Wp × Panel Quantity) / 1000, 2)`
2. **Package Mode:** `Subtotal = Package Price + Sum(Additional-classified items) + Confirmed Charges`
3. **Item-wise Mode:** `Subtotal = Sum(Quantity × Unit Price for all items) + Confirmed Charges`
4. **Discount & GST:** Discount is applied first (`Taxable = max(0, Subtotal - Discount)`), followed by optional GST (`GST = Taxable × Rate%`).
5. **Subsidy Separation:** `Estimated Subsidy` is an unverified manual estimate and is never subtracted from `Customer Payable Amount`. `Final Amount = max(0, Total Quotation Amount - Estimated Subsidy)`.
