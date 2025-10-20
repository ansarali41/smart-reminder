import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Job } from '@app/shared';
import { JobController } from './job.controller';
import { JobService } from './job.service';

/**
 * Job Module - Encapsulates job-related functionality
 */
@Module({
  imports: [TypeOrmModule.forFeature([Job])],
  controllers: [JobController],
  providers: [JobService],
})
export class JobModule {}
