# Solar Quotation Generator (MERN)

A focused, production-oriented **Solar Quotation Generator** built with React, Vite, Tailwind CSS, Node.js, Express, MongoDB, Mongoose, and Puppeteer.

## Features
- **Authentication:** HTTP-only JWT cookie login, Remember Session, Logout, Change Password, and Forgot/Reset Password flow.
- **Dashboard:** Live database counts (Total, Draft, Finalized, This Month) and recent quotations with quick actions.
- **Company & Quotation Settings:** Company profile, logo & signature uploads, bank details, configurable quotation prefix/numbering, default validity, GST defaults, terms, and PDF visibility toggles.
- **Product Catalog:** 12 solar product categories, brand logos/images, search/filter, soft deactivation, and delete protection when referenced.
- **Solar Packages:** Reusable packages with automatic `kWp` calculation (`Wattage × Qty / 1000`) and per-item `Included in Package` vs `Additional Charge` classification.
- **6-Step Quotation Wizard:**
  1. Customer Details (safe backend sequence numbers like `PES-2026-0001`)
  2. Solar System Configuration (W, Wp, kW, kWp units + non-blocking DC/AC compatibility warnings)
  3. Product Selection & BOM Snapshots (catalog pick, custom items, ordering, inline overrides)
  4. Dual Pricing Methods: **Package Pricing** & **Item-wise Pricing** with confirmation on switching and strict isolation (never distributes package price into items)
  5. Charges, Discount, GST, Manual Subsidy Estimate (never subtracted from Customer Payable Amount), "To Be Confirmed" charges, and Warranty/Terms
  6. Review, Preview, Save Draft, Finalize (immutable snapshot + revision history), Preview/Download/Print PDF
- **2-Page A4 PDF Generator:** Server-side Puppeteer HTML/CSS template modeled after the two-page quotation reference structure (Page 1 Summary & Bank/Terms; Page 2 Technical Specification BOM & Warranties).

## Prerequisites
- Node.js 20+ (verified on v22.17.0)
- MongoDB Server running locally on `mongodb://127.0.0.1:27017` (or MongoDB URI in `.env`)

## Installation & Setup

1. **Backend setup:**
   ```bash
   cd server
   copy .env.example .env
   npm install
   npm run seed
   npm run dev
   ```
   Default seeded admin credentials (for local development):
   - Email: `admin@solarquote.local`
   - Password: `Admin@12345`

2. **Frontend setup:**
   ```bash
   cd client
   copy .env.example .env
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`.

## Running Tests
- **Backend Unit & Integration Tests:**
  ```bash
  cd server
  npm test
  ```
- **Frontend Unit Tests & Production Build:**
  ```bash
  cd client
  npm test
  npm run build
  ```

## Calculation Rules
1. `Solar Capacity (kWp) = round((Panel Wattage Wp × Panel Quantity) / 1000, 2)`
2. **Package Mode:** `Subtotal = Package Price + Sum(Additional-classified items) + Confirmed Charges`
3. **Item-wise Mode:** `Subtotal = Sum(Quantity × Unit Price for all items) + Confirmed Charges`
4. **Discount & GST:** Discount is applied first (`Taxable = max(0, Subtotal - Discount)`), followed by optional GST (`GST = Taxable × Rate%`).
5. **Subsidy Separation:** `Estimated Subsidy` is an unverified manual estimate and is never subtracted from `Customer Payable Amount`. `Estimated Net Cost After Subsidy = max(0, Total Quotation Amount - Estimated Subsidy)`.

## Known Limitations
- Password reset emails log the reset link to the server console in local development unless `SMTP_*` variables are configured in `server/.env`.
- Uploaded logos/images are stored on local disk under `server/uploads` (for multi-instance cloud hosting, swap Multer storage for object storage such as S3).
