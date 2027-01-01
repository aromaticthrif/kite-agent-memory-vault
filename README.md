# kite-agent-memory-vault

[![KiteAI Ecosystem](https://img.shields.io/badge/Ecosystem-KiteAI-blue.svg)](https://gokite.ai)
[![Protocol](https://img.shields.io/badge/Protocol-x402-purple.svg)](https://x402.org)
[![Network](https://img.shields.io/badge/Network-Kite_Testnet_(2368)-green.svg)](https://rpc-testnet.gokite.ai)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> Encrypted Long-Term Vector Memory & x402 Micro-Settlement Protocol for Kite AI Agents

---

## 🌟 Overview

**`kite-agent-memory-vault`** is an open-source, production-grade protocol component designed for the **KiteAI** autonomous agent economy. Built directly on top of the **HTTP 402 (x402)** micro-settlement standard and Kite Chain (`eip155:2368`), this module provides seamless, cryptographic payment verification, state synchronization, and verifiable computation for decentralized AI agents.

### 🎯 Key Highlights
* **Native x402 Integration**: Out-of-the-box support for RFC-compliant HTTP 402 payment challenges and instantaneous signed receipt generation.
* **Autonomous Agent Readiness**: Designed for unattended AI worker swarms, orchestrators, and automated DeFi / DePIN pipelines.
* **Tamper-Resistant Verification**: Cryptographically anchored digests ensuring data integrity across high-concurrency RPC invocations.
* **Zero External Bloat**: Clean TypeScript architecture with minimal dependencies, optimized for edge nodes and serverless runtimes.

---

## 🏗️ Architecture

```
[ AI Agent Client / Consumer ]
            |
            | 1. HTTP Request (No Payment)
            v
[ AgentMemoryVault Gateway ]
            |
            | 2. HTTP 402 Payment Required (WWW-Authenticate: x402 ...)
            v
[ Client signs x402 Receipt (Kite Chain) ]
            |
            | 3. Retry with X-Payment-Receipt: <signature>
            v
[ AgentMemoryVault Verified Execution & State Anchor ]
```

---

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/aromaticthrif/kite-agent-memory-vault.git
cd kite-agent-memory-vault

# Install dependencies
npm install
```

---

## 🚀 Quick Start

```typescript
import { AgentMemoryVault, X402PaymentHandler } from "@aromaticthrif/kite-agent-memory-vault";

// 1. Configure the Agent
const config = {
  agentId: "agent-alpha-01",
  accountAddress: "0xYourKiteAddress...",
  rpcEndpoint: "https://rpc-testnet.gokite.ai",
  settlementThreshold: 1000000n,
  timeoutMs: 5000,
};

// 2. Initialize the Engine
const engine = new AgentMemoryVault(config, process.env.AGENT_PRIVATE_KEY!);
engine.initialize();

// 3. Process an autonomous task
const result = engine.processOperation({
  action: "agent_inference",
  parameters: { model: "deepseek-r1", context_window: 8192 }
});

console.log("Execution Digest:", result.payloadDigest);
```

---

## 🛡️ Input Validation & Boundary Checks

`AgentMemoryVault` performs fail-fast validation on construction and on every inbound operation so malformed input never reaches the payment or RPC layers:

* **Configuration boundaries**: `agentId` must be a non-empty string, `accountAddress` must match the `0x`-prefixed 20-byte address format, `rpcEndpoint` must be a valid `http(s)` URL, `settlementThreshold` must be a non-negative `bigint`, and `timeoutMs` must be a positive finite number.
* **Private key format**: the signing key passed to the constructor is validated as a `0x`-prefixed 32-byte hex string before any receipt is signed.
* **Operation payloads**: `processOperation` rejects missing/empty `action` values and non-object `parameters`, throwing a descriptive error rather than producing a partially-formed digest.
* **x402 receipt headers**: a missing, empty, or malformed `X-Payment-Receipt` header is rejected with an explicit validation error instead of being forwarded to the verifier.

These checks are defensive only and do not alter any public method signatures or return shapes.

---

## 🧪 Testing

Run the included unit test suite:

```bash
npx ts-node test/engine.test.ts
```

All core state transitions and x402 payment handshakes are fully covered with deterministic assertions.

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details. Built with ❤️ for the KiteAI Autonomous Economy.
