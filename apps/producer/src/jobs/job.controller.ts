import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JobService } from './job.service';
import { CreateJobDto } from './dto/create-job.dto';
import { CreateBulkJobsDto } from './dto/create-bulk-jobs.dto';
import { Job } from '@app/shared';

/**
 * Job Controller - Handles HTTP requests for job management
 */
@ApiTags('jobs')
@Controller('jobs')
export class JobController {
  constructor(private readonly jobService: JobService) {}

  /**
   * Create a new scheduled job
   * POST /jobs
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new scheduled job' })
  @ApiResponse({
    status: 201,
    description: 'Job created and scheduled successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request body',
  })
  async create(@Body() createJobDto: CreateJobDto): Promise<Job> {
    return this.jobService.createJob(createJobDto);
  }

  /**
   * Get all jobs
   * GET /jobs
   */
  @Get()
  @ApiOperation({ summary: 'Get all jobs' })
  @ApiResponse({
    status: 200,
    description: 'List of all jobs',
  })
  async findAll(): Promise<Job[]> {
    return this.jobService.findAll();
  }

  /**
   * Get a single job by ID
   * GET /jobs/:id
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get a job by ID' })
  @ApiResponse({
    status: 200,
    description: 'Job details',
  })
  @ApiResponse({
    status: 404,
    description: 'Job not found',
  })
  async findOne(@Param('id') id: string): Promise<Job | null> {
    return this.jobService.findOne(id);
  }

  /**
   * Create multiple jobs at once (bulk creation)
   * POST /jobs/bulk
   */
  @Post('bulk')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create multiple jobs at once' })
  @ApiResponse({
    status: 201,
    description: 'Bulk job creation result with success and failure details',
    schema: {
      example: {
        success: [
          {
            id: '123e4567-e89b-12d3-a456-426614174000',
            message: 'First reminder',
            triggerAt: '2025-10-20T14:00:00.000Z',
            status: 'scheduled',
            scheduleArn: 'arn:aws:scheduler:...',
            createdAt: '2025-10-20T13:00:00.000Z',
            updatedAt: '2025-10-20T13:00:00.000Z',
          },
        ],
        failed: [
          {
            job: {
              message: 'Invalid job',
              triggerAt: 'invalid-date',
            },
            error: 'Invalid date format',
          },
        ],
        summary: {
          total: 10,
          successful: 9,
          failed: 1,
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request body',
  })
  async createBulk(@Body() createBulkJobsDto: CreateBulkJobsDto): Promise<{
    success: Job[];
    failed: Array<{ job: any; error: string }>;
    summary: {
      total: number;
      successful: number;
      failed: number;
    };
  }> {
    return this.jobService.createBulkJobs(createBulkJobsDto);
  }
}
