import assert from "assert";
import { AgentMemoryVault } from "../src/core/engine";
import { X402PaymentHandler } from "../src/x402/client";
import { X402PaymentRequirement } from "../src/types";

/**
 * End-to-end test suite for kite-agent-memory-vault.
 *
 * Exercises the core flow in three steps:
 * 1. Unpaid operation processing via {@link AgentMemoryVault.processOperation}.
 * 2. x402 receipt generation and verification via {@link X402PaymentHandler}.
 * 3. Paid operation processing that transitions to a `VERIFIED` status, plus
 *    aggregate stats from {@link AgentMemoryVault.getStats}.
 */
function runTests() {
  console.log("Running test suite for kite-agent-memory-vault...");

  // Shared vault configuration used across all test cases.
  const config = {
    agentId: "test-agent-001",
    accountAddress: "0x1111111111111111111111111111111111111111",
    rpcEndpoint: "https://rpc-testnet.gokite.ai",
    settlementThreshold: 1000000n,
    timeoutMs: 5000,
  };

  const engine = new AgentMemoryVault(config, "mock-private-key-12345");
  engine.initialize();

  // Test 1: Operation processing
  // A freshly submitted operation should be PENDING and carry an `op_` prefixed id.
  const op = engine.processOperation({ action: "test_inference", query: "kite-protocol" });
  assert.strictEqual(op.status, "PENDING");
  assert.ok(op.id.startsWith("op_"));

  // Test 2: x402 receipt generation & verification
  // Build a payment requirement, generate a receipt from it, and confirm the
  // handler accepts the receipt as valid against the original requirement.
  const handler = new X402PaymentHandler("test-key", config.accountAddress);
  const requirement: X402PaymentRequirement = {
    scheme: "x402",
    network: "kite-testnet",
    chainId: 2368,
    payee: "0x2222222222222222222222222222222222222222",
    amount: 500000n,
    tokenAddress: "0x0000000000000000000000000000000000000000",
    nonce: "nonce-9988",
    expiry: Date.now() + 60000,
  };

  const receipt = handler.generateReceipt(requirement);
  assert.strictEqual(receipt.payer, config.accountAddress);
  assert.ok(handler.verifyReceipt(receipt, requirement));

  // Edge case: a receipt generated against an already-expired requirement must
  // not verify, guarding against replay of stale payment windows.
  const expiredRequirement: X402PaymentRequirement = {
    ...requirement,
    nonce: "nonce-expired",
    expiry: Date.now() - 1000,
  };
  const expiredReceipt = handler.generateReceipt(expiredRequirement);
  assert.strictEqual(
    handler.verifyReceipt(expiredReceipt, expiredRequirement),
    false,
    "expired requirement must not verify"
  );

  // Edge case: a receipt issued for a different nonce must not verify against
  // the original requirement, preventing cross-window receipt reuse.
  const mismatchedRequirement: X402PaymentRequirement = {
    ...requirement,
    nonce: "nonce-other",
  };
  const mismatchedReceipt = handler.generateReceipt(mismatchedRequirement);
  assert.strictEqual(
    handler.verifyReceipt(mismatchedReceipt, requirement),
    false,
    "receipt for a different nonce must not verify"
  );

  // Test 3: Verified operation processing
  // Supplying a valid receipt should mark the operation as VERIFIED and be
  // reflected in the vault's aggregate statistics.
  const verifiedOp = engine.processOperation({ action: "paid_execution" }, receipt);
  assert.strictEqual(verifiedOp.status, "VERIFIED");

  const stats = engine.getStats();
  assert.strictEqual(stats.totalRecords, 2);
  assert.strictEqual(stats.verifiedCount, 1);

  console.log("✅ All kite-agent-memory-vault test assertions passed successfully!");
}

runTests();
