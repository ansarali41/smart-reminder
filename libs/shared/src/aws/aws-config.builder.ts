import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * AWS configuration type for SDK clients
 */
export interface AwsClientConfig {
  region: string;
  credentials: {
    accessKeyId: string;
    secretAccessKey: string;
  };
  endpoint?: string;
}

/**
 * AWS Configuration Builder
 * Creates AWS SDK client config from environment variables
 * Supports both real AWS and LocalStack
 */
@Injectable()
export class AwsConfigBuilder {
  constructor(private readonly configService: ConfigService) {}

  /**
   * Get AWS region from environment
   */
  getRegion(): string {
    return this.configService.get<string>('AWS_REGION', 'us-east-1');
  }

  /**
   * Get AWS credentials from environment
   */
  getCredentials() {
    return {
      accessKeyId: this.configService.get<string>('AWS_ACCESS_KEY_ID', 'test'),
      secretAccessKey: this.configService.get<string>(
        'AWS_SECRET_ACCESS_KEY',
        'test',
      ),
    };
  }

  /**
   * Get AWS endpoint (only for LocalStack)
   * Returns undefined for real AWS
   */
  getEndpoint(): string | undefined {
    return this.configService.get<string>('AWS_ENDPOINT');
  }

  /**
   * Build AWS client configuration
   * Works for any AWS SDK v3 client (SQS, Scheduler, etc.)
   */
  buildClientConfig(): AwsClientConfig {
    const config: AwsClientConfig = {
      region: this.getRegion(),
      credentials: this.getCredentials(),
    };

    // Only add endpoint for LocalStack (not for real AWS)
    const endpoint = this.getEndpoint();
    if (endpoint) {
      config.endpoint = endpoint;
    }

    return config;
  }

  /**
   * Get SQS Queue URL from environment
   */
  getSqsQueueUrl(): string {
    return this.configService.get<string>(
      'SQS_QUEUE_URL',
      'http://localhost:4566/000000000000/smart-reminder-queue',
    );
  }

  /**
   * Get EventBridge Scheduler IAM Role ARN from environment
   */
  getSchedulerRoleArn(): string {
    return this.configService.get<string>(
      'AWS_ROLE_ARN',
      'arn:aws:iam::000000000000:role/scheduler-role',
    );
  }

  /**
   * Convert SQS Queue URL to ARN format
   * Required for EventBridge Scheduler target
   *
   * Examples:
   * - Real AWS: https://sqs.ap-south-1.amazonaws.com/273354652715/queue-name
   *   → arn:aws:sqs:ap-south-1:273354652715:queue-name
   *
   * - LocalStack: http://localhost:4566/000000000000/queue-name
   *   → arn:aws:sqs:us-east-1:000000000000:queue-name
   */
  convertSqsUrlToArn(queueUrl: string): string {
    // If already an ARN, return as-is
    if (queueUrl.startsWith('arn:')) {
      return queueUrl;
    }

    // Parse real AWS URL: https://sqs.REGION.amazonaws.com/ACCOUNT_ID/QUEUE_NAME
    const awsMatch = queueUrl.match(
      /https:\/\/sqs\.([^.]+)\.amazonaws\.com\/(\d+)\/(.+)/,
    );
    if (awsMatch) {
      const [, region, accountId, queueName] = awsMatch;
      return `arn:aws:sqs:${region}:${accountId}:${queueName}`;
    }

    // Parse LocalStack URL: http://localhost:4566/ACCOUNT_ID/QUEUE_NAME
    const localStackMatch = queueUrl.match(
      /http:\/\/localhost:4566\/(\d+)\/(.+)/,
    );
    if (localStackMatch) {
      const [, accountId, queueName] = localStackMatch;
      return `arn:aws:sqs:${this.getRegion()}:${accountId}:${queueName}`;
    }

    // Fallback: return as-is (should not happen with valid URLs)
    return queueUrl;
  }

  /**
   * Get SQS Queue ARN (converted from URL)
   */
  getSqsQueueArn(): string {
    return this.convertSqsUrlToArn(this.getSqsQueueUrl());
  }

  /**
   * Check if using LocalStack
   */
  isLocalStack(): boolean {
    return !!this.getEndpoint();
  }

  /**
   * Check if using real AWS
   */
  isRealAws(): boolean {
    return !this.isLocalStack();
  }
}
