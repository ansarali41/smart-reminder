import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule, AwsConfigModule } from '@app/shared';
import { JobModule } from './jobs/job.module';

/**
 * Producer App Module
 * Main module for the producer application that creates scheduled jobs
 */
@Module({
  imports: [
    // Load environment variables
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    // AWS configuration (Global)
    AwsConfigModule,
    // Database connection
    DatabaseModule,
    // Job management
    JobModule,
  ],
})
export class AppModule {}
