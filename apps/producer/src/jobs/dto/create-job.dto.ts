import { IsString, IsISO8601, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for creating a new scheduled job
 */
export class CreateJobDto {
  @ApiProperty({
    description: 'Message to be delivered when the job is triggered',
    example: 'hello from eventbridge',
  })
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiProperty({
    description: 'ISO 8601 timestamp when the job should be triggered',
    example: '2025-10-20T20:00:00Z',
  })
  @IsISO8601()
  @IsNotEmpty()
  triggerAt: string;
}
