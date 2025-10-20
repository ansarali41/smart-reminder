import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule, AwsConfigModule } from '@app/shared';
import { ConsumerService } from './consumer.service';

/**
 * Consumer App Module
 * Main module for the consumer application that processes SQS messages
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
  ],
  providers: [ConsumerService],
})
export class AppModule {}
