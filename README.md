<p><img src="brand/logo/sphragis-horizontal.svg" alt="Sphragis" width="280"></p>

# Sphragis

**Proof of time for creative work.** Sphragis records the SHA-256 fingerprint of a file — a design, a manuscript, source
code — on a public blockchain together with the block time. If the work is ever copied, anyone can check that the
original file existed first, even if this site shuts down.

*Sphragis* is Ancient Greek for "seal": the mark an author set on a work to claim it.

## Screenshots

![Sphragis home page with a live fingerprint demo](docs/screenshots/home-desktop.png)

| Verify a file | Record a work |
| --- | --- |
| ![Verify page showing a recorded file](docs/screenshots/verify-desktop.png) | ![Record page with account and wallet options](docs/screenshots/record-desktop.png) |

<p>
  <img src="docs/screenshots/home-mobile.jpg" alt="Home page on a phone" width="260">
  &nbsp;
  <img src="docs/screenshots/verify-mobile.jpg" alt="Verification result on a phone" width="260">
</p>

*Screenshots from a local run (Hardhat network).*

## Features

- **Record with an account** — sign in with an email link, no wallet needed. The fingerprint is queued and a site
  relayer writes it on-chain in a batch, paying the network fee.
- **Record with a wallet** — no account. The user signs the transaction with MetaMask (or any injected wallet) and
  pays the fee.
- **Public verification** — drop a file or paste a hash. The browser reads the contract directly over a public RPC,
  so nobody has to trust our server.
- **PDF certificates** — each recorded work can be downloaded as a certificate with a QR code to its verification page.
- **Files never leave the device** — hashing runs in the browser (WebAssembly, streamed in 8 MB chunks). Only the
  64-character fingerprint is sent.

## How it works

```
Browser ── SHA-256 ──▶ /api/works ──▶ Supabase "works" queue
                                           │
                       Vercel Cron (5 min) ▼
                       relayer ── registerBatch() ──▶ KaryaRegistry (Base)
                                                          ▲
Anyone ── /verify ── get(hash) over public RPC ───────────┘
```

The contract keeps the **first** record of every hash and never overwrites it. On-chain, a record holds the block
timestamp, the sender address, and an `ownerRef` — a salted hash of the account ID, so emails and user IDs never
appear on the chain. See [docs/architecture.md](docs/architecture.md) for the full design.

## Tech stack

| Part | Tools |
| --- | --- |
| Contract | Solidity 0.8.24, OpenZeppelin AccessControl, Hardhat |
| Web | Next.js 16 (App Router, Cache Components), React 19, TypeScript |
| Chain access | viem, wagmi |
| Accounts & queue | Supabase (magic-link auth, Postgres with row-level security) |
| Files | hash-wasm (SHA-256), pdf-lib, qrcode |
| Tests | Hardhat + Chai (contract), Vitest (web) |

## Repository layout

```
contracts/          KaryaRegistry.sol, tests, deploy and seed scripts
web/                Next.js app
  app/              pages: / , /record, /verify, /dashboard, /login; API routes
  components/       shared UI (file hasher, record facts, logo mark, …)
  lib/              hashing, chain access, relayer, certificates, formatting
  supabase/         SQL migrations
  tests/            Vitest suites
brand/              logo masters, icons, colour and usage guide
docs/               architecture and deployment guides
.githooks/          secret guard for commits and pushes
```

## Quick start (local)

Requires **Node.js 22+**.

```sh
git clone https://github.com/MuhammadAri12/sphragis.git
cd sphragis
git config core.hooksPath .githooks   # turn on the secret guard
```

Run the tests:

```sh
cd contracts && npm install && npx hardhat test
cd ../web && npm install && npm test
```

Run the whole thing locally with three terminals:

```sh
# 1 — local blockchain
cd contracts && npx hardhat node

# 2 — deploy the contract and seed one sample record (the hash of the text "abc")
cd contracts && npm run deploy:local && npx hardhat run scripts/seed-local.js --network localhost

# 3 — web app
cd web && cp .env.example .env.local && npm run dev
```

Open <http://localhost:3000/verify> and drop a file containing the text `abc`: it shows **Recorded**.

Without Supabase settings, verification and wallet recording still work; sign-in and *My works* show a
"Sign-in is not set up yet" notice. To run the account flow locally, see
[docs/deployment.md](docs/deployment.md#running-the-relayer-locally).

## Configuration

All settings live in `web/.env.local` (web) and `contracts/.env` (deployment). Both files are ignored by git; copy them
from the `.env.example` files.

| Variable | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_CHAIN_ID` | web, public | `84532` Base Sepolia, `8453` Base, `31337` Hardhat |
| `NEXT_PUBLIC_RPC_URL` | web, public | Optional RPC for reading the chain |
| `NEXT_PUBLIC_SUPABASE_URL` | web, public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | web, public | Supabase publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | web, **secret** | Server-side access to the queue |
| `OWNER_REF_SALT` | web, **secret** | Salt for `ownerRef`. Never change it once real data exists |
| `RELAYER_PRIVATE_KEY` | web, **secret** | Key of the relayer wallet |
| `RELAYER_RPC_URL` | web, secret | Optional RPC for sending relayer transactions |
| `CRON_SECRET` | web, **secret** | Bearer token required by `/api/cron/anchor` |
| `DEPLOYER_PRIVATE_KEY` | contracts, **secret** | Wallet that pays for the deployment |
| `RELAYER_ADDRESS` | contracts | Address granted `RELAYER_ROLE` at deployment |

Deployment to Base Sepolia, Supabase, and Vercel is covered step by step in [docs/deployment.md](docs/deployment.md).

## Limits — what a record does and does not prove

- A record proves that a file **existed** at a point in time. It does not by itself prove who created it.
- Change a single byte and the fingerprint changes. Keep the exact original file you recorded.
- Recording every version, from draft to final, builds a trail of your process.
- Sphragis complements official copyright registration; it does not replace it.

## Security

Secrets stay out of the repository: a hook in `.githooks/` blocks `.env` files, private keys, Supabase secret keys, and
tokens on every commit and push. To report a vulnerability, see [SECURITY.md](SECURITY.md).

## Brand

Logo masters, icons, colours, and usage rules are in [`brand/`](brand/README.md).
