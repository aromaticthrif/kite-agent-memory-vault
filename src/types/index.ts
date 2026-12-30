/**
 * Core Type Definitions for kite-agent-memory-vault
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

/**
 * Payment requirement advertised by a payee for an x402-protected resource.
 *
 * The `scheme` is always `"x402"`. `chainId` must match the selected
 * `network` (2368 for `kite-testnet`) so clients can validate the settlement
 * target before signing. `amount` is denominated in the smallest unit of
 * `tokenAddress` (typically wei for native tokens) and is represented as a
 * `bigint` to avoid precision loss. `expiry` is a Unix timestamp in seconds;
 * requirements at or after this timestamp should be rejected.
 *
 * Clients should verify that `payee` matches the expected recipient and that
 * `nonce` has not been reused before authorizing payment. The `network` and
 * `chainId` fields are intentionally redundant so callers can reject
 * mismatched or spoofed requirements without performing an RPC lookup.
 */
export interface X402PaymentRequirement {
  scheme: "x402";
  network: "kite-testnet" | "kite-mainnet";
  chainId: number; // 2368 for Kite Testnet
  payee: string;
  amount: bigint;
  tokenAddress: string;
  nonce: string;
  expiry: number;
}

/**
 * Proof of settlement returned after a successful x402 payment.
 *
 * `receiptId` uniquely identifies the receipt, while `signature` is the
 * payer-authorized signature over the receipt payload. `amount` uses the same
 * smallest-unit `bigint` representation as the originating requirement.
 * `timestamp` is the receipt creation time in Unix seconds, and `blockNumber`
 * is populated once the settlement transaction is observed on-chain.
 *
 * Consumers should treat a receipt without `blockNumber` as pending on-chain
 * confirmation and verify `payer`, `payee`, and `amount` against the original
 * requirement before marking an execution as verified.
 */
export interface X402Receipt {
  receiptId: string;
  payer: string;
  payee: string;
  amount: bigint;
  signature: string;
  timestamp: number;
  blockNumber?: number;
}

/**
 * Runtime configuration for a Kite AI agent using the memory vault.
 *
 * `settlementThreshold` is the minimum accumulated amount (in smallest token
 * units) that triggers an on-chain settlement attempt. `timeoutMs` bounds the
 * duration of RPC and settlement operations, expressed in milliseconds.
 *
 * `agentId` identifies the agent in audit records, while `accountAddress` is
 * the address used to sign settlements. `rpcEndpoint` must target the same
 * network referenced by the payment requirements the agent accepts.
 */
export interface AgentConfig {
  agentId: string;
  accountAddress: string;
  rpcEndpoint: string;
  settlementThreshold: bigint;
  timeoutMs: number;
}

/**
 * Audit record for a single agent execution.
 *
 * `status` tracks the verification lifecycle: `PENDING` while awaiting
 * settlement confirmation, `VERIFIED` once a valid receipt is attached, and
 * `FAILED` if verification or settlement did not succeed. `timestamp` is the
 * record creation time in Unix seconds, and `payloadDigest` is the digest of
 * the executed payload used for integrity checks. `receipt` is present only
 * after a successful x402 settlement.
 *
 * Transitions are expected to be monotonic: `PENDING` may become `VERIFIED`
 * or `FAILED`, but terminal states should not revert. Records in `VERIFIED`
 * state should always carry a `receipt` whose `payloadDigest`-linked execution
 * was settled successfully.
 */
export interface ExecutionRecord {
  id: string;
  status: "PENDING" | "VERIFIED" | "FAILED";
  timestamp: number;
  payloadDigest: string;
  receipt?: X402Receipt;
}
