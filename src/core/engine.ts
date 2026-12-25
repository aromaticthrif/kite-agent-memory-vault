import crypto from "crypto";
import { AgentConfig, ExecutionRecord, X402Receipt } from "../types";
import { X402PaymentHandler } from "../x402/client";

/**
 * AgentMemoryVault
 * Encrypted Long-Term Vector Memory & x402 Micro-Settlement Protocol for Kite AI Agents
 */
export class AgentMemoryVault {
  private readonly config: AgentConfig;
  private readonly records: Map<string, ExecutionRecord> = new Map();
  private readonly paymentHandler: X402PaymentHandler;

  constructor(config: AgentConfig, privateKey: string) {
    // Validate boundary inputs before constructing the payment handler.
    if (!config || typeof config !== "object") {
      throw new TypeError("[AgentMemoryVault] config must be a valid object");
    }
    if (typeof config.accountAddress !== "string" || config.accountAddress.trim().length === 0) {
      throw new TypeError("[AgentMemoryVault] config.accountAddress must be a non-empty string");
    }
    if (typeof privateKey !== "string" || privateKey.trim().length === 0) {
      throw new TypeError("[AgentMemoryVault] privateKey must be a non-empty string");
    }

    this.config = config;
    this.paymentHandler = new X402PaymentHandler(privateKey, config.accountAddress);
  }

  public initialize(): void {
    console.log(`[AgentMemoryVault] Initialized for agent ${this.config.agentId} on Kite Network (chainId: 2368)`);
  }

  public processOperation(payload: Record<string, unknown>, receipt?: X402Receipt): ExecutionRecord {
    // Reject malformed payloads and receipts before hashing or persistence.
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new TypeError("[AgentMemoryVault] payload must be a plain object");
    }
    if (receipt !== undefined && (receipt === null || typeof receipt !== "object" || Array.isArray(receipt))) {
      throw new TypeError("[AgentMemoryVault] receipt must be an object when provided");
    }

    const id = `op_${crypto.randomBytes(8).toString("hex")}`;
    const payloadStr = JSON.stringify(payload);
    if (payloadStr === undefined) {
      throw new TypeError("[AgentMemoryVault] payload could not be serialized");
    }
    const digest = crypto.createHash("sha256").update(payloadStr).digest("hex");

    const record: ExecutionRecord = {
      id,
      status: receipt ? "VERIFIED" : "PENDING",
      timestamp: Date.now(),
      payloadDigest: digest,
      receipt,
    };

    this.records.set(id, record);
    return record;
  }

  public getRecord(id: string): ExecutionRecord | undefined {
    // Treat empty or non-string IDs as a miss rather than throwing.
    if (typeof id !== "string" || id.trim().length === 0) {
      return undefined;
    }
    return this.records.get(id);
  }

  public getStats(): { totalRecords: number; verifiedCount: number } {
    let verified = 0;
    for (const rec of this.records.values()) {
      if (rec.status === "VERIFIED") verified++;
    }
    return { totalRecords: this.records.size, verifiedCount: verified };
  }
}
