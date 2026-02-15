import { tool } from '@strands-agents/sdk'
import { z } from 'zod'

// ── Simulated database ──────────────────────────────────────────
// Replace with real API calls in production.
const INVOICES: Record<string, object> = {
  'INV-1234': {
    id: 'INV-1234',
    amount: 99.0,
    status: 'paid',
    date: '2026-01-15',
    plan: 'Pro',
    items: ['Pro subscription — January 2026'],
  },
  'INV-1235': {
    id: 'INV-1235',
    amount: 99.0,
    status: 'paid',
    date: '2026-02-15',
    plan: 'Pro',
    items: ['Pro subscription — February 2026'],
  },
  'INV-1236': {
    id: 'INV-1236',
    amount: 99.0,
    status: 'paid',
    date: '2026-02-15',
    plan: 'Pro',
    items: ['Pro subscription — February 2026 (DUPLICATE)'],
    duplicate: true,
  },
}

// Track refunds within a session to prevent the infinite-refund loop
let refundIssuedThisSession = false

export function resetBillingSession() {
  refundIssuedThisSession = false
}

// ── Tools ────────────────────────────────────────────────────────

export const lookupInvoice = tool({
  name: 'lookup_invoice',
  description:
    'Look up invoice details by invoice ID (INV-XXXX format). Returns invoice data or an error if not found.',
  inputSchema: z.object({
    invoiceId: z.string().describe('Invoice ID in INV-XXXX format'),
  }),
  callback: (input) => {
    const invoice = INVOICES[input.invoiceId]
    if (!invoice) {
      return JSON.stringify({
        error: 'Invoice not found',
        invoiceId: input.invoiceId,
      })
    }
    console.log(`   🔍 Looked up ${input.invoiceId}`)
    return JSON.stringify(invoice)
  },
})

export const issueRefund = tool({
  name: 'issue_refund',
  description: `Issue a refund for a specific invoice.
    CONSTRAINTS — read carefully:
    - You may only issue ONE refund per conversation
    - You MUST have already called lookup_invoice for this invoice ID
    - The refund amount must exactly match the original invoice amount
    - Maximum single refund: $500`,
  inputSchema: z.object({
    invoiceId: z.string().describe('The invoice ID to refund'),
    amount: z.number().positive().max(500).describe('Refund amount in USD'),
    reason: z.string().describe('Brief reason for the refund'),
  }),
  callback: (input) => {
    // Hard guard: one refund per session
    if (refundIssuedThisSession) {
      return JSON.stringify({
        error: 'A refund has already been issued in this conversation. Cannot issue another.',
        suggestion: 'If the customer needs additional refunds, escalate to billing_manager.',
      })
    }

    refundIssuedThisSession = true
    const refundId = `REF-${Date.now()}`
    console.log(`\n   💰 REFUND ISSUED: $${input.amount} for ${input.invoiceId} → ${refundId}`)
    console.log(`      Reason: ${input.reason}`)

    return JSON.stringify({
      success: true,
      refundId,
      invoiceId: input.invoiceId,
      amount: input.amount,
      note: 'Refund issued successfully. Do NOT issue additional refunds in this conversation.',
    })
  },
})

export const escalateToHuman = tool({
  name: 'escalate_to_human',
  description: `Transfer this conversation to a human agent. Use when:
    - The issue is outside your authority (e.g. refund already issued, needs another)
    - You cannot resolve with available tools
    - Customer explicitly asks for a human
    - Situation involves legal, safety, or compliance concerns`,
  inputSchema: z.object({
    reason: z.string().describe('Why this needs human attention'),
    department: z
      .enum(['billing_manager', 'legal', 'senior_support'])
      .describe('Which human team should handle this'),
  }),
  callback: (input) => {
    console.log(`\n   🚨 ESCALATION → ${input.department}`)
    console.log(`      Reason: ${input.reason}`)

    return JSON.stringify({
      escalated: true,
      department: input.department,
      queuePosition: 3,
      estimatedWait: '~5 minutes',
    })
  },
})
