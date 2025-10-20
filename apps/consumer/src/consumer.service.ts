import { AwsConfigBuilder, Job } from '@app/shared';
import {
  DeleteMessageCommand,
  Message,
  ReceiveMessageCommand,
  SQSClient,
} from '@aws-sdk/client-sqs';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

/**
 * Consumer Service - Polls SQS queue and processes messages
 */
@Injectable()
export class ConsumerService implements OnModuleInit {
  private readonly logger = new Logger(ConsumerService.name);
  private readonly sqsClient: SQSClient;
  private readonly queueUrl: string;
  private isPolling = false;

  constructor(
    @InjectRepository(Job)
    private readonly jobRepository: Repository<Job>,
    private readonly awsConfig: AwsConfigBuilder,
  ) {
    // Initialize AWS SQS client using shared configuration
    this.sqsClient = new SQSClient(this.awsConfig.buildClientConfig());
    this.queueUrl = this.awsConfig.getSqsQueueUrl();

    // Log AWS environment type
    this.logger.log(
      `🔧 Consumer initialized with ${this.awsConfig.isRealAws() ? 'Real AWS' : 'LocalStack'}`,
    );
  }

  /**
   * Start polling SQS when the module is initialized
   */
  async onModuleInit() {
    this.logger.log('🚀 Consumer service initialized, starting SQS polling...');
    this.logger.log(
      'ℹ️  Long polling active - waiting for messages (this is normal behavior)',
    );
    await this.startPolling();
  }

  /**
   * Start polling the SQS queue
   */
  async startPolling() {
    if (this.isPolling) {
      return;
    }

    this.isPolling = true;
    this.logger.log(`📥 Started polling SQS queue: ${this.queueUrl}`);
    this.logger.log(
      '📊 Will only log when messages are received or errors occur',
    );

    // Poll continuously
    while (this.isPolling) {
      try {
        await this.pollMessages();
      } catch (error) {
        this.logger.error('Error polling SQS:', error);
      }

      // Wait 5 seconds before next poll
      await this.sleep(5000);
    }
  }

  /**
   * Stop polling
   */
  stopPolling() {
    this.isPolling = false;
    this.logger.log('Stopped polling SQS queue');
  }

  /**
   * Poll messages from SQS queue
   */
  private async pollMessages() {
    const command = new ReceiveMessageCommand({
      QueueUrl: this.queueUrl,
      MaxNumberOfMessages: 10, // Receive up to 10 messages at once
      WaitTimeSeconds: 20, // Long polling (wait up to 20 seconds for messages)
      MessageAttributeNames: ['All'],
    });

    try {
      const response = await this.sqsClient.send(command);

      if (response.Messages && response.Messages.length > 0) {
        this.logger.log(
          `📩 Received ${response.Messages.length} message(s) from SQS`,
        );

        for (const message of response.Messages) {
          await this.processMessage(message);
        }
      }
      // Removed debug log for "No messages" - this happens constantly during polling
    } catch (error) {
      this.logger.error('Failed to receive messages from SQS:', error);
    }
  }

  /**
   * Process a single SQS message
   */
  private async processMessage(message: Message) {
    try {
      const rawBody = message.Body || '{}';

      // Try to parse as JSON (from EventBridge Scheduler)
      let body: {
        jobId?: string;
        message?: string;
        triggerAt?: string;
      };

      try {
        body = JSON.parse(rawBody) as {
          jobId?: string;
          message?: string;
          triggerAt?: string;
        };
      } catch {
        // Not JSON - probably a manual test message from AWS Console
        this.logger.warn('⚠️  Received non-JSON message (manual test?):');
        this.logger.warn(`   Content: "${rawBody}"`);
        this.logger.warn('   Deleting test message...');

        // Delete the test message and skip processing
        if (message.ReceiptHandle) {
          await this.deleteMessage(message.ReceiptHandle);
        }
        return;
      }

      this.logger.log(`📩 Processing message: "${body.message || 'N/A'}"`);
      this.logger.log(`   Job ID: ${body.jobId || 'N/A'}`);
      this.logger.log(`   Triggered at: ${body.triggerAt || 'N/A'}`);

      // Update job status in database
      if (body.jobId) {
        const job = await this.jobRepository.findOne({
          where: { id: body.jobId },
        });
        if (job) {
          // Check if already completed to avoid duplicate processing
          if (job.status === 'completed') {
            this.logger.warn(
              `⚠️  Job ${body.jobId} already completed - duplicate message?`,
            );
          } else {
            job.status = 'completed';
            await this.jobRepository.save(job);
            this.logger.log(`✅ Job ${body.jobId} marked as completed`);
          }
        } else {
          this.logger.warn(`⚠️  Job ${body.jobId} not found in database`);
        }
      } else {
        this.logger.warn('⚠️  Message has no jobId - skipping database update');
      }

      // IMPORTANT: Delete message from queue after processing
      if (message.ReceiptHandle) {
        await this.deleteMessage(message.ReceiptHandle);
      } else {
        this.logger.error('❌ No ReceiptHandle - cannot delete message!');
      }
    } catch (error) {
      this.logger.error('❌ Error processing message:', error);
      this.logger.error('   Message body:', message.Body);
      this.logger.error(
        '   Message will NOT be deleted and will reappear after visibility timeout',
      );
      // Note: Message will NOT be deleted on error and will reappear after visibility timeout
    }
  }

  /**
   * Delete a message from the SQS queue
   */
  private async deleteMessage(receiptHandle: string) {
    try {
      this.logger.debug(`🗑️  Deleting message from queue...`);

      const command = new DeleteMessageCommand({
        QueueUrl: this.queueUrl,
        ReceiptHandle: receiptHandle,
      });

      await this.sqsClient.send(command);
      this.logger.log('✅ Message deleted from queue successfully');
    } catch (error) {
      this.logger.error('❌ Failed to delete message from SQS:', error);
      this.logger.error('   Queue URL:', this.queueUrl);
      this.logger.error(
        '   This message will reappear after visibility timeout!',
      );
    }
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
