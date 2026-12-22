# Deployment

This guide takes Sphragis from a laptop to a public site on **Base Sepolia** (testnet). Moving to Base mainnet is the
same process with a different network; see the end.

You need: Node.js 22+, a Supabase account, a Vercel account, and two **new** wallets that hold only testnet ETH.

> Never put real funds in these wallets, never commit their keys, and never paste a key into a chat or issue.

## 1. Wallets

Create two wallets just for this project:

- **Deployer** — pays for deploying the contract once.
- **Relayer** — signs every batch for account users. Its address gets `RELAYER_ROLE`.

Fund both with Base Sepolia ETH from a faucet. The relayer spends a little on every batch; check its balance now and
then (a low balance shows up as `INSUFFICIENT_FUNDS` on queued rows).

## 2. Deploy the contract

```sh
cd contracts
cp .env.example .env
```

Fill in `contracts/.env`:

```
DEPLOYER_PRIVATE_KEY=   # deployer wallet key
RELAYER_ADDRESS=        # relayer wallet address (not its key)
```

Then:

```sh
npm install
npx hardhat test
npm run deploy:baseSepolia
```

The script writes the contract address, chain ID, and ABI to `web/lib/contract.generated.ts`. **Commit that file** —
the web app reads it.

## 3. Supabase

1. Create a project.
2. *Authentication → Sign In / Providers*: enable **Email** (magic link).
3. *Authentication → URL Configuration*: set the Site URL to your domain and add `https://<your-domain>/auth/callback`
   to the redirect URLs (keep `http://localhost:3000/auth/callback` for local work).
4. *SQL Editor*: run `web/supabase/migrations/0001_works.sql`, then `0002_claim_batch.sql`, then `0003_account_quota.sql`.
5. *Project Settings → API*: copy the project URL, the publishable key, and the secret (service role) key.

### Custom SMTP — required before going public

Supabase's built-in email only reaches members of your own project team and sends about two emails an hour. Anyone else
will never receive a sign-in link.

1. Sign up with an email provider that offers SMTP (Resend, Brevo, Postmark, …) and verify your sending domain.
2. *Authentication → Emails → SMTP Settings*: enable custom SMTP and enter the host, port, username, password, and a
   sender such as `no-reply@your-domain`.
3. *Authentication → Rate Limits*: raise the email limit to match your provider's quota.
4. Test with an address that is **not** on the project team.

Free Supabase projects pause after a week without activity. Restart them from the dashboard, or upgrade once real
people depend on the site.

## 4. Web environment

```sh
cd web
cp .env.example .env.local
```

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_CHAIN_ID` | `84532` |
| `NEXT_PUBLIC_RPC_URL` | optional; a dedicated RPC is more reliable than the public one |
| `NEXT_PUBLIC_SUPABASE_URL` | from step 3 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | from step 3 |
| `SUPABASE_SERVICE_ROLE_KEY` | from step 3 — **secret** |
| `OWNER_REF_SALT` | a long random string — **secret, never change it after launch** |
| `RELAYER_PRIVATE_KEY` | relayer wallet key — **secret** |
| `RELAYER_RPC_URL` | optional |
| `CRON_SECRET` | a long random string — **secret** |

Generate random strings with:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Changing `OWNER_REF_SALT` later makes every existing record look like it belongs to someone else.

## 5. Vercel

1. *Add New → Project*, import the GitHub repository.
2. Set **Root Directory** to `web`.
3. Add every variable from step 4 under *Environment Variables* (Production and Preview).
4. Deploy.

### The relayer schedule

`web/vercel.json` runs `/api/cron/anchor` every 5 minutes. **Vercel's free Hobby plan only allows daily cron jobs**, so
on Hobby either upgrade to Pro or trigger the endpoint from elsewhere, for example a scheduled GitHub Actions workflow:

```yaml
# .github/workflows/anchor.yml
on:
  schedule: [{ cron: "*/5 * * * *" }]
jobs:
  anchor:
    runs-on: ubuntu-latest
    steps:
      - run: curl -fsS -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}" https://<your-domain>/api/cron/anchor
```

Store `CRON_SECRET` under the repository's *Settings → Secrets and variables → Actions*.

### The daily health check

`/api/cron/health` runs once a day, two hours after the anchor job. It checks that the database and sign-in respond, that
the relayer wallet has enough ETH, and that no work is stuck or failed. It emails you **only when something is wrong**.

Set `RESEND_API_KEY`, `EMAIL_FROM` and `ALERT_EMAIL` to receive the emails; without them problems only appear in the Vercel
logs. Setting the first two also turns on the "your work is recorded" email for users. `RELAYER_MIN_BALANCE_ETH` changes
the balance limit (default 0.005).

The check runs on Vercel itself, so it cannot report an outage of Vercel or of the whole project.

## 6. Check it

1. Open `/verify` and check any file: it should say **Not recorded yet**, which proves the chain is reachable.
2. Sign in with an email that is not on the Supabase team and record a file.
3. Wait for the next relayer run (or call the cron endpoint once) and open *My works*: the status becomes **Recorded**.
4. Download the certificate and scan its QR code.

## Running the relayer locally

With the Hardhat node from the README running and the contract deployed:

1. In `web/.env.local` set `NEXT_PUBLIC_CHAIN_ID=31337`, both RPC URLs to `http://127.0.0.1:8545`, and
   `RELAYER_PRIVATE_KEY` to the key of the Hardhat account whose address you passed as `RELAYER_ADDRESS` (the local
   deploy script uses Hardhat account #1). Hardhat's test keys are public — use them only on a local node.
2. Fill in the Supabase variables and a `CRON_SECRET`.
3. After queuing a work, trigger the relayer by hand:

```powershell
Invoke-RestMethod http://localhost:3000/api/cron/anchor -Headers @{ Authorization = "Bearer $env:CRON_SECRET" }
```

## Moving to Base mainnet

1. Fund fresh mainnet deployer and relayer wallets with a small amount of ETH on Base.
2. `npm run deploy:base`, commit the new `contract.generated.ts`.
3. Set `NEXT_PUBLIC_CHAIN_ID=8453` and redeploy the web app.

The contract cannot be upgraded. A new version means a new address; records on the old one stay valid and readable.
