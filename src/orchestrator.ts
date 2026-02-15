import { triageAgent } from './agents/triage.js'
import { billingAgent } from './agents/billing.js'
import { technicalAgent } from './agents/technical.js'
import { accountAgent } from './agents/account.js'
import { resetBillingSession } from './tools/billing-tools.js'
import {
  getLastClassification,
  resetClassification,
  type TriageResult,
} from './tools/classify-ticket.js'

// ── Types ────────────────────────────────────────────────────────

const specialistAgents = {
  billing: billingAgent,
  technical: technicalAgent,
  account: accountAgent,
} as const

type SpecialistCategory = keyof typeof specialistAgents

interface SupportResult {
  escalated: boolean
  category?: string
  triage?: TriageResult
  triageMessage?: string
  specialistMessage?: string
  reason?: string
}

// ── Orchestrator ─────────────────────────────────────────────────

/**
 * Main entry point: triage → route → specialist → respond.
 *
 * Key design decision: the Strands TS SDK returns an agentResult with
 * only the final assistant message — tool use/result blocks are NOT
 * exposed in the response object. So we capture classification data
 * via a side-channel (the tool callback stores it in a module-level
 * variable, and we read it here after invocation).
 *
 * This is actually a common pattern in agentic systems: tools produce
 * side effects, and orchestration reads from those side effects rather
 * than parsing the LLM's response.
 */
export async function handleSupportRequest(
  customerMessage: string
): Promise<SupportResult> {
  // Reset per-session state
  resetBillingSession()
  resetClassification()

  // ── Stage 1: Triage ──────────────────────────────────────────
  console.log('\n🔵 STAGE 1: Triage')
  console.log('─'.repeat(40))

  const triageResponse = await triageAgent.invoke(customerMessage)
  const triageMessage = getAssistantText(triageResponse)

  // Read classification from the side-channel
  const triageData = getLastClassification()

  if (!triageData) {
    console.log('⚠️  Triage failed to classify. Escalating to human.')
    return { escalated: true, reason: 'Triage classification failed' }
  }

  console.log(`\n🟡 Triage result: ${triageData.category} / ${triageData.urgency}`)

  // ── Stage 2: Route ───────────────────────────────────────────
  if (triageData.category === 'escalate') {
    console.log('\n🔴 Direct escalation to human team')
    return {
      escalated: true,
      reason: triageData.summary,
      triage: triageData,
      triageMessage,
    }
  }

  // ── Stage 3: Specialist ──────────────────────────────────────
  const category = triageData.category as SpecialistCategory
  const specialist = specialistAgents[category]

  console.log(`\n🟢 STAGE 2: Routing to ${category} specialist`)
  console.log('─'.repeat(40))

  // Context forwarding — fixes the "specialist re-greeting" problem.
  const specialistPrompt = `
You are picking up a conversation already in progress. The customer has already been
greeted and their issue has been classified. DO NOT re-introduce yourself or ask them
to repeat their problem. Start by confirming what you understand and taking action.

ORIGINAL CUSTOMER MESSAGE:
"${customerMessage}"

TRIAGE CLASSIFICATION:
${JSON.stringify(triageData, null, 2)}

TRIAGE AGENT'S RESPONSE TO CUSTOMER:
"${triageMessage}"

Now handle this customer's ${category} issue. Pick up where the triage agent left off.`

  const specialistResponse = await specialist.invoke(specialistPrompt)
  const specialistMessage = getAssistantText(specialistResponse)

  return {
    escalated: false,
    category,
    triage: triageData,
    triageMessage,
    specialistMessage,
  }
}

// ── Helpers ──────────────────────────────────────────────────────

/**
 * Extract the final assistant text from an agentResult.
 *
 * SDK response shape (discovered from testing):
 * {
 *   type: "agentResult",
 *   stopReason: "endTurn",
 *   lastMessage: {
 *     type: "message",
 *     role: "assistant",
 *     content: [{ type: "textBlock", text: "..." }]
 *   }
 * }
 */
function getAssistantText(response: any): string {
  // Direct string accessor
  if (typeof response.lastMessage === 'string') return response.lastMessage

  // SDK shape: lastMessage is an object with content array
  const lastMsg = response.lastMessage
  if (lastMsg && Array.isArray(lastMsg.content)) {
    const texts = lastMsg.content
      .filter((b: any) => b.type === 'textBlock' || b.type === 'text')
      .map((b: any) => b.text)
    if (texts.length) return texts.join('\n')
  }

  // Fallback: try .messages array
  const messages = response.messages ?? []
  for (let i = messages.length - 1; i >= 0; i--) {
    const msg = messages[i]
    if (msg.role !== 'assistant') continue
    if (typeof msg.content === 'string') return msg.content
    if (Array.isArray(msg.content)) {
      const texts = msg.content
        .filter((b: any) => b.type === 'textBlock' || b.type === 'text')
        .map((b: any) => b.text)
      if (texts.length) return texts.join('\n')
    }
  }

  return ''
}