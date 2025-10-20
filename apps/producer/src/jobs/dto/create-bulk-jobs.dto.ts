import { IsString, IsISO8601, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for creating multiple jobs at once
 */
export class CreateBulkJobsDto {
  @ApiProperty({
    description: 'Array of jobs to create',
    type: 'array',
    example: [
      {
        message: 'First reminder',
        triggerAt: '2025-10-20T14:00:00Z',
      },
      {
        message: 'Second reminder',
        triggerAt: '2025-10-20T14:00:00Z',
      },
    ],
  })
  @IsNotEmpty()
  jobs: CreateJobItemDto[];
}

/**
 * Individual job item in bulk request
 */
export class CreateJobItemDto {
  @ApiProperty({
    description: 'The reminder message to send',
    example: 'Meeting reminder at 3 PM',
  })
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiProperty({
    description: 'When to trigger this job (ISO 8601 format in UTC)',
    example: '2025-10-20T14:00:00Z',
  })
  @IsISO8601()
  @IsNotEmpty()
  triggerAt: string;
}
