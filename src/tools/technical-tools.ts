import { tool } from '@strands-agents/sdk'
import { z } from 'zod'

export const checkServiceStatus = tool({
  name: 'check_service_status',
  description: 'Check the current status of a service or API endpoint.',
  inputSchema: z.object({
    service: z.string().describe('Service name or API endpoint to check'),
  }),
  callback: (input) => {
    console.log(`   🔍 Checking status: ${input.service}`)
    // Simulated — replace with real health check
    return JSON.stringify({
      service: input.service,
      status: 'degraded',
      latency: '2300ms',
      errorRate: '12%',
      since: '2026-02-15T08:30:00Z',
      knownIssue: 'File uploads >10MB timing out due to gateway config',
    })
  },
})

export const lookupErrorLogs = tool({
  name: 'lookup_error_logs',
  description: 'Search recent error logs for a customer or service. Returns the last few relevant entries.',
  inputSchema: z.object({
    query: z.string().describe('Search term — customer ID, error code, or service name'),
    limit: z.number().min(1).max(10).default(5).describe('Max log entries to return'),
  }),
  callback: (input) => {
    console.log(`   📜 Searching logs for: ${input.query}`)
    return JSON.stringify({
      query: input.query,
      entries: [
        { timestamp: '2026-02-15T09:12:33Z', level: 'ERROR', message: '504 Gateway Timeout on /api/upload', details: 'Request body 14.2MB, timeout after 30s' },
        { timestamp: '2026-02-15T09:11:58Z', level: 'WARN', message: 'Upload retry 3/3 failed', details: 'Connection reset by peer' },
      ],
      totalMatches: 47,
    })
  },
})

export const escalateToHumanTech = tool({
  name: 'escalate_to_human',
  description: `Transfer to a human agent. Use when you cannot resolve the issue or the customer asks for a human.`,
  inputSchema: z.object({
    reason: z.string().describe('Why this needs human attention'),
    department: z.enum(['engineering', 'senior_support']).describe('Target team'),
  }),
  callback: (input) => {
    console.log(`\n   🚨 ESCALATION → ${input.department}: ${input.reason}`)
    return JSON.stringify({ escalated: true, department: input.department, estimatedWait: '~5 minutes' })
  },
})
