import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Job } from '../entities/job.entity';

/**
 * Database Module - Provides TypeORM configuration for PostgreSQL
 * This module is shared between producer and consumer apps
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_HOST', 'localhost'),
        port: configService.get('DB_PORT', 5432),
        username: configService.get('DB_USERNAME', 'postgres'),
        password: configService.get('DB_PASSWORD', 'postgres'),
        database: configService.get('DB_NAME', 'smart_reminder'),
        entities: [Job],
        synchronize: configService.get('DB_SYNC', 'true') === 'true', // Auto-create tables (use migrations in production)
        logging: configService.get('DB_LOGGING', 'false') === 'true',
      }),
    }),
    TypeOrmModule.forFeature([Job]),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
