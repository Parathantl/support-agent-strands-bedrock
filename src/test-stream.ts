/**
 * Test streaming responses with the tool-call safety monitor.
 * Run: npm run stream
 */
import { billingAgent } from './agents/billing.js'
import { resetBillingSession } from './tools/billing-tools.js'
import { invokeWithSafeguards } from './monitor.js'

console.log('Testing streaming with safety monitor...\n')

// This is the scenario that caused the infinite refund loop.
// With the monitor, it should stop after maxToolCalls even
// if the agent wants to keep going.
resetBillingSession()

const result = await invokeWithSafeguards(
  billingAgent,
  'I was charged twice for my subscription. Invoice INV-1234. Please refund both charges.',
  { maxToolCalls: 3, label: 'Billing Agent' }
)

console.log(`\n📊 Stream result: ${result.toolCallCount} tool calls`)
console.log(`   Text length: ${result.fullText.length} chars`)
console.log('\n✅ Streaming test complete.')
