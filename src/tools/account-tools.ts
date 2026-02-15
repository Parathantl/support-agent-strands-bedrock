import { tool } from '@strands-agents/sdk'
import { z } from 'zod'

export const lookupAccount = tool({
  name: 'lookup_account',
  description: 'Look up account details by email or account ID.',
  inputSchema: z.object({
    identifier: z.string().describe('Customer email or account ID'),
  }),
  callback: (input) => {
    console.log(`   🔍 Looking up account: ${input.identifier}`)
    return JSON.stringify({
      accountId: 'ACCT-5678',
      email: 'customer@example.com',
      plan: 'Pro',
      seats: 5,
      maxSeats: 10,
      status: 'active',
      created: '2025-06-01',
    })
  },
})

export const updatePlan = tool({
  name: 'update_plan',
  description: 'Update account plan or seat count. Use after looking up the account.',
  inputSchema: z.object({
    accountId: z.string().describe('Account ID from lookup_account'),
    action: z.enum(['add_seats', 'remove_seats', 'upgrade', 'downgrade']).describe('What to change'),
    value: z.number().optional().describe('Number of seats to add/remove (for seat changes)'),
  }),
  callback: (input) => {
    console.log(`   ✏️ Account update: ${input.action} ${input.value ?? ''} on ${input.accountId}`)
    return JSON.stringify({
      success: true,
      accountId: input.accountId,
      action: input.action,
      newSeatCount: input.action === 'add_seats' ? 5 + (input.value ?? 0) : 5,
      note: 'Change applied. Customer will see it on next billing cycle.',
    })
  },
})

export const escalateToHumanAccount = tool({
  name: 'escalate_to_human',
  description: 'Transfer to a human agent for account issues outside your authority.',
  inputSchema: z.object({
    reason: z.string().describe('Why this needs human attention'),
    department: z.enum(['account_manager', 'senior_support']).describe('Target team'),
  }),
  callback: (input) => {
    console.log(`\n   🚨 ESCALATION → ${input.department}: ${input.reason}`)
    return JSON.stringify({ escalated: true, department: input.department, estimatedWait: '~5 minutes' })
  },
})
