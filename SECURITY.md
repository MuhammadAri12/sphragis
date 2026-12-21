# Security

## Reporting a vulnerability

Please **do not open a public issue** for security problems. Use GitHub's private
[security advisory form](../../security/advisories/new) on this repository instead. Include what you found, how to
reproduce it, and what an attacker could do with it.

You will get a reply within a few days. Once a fix is out, you are welcome to be credited in the advisory.

## What is in scope

- The `KaryaRegistry` contract: overwriting or deleting a record, recording without permission through
  `registerBatch`, or anything that breaks "first record wins".
- The web app: reading or changing another user's works, abusing `/api/works` or `/api/cron/anchor`, open redirects in
  sign-in, or leaking secrets to the browser.
- The relayer: making it sign something other than a batch of queued fingerprints, or draining its wallet.

Out of scope: rate limits of third-party providers (Supabase email, public RPCs), and findings that need a compromised
device or a stolen session.

## How secrets are kept out of the repo

- `.env`, `.env.*` (except `.env.example`), and key files are listed in `.gitignore`.
- `.githooks/` blocks commits and pushes that add `.env` files, private keys, Supabase secret keys, GitHub tokens, or
  lines such as `PRIVATE_KEY=…`. Turn it on once per clone:

  ```sh
  git config core.hooksPath .githooks
  ```

- Server secrets never use the `NEXT_PUBLIC_` prefix, so Next.js never sends them to the browser.
- Dependabot alerts and automatic security updates are enabled for this repository.

## If a secret leaks

Treat any key that reached GitHub as compromised, even if you delete the commit.

1. **Rotate it first**: move funds out of and replace a leaked wallet (redeploying the contract with a new
   `RELAYER_ADDRESS`, or granting the new relayer the role and revoking the old one), regenerate Supabase keys, or
   reissue the token.
2. Then remove it from history and force-push, and ask collaborators to re-clone.
