import {
  BedrockRuntimeClient,
  BedrockRuntimeClientConfig,
} from '@aws-sdk/client-bedrock-runtime';

/**
 * Bedrock configuration
 */
export interface BedrockConfig {
  region: string;
  modelId: string;
}

/**
 * Get Bedrock configuration from environment
 */
export const getBedrockConfig = (): BedrockConfig => {
  const region = process.env.AWS_REGION || 'us-east-1';
  const modelId =
    process.env.BEDROCK_MODEL_ID ||
    'anthropic.claude-3-5-haiku-20241022-v1:0';

  return { region, modelId };
};

/**
 * Create Bedrock Runtime Client
 */
export const createBedrockClient = (): BedrockRuntimeClient => {
  const config = getBedrockConfig();

  const clientConfig: BedrockRuntimeClientConfig = {
    region: config.region,
  };

  // AWS credentials are automatically loaded from environment variables
  // AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY

  return new BedrockRuntimeClient(clientConfig);
};
