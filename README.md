# Strands Support Agent — Multi-Agent Customer Support System

Multi-agent customer support system built with [Strands Agents TypeScript SDK](https://github.com/strands-agents/sdk-typescript) and Amazon Bedrock.

Automatically triages incoming tickets, routes to specialist agents (billing, technical, account), and escalates to humans when needed.

## Architecture

```
Customer Message
       │
       ▼
  ┌──────────┐
  │  Triage  │ ← classify_ticket (Zod-validated)
  │  Agent   │
  └────┬─────┘
       │ category
       ▼
   ┌────────┐     ┌──────────────┐
   │ Router │────▶│   Billing    │ ← lookup_invoice, issue_refund, escalate
   │        │     │   Agent      │
   │        │     ├──────────────┤
   │        │────▶│  Technical   │ ← check_service_status, lookup_error_logs
   │        │     │   Agent      │
   │        │     ├──────────────┤
   │        │────▶│   Account    │ ← lookup_account, update_plan
   │        │     │   Agent      │
   │        │     └──────────────┘
   │        │
   │        │────▶ Human Escalation (category === 'escalate')
   └────────┘
```

## Prerequisites

- **Node.js 20+** (for top-level await and ES modules)
- **AWS credentials** configured (`aws configure` or env vars)
- **Claude Sonnet** model access enabled in your Bedrock region
- Region defaults to `us-west-2` — override with `AWS_REGION` env var

## Setup

```bash
npm install
```

## Running the Tests

Run each test independently to verify each layer:

```bash
# 1. Triage agent only — does classification work correctly?
npm run triage

# 2. Billing agent only — does refund flow work? Does the loop guard hold?
npm run billing

# 3. Full pipeline — triage → route → specialist for 4 different scenarios
npm run full

# 4. Streaming with safety monitor — watch the agent think in real-time
npm run stream
```

## What to Document for Your Blog Post

As you run each test, take notes on:

### npm run triage
- [ ] Does the vague message ("Hey, I have a problem with my account") get classified without follow-up questions?
- [ ] Does the agent respond in exactly one sentence?
- [ ] What categories/urgencies did it choose? Were any surprising?
- [ ] Did the Zod enums catch any invalid outputs?

### npm run billing
- [ ] Does the refund request succeed on first try?
- [ ] Does the session guard prevent a second refund?
- [ ] Does the legal threat escalate immediately?
- [ ] How many tool calls did each scenario use?

### npm run full
- [ ] Does context transfer work? (Specialist shouldn't re-greet)
- [ ] Does the escalation case skip the specialist entirely?
- [ ] How long does end-to-end take? (triage + specialist)
- [ ] Any surprising routing decisions?

### npm run stream
- [ ] Can you see tool calls happening in real-time?
- [ ] Does the safety limit actually stop the agent?
- [ ] What does the streaming output look like? (screenshot this!)

### Things that will probably break
- The `extractTriageResult` function parses tool results from the SDK's message structure. If the shape doesn't match, it logs a debug message. Note what the actual structure looks like and we'll fix both the code and the blog post.
- The streaming event types (`modelContentBlockStartEvent`, etc.) are from the Bedrock Converse Stream API. If Strands wraps them differently, note the actual event types.
- Tool callback return values — does the agent actually read the `note: "Do NOT issue additional refunds"` signal?

## Project Structure

```
src/
├── model.ts              # Shared Bedrock model config
├── orchestrator.ts       # Triage → Route → Specialist pipeline
├── monitor.ts            # Streaming safety monitor
├── agents/
│   ├── triage.ts         # Classification agent (SOP prompt)
│   ├── billing.ts        # Billing specialist
│   ├── technical.ts      # Technical specialist
│   └── account.ts        # Account specialist
├── tools/
│   ├── classify-ticket.ts
│   ├── billing-tools.ts
│   ├── technical-tools.ts
│   └── account-tools.ts
└── test-*.ts             # Test scripts
```

## Key Design Decisions

1. **SOP prompts over role prompts** — "Follow this 4-step procedure" beats "You are a helpful assistant"
2. **Defense in depth for safety** — Prompt rules (soft) + Zod validation (medium) + streaming monitor (hard)
3. **Manual orchestration** — TypeScript SDK doesn't have GraphBuilder yet, so routing is explicit
4. **Context forwarding** — Specialist prompt includes original message + triage data + triage response
5. **Session-scoped guards** — `refundIssuedThisSession` flag prevents infinite refund loops at the tool level
