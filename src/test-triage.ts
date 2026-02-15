/**
 * Test the triage agent in isolation.
 * Run: npm run triage
 */
import { triageAgent } from './agents/triage.js'

const testMessages = [
  'I was charged twice for my subscription last month and I want a refund immediately.',
  'The API keeps returning 504 errors when I try to upload files larger than 10MB.',
  'I need to add 3 more seats to our team plan. Can you help with that?',
  "This is UNACCEPTABLE. I'm contacting my lawyer. You've exposed our customer data.",
  'Hey, I have a problem with my account', // Vague — tests the SOP fix
]

for (const msg of testMessages) {
  console.log(`\n${'='.repeat(60)}`)
  console.log(`Customer: ${msg}`)
  console.log('='.repeat(60))

  const result = await triageAgent.invoke(msg)
  console.log(`\nAgent: ${result.lastMessage}`)
}

console.log('\n✅ Triage tests complete.')
