import { tool } from '@strands-agents/sdk'
import { z } from 'zod'

// ── Side-channel for orchestrator ────────────────────────────────
// The Strands TS SDK doesn't expose tool results in the response object.
// The callback runs (you can see it log), but agentResult only contains
// the final assistant message. So we store the classification here
// and the orchestrator reads it after invocation.

export interface TriageResult {
  category: 'billing' | 'technical' | 'account' | 'escalate'
  urgency: 'low' | 'medium' | 'high' | 'critical'
  sentiment: 'positive' | 'neutral' | 'frustrated' | 'angry'
  summary: string
}

let lastClassification: TriageResult | null = null

export function getLastClassification(): TriageResult | null {
  return lastClassification
}

export function resetClassification(): void {
  lastClassification = null
}

// ── Tool ─────────────────────────────────────────────────────────

export const classifyTicket = tool({
  name: 'classify_ticket',
  description: `Classify a customer support ticket into a category and extract metadata.
    Use this tool ONCE after reading the customer's message.
    Categories:
      billing  — payments, invoices, charges, refunds
      technical — bugs, errors, integration issues, API problems
      account  — login, permissions, plan changes, cancellations
      escalate — angry customer, legal threats, data breach, safety`,
  inputSchema: z.object({
    category: z.enum(['billing', 'technical', 'account', 'escalate'])
      .describe('The primary support category'),
    urgency: z.enum(['low', 'medium', 'high', 'critical'])
      .describe('How urgently this needs attention'),
    sentiment: z.enum(['positive', 'neutral', 'frustrated', 'angry'])
      .describe('The customer emotional state'),
    summary: z.string().max(100)
      .describe('One-line summary of the issue'),
  }),
  callback: (input) => {
    // Store for orchestrator to read
    lastClassification = {
      category: input.category,
      urgency: input.urgency,
      sentiment: input.sentiment,
      summary: input.summary,
    }

    console.log(`\n📋 Ticket classified:`)
    console.log(`   Category:  ${input.category}`)
    console.log(`   Urgency:   ${input.urgency}`)
    console.log(`   Sentiment: ${input.sentiment}`)
    console.log(`   Summary:   ${input.summary}`)

    return JSON.stringify({
      classified: true,
      ...input,
      timestamp: new Date().toISOString(),
    })
  },
})