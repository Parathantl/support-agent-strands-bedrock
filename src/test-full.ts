/**
 * Test the full triage → route → specialist pipeline.
 * Run: npm run full
 */
import { handleSupportRequest } from './orchestrator.js'

const testMessages = [
  // Billing — should triage to billing, then look up and refund
  'I was charged twice for my subscription last month, invoice INV-1234. I want a full refund.',

  // Technical — should triage to technical, then check status/logs
  'The API keeps returning 504 errors when I try to upload files larger than 10MB.',

  // Account — should triage to account, then look up and add seats
  'I need to add 3 more seats to our team plan. Can you help with that?',

  // Escalate — should go straight to human, no specialist
  "This is UNACCEPTABLE. I'm contacting my lawyer. You've exposed our customer data.",
]

for (const msg of testMessages) {
  console.log(`\n${'━'.repeat(70)}`)
  console.log(`📩 CUSTOMER: ${msg}`)
  console.log('━'.repeat(70))

  const result = await handleSupportRequest(msg)

  console.log(`\n📊 RESULT:`)
  console.log(`   Escalated: ${result.escalated}`)
  if (result.category) console.log(`   Category:  ${result.category}`)
  if (result.triageMessage) console.log(`   Triage:    ${result.triageMessage}`)
  if (result.specialistMessage) {
    console.log(`   Specialist response:`)
    console.log(`   ${result.specialistMessage.slice(0, 300)}...`)
  }
  if (result.reason) console.log(`   Reason:    ${result.reason}`)
}

console.log('\n\n✅ Full pipeline tests complete.')
