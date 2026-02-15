import { BedrockModel } from '@strands-agents/sdk'

/**
 * Shared Bedrock model config.
 * Change the region/model here and every agent picks it up.
 *
 * Prerequisites:
 *  - AWS credentials configured (aws configure or env vars)
 *  - Claude Sonnet model access enabled in your region
 */
export const model = new BedrockModel({
  region: process.env.AWS_REGION ?? 'us-west-2',
  modelId: 'us.anthropic.claude-sonnet-4-20250514-v1:0',
})
