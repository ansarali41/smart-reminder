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
import { CreateBulkJobsDto } from './dto/create-bulk-jobs.dto';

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
   * Create multiple jobs at once (bulk creation)
   */
  async createBulkJobs(createBulkJobsDto: CreateBulkJobsDto): Promise<{
    success: Job[];
    failed: Array<{ job: any; error: string }>;
    summary: {
      total: number;
      successful: number;
      failed: number;
    };
  }> {
    this.logger.log(
      `Creating ${createBulkJobsDto.jobs.length} jobs in bulk...`,
    );

    const successfulJobs: Job[] = [];
    const failedJobs: Array<{ job: any; error: string }> = [];

    // Step 1: Save all jobs to database at once
    const jobsToCreate = createBulkJobsDto.jobs.map((jobDto) =>
      this.jobRepository.create({
        message: jobDto.message,
        triggerAt: new Date(jobDto.triggerAt),
        status: 'pending',
      }),
    );

    // Save all jobs in bulk
    const savedJobs = await this.jobRepository.save(jobsToCreate);
    this.logger.log(`💾 Saved ${savedJobs.length} jobs to database`);

    // Step 2: Create EventBridge Schedulers in parallel
    const schedulerPromises = savedJobs.map(async (job) => {
      try {
        const scheduleName = `job-${job.id}`;
        const scheduleExpression = `at(${this.formatDateForScheduler(job.triggerAt)})`;

        const sqsArn = this.awsConfig.getSqsQueueArn();
        const roleArn = this.awsConfig.getSchedulerRoleArn();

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
          ActionAfterCompletion: ActionAfterCompletion.DELETE,
        });

        const response = await this.schedulerClient.send(command);

        // Update job with schedule ARN
        job.scheduleArn = response.ScheduleArn || '';
        job.status = 'scheduled';
        await this.jobRepository.save(job);

        this.logger.log(`✅ Scheduled job: ${job.id}`);
        return { success: true, job };
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';

        // Mark job as failed
        job.status = 'failed';
        await this.jobRepository.save(job);

        this.logger.error(`❌ Failed to schedule job ${job.id}:`, error);
        return { success: false, job, error: errorMessage };
      }
    });

    // Wait for all schedulers to be created in parallel
    const results = await Promise.all(schedulerPromises);

    // Separate successful and failed jobs
    results.forEach((result) => {
      if (result.success) {
        successfulJobs.push(result.job);
      } else {
        failedJobs.push({
          job: {
            id: result.job.id,
            message: result.job.message,
            triggerAt: result.job.triggerAt,
          },
          error: result.error || 'Unknown error',
        });
      }
    });

    const summary = {
      total: createBulkJobsDto.jobs.length,
      successful: successfulJobs.length,
      failed: failedJobs.length,
    };

    this.logger.log(
      `📊 Bulk creation complete: ${summary.successful}/${summary.total} successful`,
    );

    return {
      success: successfulJobs,
      failed: failedJobs,
      summary,
    };
  }

  /**
   * Format Date for EventBridge Scheduler
   * Format: YYYY-MM-DDThh:mm:ss
   */
  private formatDateForScheduler(date: Date): string {
    return date.toISOString().slice(0, 19);
  }
}
