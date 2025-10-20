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
}
