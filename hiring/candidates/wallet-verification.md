# Wallet ownership verification design

## Goal

Verify that the client actually controls a submitted `walletAddress` before treating that address as authenticated identity.

## Proposed flow

1. The client asks the server for a one-time nonce for a wallet address.
2. The server generates a random nonce, stores it server-side with the wallet address, and returns a message to sign.
3. The client signs that exact message with the wallet connected in the browser.
4. The client sends `{ walletAddress, nonce, signature }` back to the server.
5. The server reconstructs the expected message, recovers the signer from the signature, and compares the recovered address to `walletAddress`.
6. If they match, the server marks the wallet as verified (or issues the normal session/JWT for that wallet-backed account).
7. The server invalidates the nonce immediately after successful verification.

## Where to add this in this codebase

### Server

The cleanest place is alongside the existing auth flow:

- `routes/api/auth.js`
  - Add `GET /api/wallet/nonce` (or `POST /api/wallet/nonce`) to issue a nonce.
  - Add `POST /api/wallet/verify` to verify the signature and return a JWT.
- `controllers/auth.js`
  - Add controller methods such as `getWalletNonce` and `verifyWalletSignature`.

If wallet ownership should be persisted per user, extend the user record with fields such as:

- `models/User.js`
  - `walletAddress`
  - `walletVerifiedAt`

Because this repo currently uses `mockDataStore` for auth instead of MongoDB in the active controller path, the first implementation could store nonces in the mock store or an in-memory map, and later move them into the DB-backed `User` model.

### Client

Hook the UI into the current auth flow here:

- `client/src/hooks/useAuth.js`
  - Add methods like `requestWalletNonce(walletAddress)` and `loginWithWallet(walletAddress)`.
- `client/src/pages/Login.js`
  - Add a “Sign in with wallet” button.
- `client/src/pages/Register.js`
  - Optionally add “Register with wallet” or “Link wallet”.

## Suggested message format

Use a structured, human-readable message that includes the site/app name and nonce, for example:

```text
Texas Holdem Online wants to verify your wallet.
Wallet: 0x1234...abcd
Nonce: 7f4d8d0c-8c9e-4f4c-a1d2-1f02d7b1e999
Purpose: Sign in
```

This makes signing intent clearer to the user and gives the server deterministic text to verify.

## Security consideration

### Prevent nonce replay

The main risk is replay: if an attacker obtains a previously valid signature, they may be able to reuse it.

To reduce that risk:

- Generate a fresh random nonce per login attempt.
- Store it server-side.
- Expire it quickly.
- Mark it as used immediately after successful verification.
- Bind the nonce to the specific wallet address and expected action (`sign-in`, `link-wallet`, etc.).

## Notes for implementation

- Address comparison should be case-insensitive after normalization.
- The server should verify the exact message bytes the client signed.
- Prefer a standard wallet-signature verification library rather than handwritten crypto logic.
- After verification, return the same JWT shape already used by `POST /api/auth` so the frontend can reuse the existing session handling in `useAuth.js`.
