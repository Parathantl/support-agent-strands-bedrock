import { Agent } from '@strands-agents/sdk'

/**
 * Invoke an agent with streaming output and a hard tool-call safety limit.
 *
 * This is the "defense in depth" layer — even if the system prompt says
 * "max 3 tool calls", this will hard-break the loop if exceeded.
 *
 * The event types come from the Bedrock Converse Stream API, which
 * Strands wraps as an AsyncGenerator of discriminated union events.
 */
export async function invokeWithSafeguards(
  agent: Agent,
  prompt: string,
  options: { maxToolCalls?: number; label?: string } = {}
) {
  const { maxToolCalls = 5, label = 'Agent' } = options
  let toolCallCount = 0
  let fullText = ''

  console.log(`\n💬 [${label}] Streaming response...\n`)

  try {
    for await (const event of agent.stream(prompt)) {
      const e = event as any // SDK types may be loose in preview

      // Count tool invocations
      if (e.type === 'modelContentBlockStartEvent' && e.start?.type === 'toolUseStart') {
        toolCallCount++
        console.log(`\n   🔧 Tool call #${toolCallCount}: ${e.start.name}`)

        if (toolCallCount > maxToolCalls) {
          console.log(`\n   🛑 Safety limit: exceeded ${maxToolCalls} tool calls. Stopping.`)
          break
        }
      }

      // Stream text output
      if (e.type === 'modelContentBlockDeltaEvent' && e.delta?.type === 'textDelta') {
        process.stdout.write(e.delta.text)
        fullText += e.delta.text
      }
    }
  } catch (err) {
    console.error(`\n❌ [${label}] Stream error:`, err)
  }

  console.log('\n')
  return { toolCallCount, fullText }
}
