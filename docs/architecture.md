# Architecture

Sphragis has three parts: a smart contract that stores records, a web app that hashes files and shows records, and a
relayer that writes queued fingerprints to the chain for users who signed in with email.

## Data flow

```
                       ┌──────────────── browser ────────────────┐
  file ──▶ SHA-256 (hash-wasm, 8 MB chunks) ──▶ 0x… (64 hex chars)
                       └──────┬──────────────────────┬───────────┘
              account path    │                      │   wallet path
                              ▼                      ▼
                   POST /api/works         register(hash, 0x0) signed by
                   (session cookie)        the user's wallet
                              │                      │
                              ▼                      │
                Supabase `works` row                 │
                status = pending                     │
                              │                      │
          cron every 5 min    ▼                      │
          /api/cron/anchor ── claim_batch(200)       │
                              │                      │
                              ▼                      ▼
                   registerBatch(hashes, refs) ──▶ KaryaRegistry
                                                     ▲
   /verify ── get(hash) over a public RPC ───────────┘
```

The file never leaves the device. Only the fingerprint, and an optional title for the user's own list, is sent.

## Contract: `KaryaRegistry`

`contracts/contracts/KaryaRegistry.sol` — Solidity 0.8.24, OpenZeppelin `AccessControl`, intentionally **not
upgradeable**.

| Function | Who may call | Behaviour |
| --- | --- | --- |
| `register(hash, ownerRef)` | anyone | Stores the record. Reverts on a zero hash or a hash that already exists. |
| `registerBatch(hashes, ownerRefs)` | `RELAYER_ROLE` | Stores each new hash. Zero or existing hashes are skipped with an `AlreadyRegistered` event, so one duplicate never fails the batch. |
| `get(hash)` | anyone (view) | Returns `{ timestamp, registrant, ownerRef }`. A timestamp of `0` means "never recorded". |

A record is written once and never overwritten: **the first record wins**. The timestamp is the block timestamp.

`ownerRef` is `keccak256("<userId>:<OWNER_REF_SALT>")`, computed on the server (`web/lib/ownerRef.ts`). It lets the app
tell "recorded by you" from "recorded by someone else" without putting emails or user IDs on a public chain. Wallet
records use `0x0` and are identified by the sender address instead.

## Web app

Next.js 16 App Router with Cache Components. Pages:

| Route | Purpose |
| --- | --- |
| `/` | Landing page with a live hashing demo |
| `/record` | Record a file, with an account or a wallet |
| `/verify` | Check a file or hash against the chain; `?hash=` pre-fills it (used by certificate QR codes) |
| `/dashboard` | The signed-in user's works, statuses, and certificate downloads |
| `/login` | Email magic-link sign-in |
| `/auth/callback`, `/auth/logout` | Session exchange and sign-out (POST, same-origin only) |
| `/api/works` | Queue a fingerprint (signed-in users, up to 2 works per account) |
| `/api/cron/anchor` | Run the relayer (requires `Authorization: Bearer <CRON_SECRET>`) |

The old Indonesian paths `/catat` and `/verifikasi` redirect permanently to `/record` and `/verify`, so certificates
printed before the rename still work.

`proxy.ts` refreshes the Supabase session on `/dashboard`, `/record`, and `/login`.

## Queue and relayer

Table `works` (`web/supabase/migrations/0001_works.sql`):

| Column | Notes |
| --- | --- |
| `user_id`, `hash` | Unique together; a user cannot queue the same file twice |
| `status` | `pending` → `submitting` → `anchored` / `duplicate` / `failed` |
| `tx_hash`, `block_number`, `block_time`, `registrant` | Filled once the record is on-chain |

Row-level security lets a user **read** only their own rows. All writes go through the server with the service role.

Each relayer run (`web/lib/relayer.ts`):

1. `claim_batch(200)` atomically moves the oldest `pending` rows to `submitting` (`FOR UPDATE SKIP LOCKED`, so two runs
   never take the same row). Rows stuck in `submitting` for more than 15 minutes go back to `pending`.
2. Hashes already on-chain are settled without a transaction: `anchored` if the `ownerRef` matches, otherwise
   `duplicate`.
3. The rest are sent in one `registerBatch` transaction. On a send error the rows return to `pending` with an error code
   (`INSUFFICIENT_FUNDS`, `NONCE_CONFLICT`, `RPC_ERROR`, `UNKNOWN`) and are retried next run.
4. After the receipt, each row is read back from the chain and marked `anchored` or `duplicate`.

When two accounts queue the same hash in one batch, the one that was queued first wins, because the batch is ordered
by `created_at`.

## Certificates

`web/lib/certificate.ts` builds the PDF in the browser with pdf-lib: title, owner name, UTC (and WIB) time, fingerprint,
network, contract, transaction, block, and a QR code to `/verify?hash=…`. Nothing is uploaded to generate it.

## Trust model

- **To verify a record you trust only the chain.** `/verify` reads the contract directly; anyone can do the same with
  any SHA-256 tool and a block explorer.
- **The relayer can delay but not forge.** It can only add new hashes; it cannot change or delete an existing record,
  and the contract has no upgrade path.
- **Supabase holds the queue and titles**, not the proof. Losing it loses the convenience list, not the records.
