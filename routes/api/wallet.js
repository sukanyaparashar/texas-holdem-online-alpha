/**
 * POST /api/auth/wallet/verify
 *
 * Stub for wallet ownership verification.
 *
 * See: hiring/candidates/wallet-verification.md
 */
const express = require("express");
const router = express.Router();

router.post("/verify", async (req, res) => {
  return res.status(501).json({
    message: "Not implemented; see hiring/candidates/wallet-verification.md",
  });
});

module.exports = router;
