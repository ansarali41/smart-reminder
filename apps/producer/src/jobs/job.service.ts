import { Injectable, Logger } from '@nestjs/common';
import {
  SchedulerClient,
  CreateScheduleCommand,
  FlexibleTimeWindowMode,
  ActionAfterCompletion,
} from '@aws-sdk/client-scheduler';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Job, AwsConfigBuilder } from '@app/shared';
import { CreateJobDto } from './dto/create-job.dto';

/**
 * Job Service - Handles job creation and EventBridge Scheduler integration
 */
@Injectable()
export class JobService {
  private readonly logger = new Logger(JobService.name);
  private readonly schedulerClient: SchedulerClient;

  constructor(
    @InjectRepository(Job)
    private readonly jobRepository: Repository<Job>,
    private readonly awsConfig: AwsConfigBuilder,
  ) {
    // Initialize AWS Scheduler client with config from shared library
    this.schedulerClient = new SchedulerClient(
      this.awsConfig.buildClientConfig(),
    );

    this.logger.log(
      `AWS Config: ${this.awsConfig.isRealAws() ? 'Real AWS' : 'LocalStack'} (Region: ${this.awsConfig.getRegion()})`,
    );
  }

  /**
   * Create a new job and schedule it with EventBridge
   */
  async createJob(createJobDto: CreateJobDto): Promise<Job> {
    this.logger.log(`Creating job with message: ${createJobDto.message}`);

    // 1. Save job to database
    const job = this.jobRepository.create({
      message: createJobDto.message,
      triggerAt: new Date(createJobDto.triggerAt),
      status: 'pending',
    });
    await this.jobRepository.save(job);

    try {
      // 2. Create EventBridge Scheduler schedule
      const scheduleName = `job-${job.id}`;
      const scheduleExpression = `at(${this.formatDateForScheduler(job.triggerAt)})`;

      // Get configuration values
      const sqsArn = this.awsConfig.getSqsQueueArn();
      const roleArn = this.awsConfig.getSchedulerRoleArn();

      this.logger.log(`📋 Creating schedule:`);
      this.logger.log(`   Name: ${scheduleName}`);
      this.logger.log(`   Expression: ${scheduleExpression}`);
      this.logger.log(`   SQS ARN: ${sqsArn}`);
      this.logger.log(`   Role ARN: ${roleArn}`);

      const command = new CreateScheduleCommand({
        Name: scheduleName,
        ScheduleExpression: scheduleExpression,
        FlexibleTimeWindow: {
          Mode: FlexibleTimeWindowMode.OFF,
        },
        Target: {
          Arn: sqsArn,
          RoleArn: roleArn,
          Input: JSON.stringify({
            jobId: job.id,
            message: job.message,
            triggerAt: job.triggerAt.toISOString(),
          }),
        },
        ActionAfterCompletion: ActionAfterCompletion.DELETE, // Auto-delete schedule after execution
      });

      const response = await this.schedulerClient.send(command);

      // 3. Update job with schedule ARN
      job.scheduleArn = response.ScheduleArn || '';
      job.status = 'scheduled';
      await this.jobRepository.save(job);

      this.logger.log(
        `✅ Job ${job.id} scheduled successfully with ARN: ${response.ScheduleArn}`,
      );

      return job;
    } catch (error) {
      this.logger.error(`Failed to create schedule for job ${job.id}:`, error);

      // Update job status to failed
      job.status = 'failed';
      await this.jobRepository.save(job);

      throw error;
    }
  }

  /**
   * Get all jobs
   */
  async findAll(): Promise<Job[]> {
    return this.jobRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Get a single job by ID
   */
  async findOne(id: string): Promise<Job | null> {
    return this.jobRepository.findOne({ where: { id } });
  }

  /**
   * Format Date for EventBridge Scheduler
   * Format: YYYY-MM-DDThh:mm:ss
   */
  private formatDateForScheduler(date: Date): string {
    return date.toISOString().slice(0, 19);
  }
}
