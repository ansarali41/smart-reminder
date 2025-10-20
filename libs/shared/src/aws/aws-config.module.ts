import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AwsConfigBuilder } from './aws-config.builder';

/**
 * AWS Configuration Module
 * Provides AWS configuration helpers to all apps
 */
@Global()
@Module({
  imports: [ConfigModule],
  providers: [AwsConfigBuilder],
  exports: [AwsConfigBuilder],
})
export class AwsConfigModule {}
