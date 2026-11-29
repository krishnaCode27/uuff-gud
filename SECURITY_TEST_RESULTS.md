# Security Test Results — UUFFF – Dil Se Delicious

**Test Date:** 2026-11-29  
**Test Runner:** Node.js `node --test` (`tests/security.test.mjs`), TypeScript (`tsc --noEmit`), ESLint (`npm run lint`), `npm audit`, and Next.js production build (`npx next build --webpack`).

---

## Automated Security Test Suite (`tests/security.test.mjs`)

| Test Case | Result | Verified Behaviour |
|-----------|--------|--------------------|
| Admin authentication (`scrypt` hash & session tokens) | **PASS** | Valid `ADMIN_PASSWORD_HASH` passes, invalid/empty password fails, valid HMAC token passes, tampered token fails, expired (>8h) token fails. |
| CSRF protection (`isSameOriginRequest`) | **PASS** | Same-origin `POST` allowed; cross-origin (`evil-attacker.example`) `POST` blocked. |
| File upload validation (`validateScreenshotBuffer`) | **PASS** | Spoofed `<script>`/executable payload rejected, >5 MB payload rejected, `10000×10000` PNG pixel bomb rejected, valid `600×800` PNG accepted. |
| Payment screenshot analysis (`analyzePaymentScreenshot`) | **PASS** | Flags repeated screenshot hashes, low-resolution images (`<200px`), amount mismatches (`₹100` vs `₹549`), and UTR mismatches. |
| Rate limiting (`checkAdminLoginRateLimit`, `checkUploadRateLimit`) | **PASS** | Blocks on 6th login attempt per 15-min window and 7th upload attempt per 10-min window. |
| Customer privacy & server pricing | **PASS** | `maskCustomerName('Ashish Maan')` returns `'Ashish M***'`; courier calculation returns server-computed totals (`₹80` Delhi 2 kg, `₹120` Maharashtra 2 kg). |

**Summary:** `6/6` tests passed (`0` failed, `0` skipped).

---

## Static & Dependency Verification

- **`npm audit --json`:** `0` vulnerabilities across `469` total dependencies (`55` prod, `377` dev, `88` optional).
- **`npx tsc --noEmit`:** `0` TypeScript errors.
- **`npm run lint`:** `0` ESLint errors, `0` warnings.
- **`npx next build --webpack`:** Pending final verification output in this run (see final response).
