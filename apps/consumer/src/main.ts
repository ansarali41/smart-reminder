import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

/**
 * Bootstrap the Consumer application
 */
async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);

  // Application context will keep running and polling SQS
  console.log('🚀 Consumer app is running and listening to SQS...');

  // Handle graceful shutdown
  process.on('SIGINT', () => {
    void (async () => {
      console.log('\n🛑 Shutting down consumer...');
      await app.close();
      process.exit(0);
    })();
  });
}

void bootstrap();
