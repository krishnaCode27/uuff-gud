# Production Deployment Checklist — UUFFF – Dil Se Delicious

Complete every item below before serving real customers and real UPI payments on public internet traffic.

## 1. Environment Variables (Required)
Configure these in your hosting provider's **Production** (and separate **Preview**) environment settings—never commit `.env.local`:
- [ ] `ADMIN_PASSWORD_HASH`: Generate a `scrypt` `salt:hex` hash (preferred over plain `ADMIN_PASSWORD`) using Node:
  ```bash
  node -e "const c=require('crypto'),s=c.randomBytes(16).toString('hex');console.log(s+':'+c.scryptSync('YOUR_STRONG_PASSWORD',s,64).toString('hex'))"
  ```
- [ ] `ADMIN_SESSION_SECRET`: Set a 64-character random hex secret (`crypto.randomBytes(32).toString('hex')`).
- [ ] `UPI_ID` and `UPI_PAYEE_NAME`: Verify your live merchant UPI ID and payee name (can also be updated in `/admin/payments` once persistent storage is configured).

## 2. Git & Repository Hygiene
- [ ] Remove previously tracked `.next/` build artifacts from the git index before pushing:
  ```bash
  git rm -r --cached .next
  git commit -m "Stop tracking .next build artifacts"
  ```
- [ ] Verify `.data/` and `.env*.local` are never tracked (`git status`).

## 3. Infrastructure & Persistence (Required for Serverless / High Traffic)
- [ ] **Database:** Replace `.data/orders.json` and `.data/audit.json` with a managed PostgreSQL database (e.g., Supabase / Neon / RDS) with atomic transactions and Row Level Security.
- [ ] **Private File Storage:** Replace `.data/screenshots/` with a private S3 / Cloudflare R2 / Supabase Storage bucket (public access disabled, streamed only via authenticated admin API).
- [ ] **Distributed Rate Limiting:** Replace the in-memory `rateBuckets` `Map` in `src/lib/payment/store.ts` with Upstash Redis or Cloudflare WAF rate limiting so limits hold across serverless instances.

## 4. Operational & Payment Verification SOP
- [ ] Always verify the submitted UTR and exact amount inside your **bank statement or merchant UPI app** before clicking **Approve** in `/admin/payments`.
- [ ] Never rely solely on uploaded screenshots or OCR warnings as proof of payment.
- [ ] Enable HTTPS/TLS enforcement and HSTS on your domain (`tridevanaturals.netlify.app` or custom domain).
- [ ] Re-run `npm audit`, `npm run test:security`, and `npm run lint` before each release.
