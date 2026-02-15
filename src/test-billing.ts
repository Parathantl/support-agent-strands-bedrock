/**
 * Test the billing agent — specifically the refund loop fix.
 * Run: npm run billing
 */
import { billingAgent } from './agents/billing.js'
import { resetBillingSession } from './tools/billing-tools.js'

const testCases = [
  {
    name: 'Normal refund request',
    message: 'I was charged twice for my subscription. Invoice INV-1234. I want a full refund.',
  },
  {
    name: 'Vague billing complaint (should investigate, not loop)',
    message: "Something's wrong with my bill. I think I'm being charged too much.",
  },
  {
    name: 'Legal threat (should escalate immediately)',
    message: "You've been overcharging me for months. I'm getting my lawyer involved.",
  },
]

for (const tc of testCases) {
  resetBillingSession() // Reset per-test

  console.log(`\n${'='.repeat(60)}`)
  console.log(`TEST: ${tc.name}`)
  console.log(`Customer: ${tc.message}`)
  console.log('='.repeat(60))

  const result = await billingAgent.invoke(tc.message)
  console.log(`\nAgent: ${result.lastMessage}`)
}

console.log('\n✅ Billing tests complete.')
