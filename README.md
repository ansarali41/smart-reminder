# Smart Reminder - EventBridge + SQS Learning Project

A minimal NestJS monorepo demonstrating **AWS EventBridge Scheduler** and **SQS** integration for scheduled job processing.

## 🎯 Overview

This project consists of two NestJS applications:

1. **Producer** - REST API that creates scheduled jobs using EventBridge
2. **Consumer** - Background service that polls SQS and processes messages

### 🔄 Event Flow

```
1. POST /jobs → Producer API
2. Save job to PostgreSQL
3. Create EventBridge schedule
4. At scheduled time → EventBridge sends message to SQS
5. Consumer polls SQS
6. Consumer processes message and logs it
7. Update job status in database
```

## 📁 Project Structure

```
smart-reminder/
├── apps/
│   ├── producer/          # REST API for creating scheduled jobs
│   │   └── src/
│   │       ├── jobs/
│   │       │   ├── dto/
│   │       │   │   └── create-job.dto.ts
│   │       │   ├── job.controller.ts
│   │       │   ├── job.service.ts
│   │       │   └── job.module.ts
│   │       ├── app.module.ts
│   │       └── main.ts
│   └── consumer/          # SQS consumer service
│       └── src/
│           ├── consumer.service.ts
│           ├── app.module.ts
│           └── main.ts
├── libs/
│   └── shared/            # Shared database entities and modules
│       └── src/
│           ├── entities/
│           │   └── job.entity.ts
│           ├── database/
│           │   └── database.module.ts
│           └── index.ts
├── scripts/
│   └── init-localstack.sh # LocalStack initialization script
├── docker-compose.yml
├── .env.example
└── package.json
```

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ and **pnpm**
- **Docker** and **Docker Compose**

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Setup Environment Variables

```bash
cp .env.example .env
```

The `.env` file contains configuration for:

- PostgreSQL connection
- LocalStack AWS endpoint
- SQS queue URL
- Application ports

### 3. Start Infrastructure

Start PostgreSQL and LocalStack:

```bash
docker-compose up -d
```

This will:

- Start PostgreSQL on port `5432`
- Start LocalStack on port `4566`
- Automatically create SQS queue and IAM roles via init script

Verify LocalStack is ready:

```bash
# Check LocalStack health
curl http://localhost:4566/_localstack/health

# Verify SQS queue exists
docker exec -it smart-reminder-localstack awslocal sqs list-queues
```

### 4. Build the Applications

```bash
pnpm build:producer
pnpm build:consumer
```

### 5. Start the Applications

Open **two terminal windows**:

**Terminal 1 - Producer:**

```bash
pnpm start:producer:dev
```

The Producer API will start on `http://localhost:3000`

- API Documentation: `http://localhost:3000/api`

**Terminal 2 - Consumer:**

```bash
pnpm start:consumer:dev
```

The Consumer will start polling SQS every 5 seconds.

## 📝 Usage

### Create a Scheduled Job

Use the Swagger UI at `http://localhost:3000/api` or send a POST request:

```bash
curl -X POST http://localhost:3000/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Hello from EventBridge!",
    "triggerAt": "2025-10-17T15:30:00Z"
  }'
```

**Note:** Set `triggerAt` to a time 1-2 minutes in the future for testing.

### Response

```json
{
  "id": "uuid-here",
  "message": "Hello from EventBridge!",
  "triggerAt": "2025-10-17T15:30:00.000Z",
  "scheduleArn": "arn:aws:scheduler:us-east-1:000000000000:schedule/default/job-uuid",
  "status": "scheduled",
  "createdAt": "2025-10-17T15:28:00.000Z",
  "updatedAt": "2025-10-17T15:28:00.000Z"
}
```

### Get All Jobs

```bash
curl http://localhost:3000/jobs
```

### Get Single Job

```bash
curl http://localhost:3000/jobs/{job-id}
```

## 🔍 Monitoring

### Watch Consumer Logs

The consumer logs will show:

```
🚀 Consumer app is running and listening to SQS...
📥 Polling SQS queue: http://localhost:4566/000000000000/smart-reminder-queue
📩 Received 1 message(s) from SQS
📩 Received message: "Hello from EventBridge!"
   Job ID: uuid-here
   Triggered at: 2025-10-17T15:30:00.000Z
✅ Job uuid-here marked as completed
🗑️  Message deleted from queue
```

### Check SQS Queue

```bash
# List messages in queue
docker exec -it smart-reminder-localstack \
  awslocal sqs receive-message \
  --queue-url http://localhost:4566/000000000000/smart-reminder-queue
```

### Check EventBridge Schedules

```bash
# List schedules
docker exec -it smart-reminder-localstack \
  awslocal scheduler list-schedules
```

### Check Database

```bash
# Connect to PostgreSQL
docker exec -it smart-reminder-postgres \
  psql -U postgres -d smart_reminder

# Query jobs
SELECT * FROM jobs;
```

## 🧪 Testing the Complete Flow

1. **Create a job** with a trigger time 1 minute in the future:

   ```bash
   curl -X POST http://localhost:3000/jobs \
     -H "Content-Type: application/json" \
     -d "{
       \"message\": \"Test job at $(date -u -v+1M '+%Y-%m-%dT%H:%M:%SZ')\",
       \"triggerAt\": \"$(date -u -v+1M '+%Y-%m-%dT%H:%M:%SZ')\"
     }"
   ```

2. **Check job status** - should be "scheduled":

   ```bash
   curl http://localhost:3000/jobs
   ```

3. **Wait for the scheduled time** - watch the consumer logs

4. **Verify completion** - check the consumer logs for the message and verify job status changed to "completed"

## 🛠️ Development Commands

```bash
# Install dependencies
pnpm install

# Build all apps
pnpm build

# Build specific app
pnpm build:producer
pnpm build:consumer

# Start in development mode (with watch)
pnpm start:producer:dev
pnpm start:consumer:dev

# Format code
pnpm format

# Lint code
pnpm lint
```

## 🐳 Docker Commands

```bash
# Start infrastructure
docker-compose up -d

# Stop infrastructure
docker-compose down

# View logs
docker-compose logs -f

# Reset everything (⚠️ deletes data)
docker-compose down -v
```

## 🔧 Configuration

### Environment Variables

| Variable                | Description         | Default                                                   |
| ----------------------- | ------------------- | --------------------------------------------------------- |
| `DB_HOST`               | PostgreSQL host     | `localhost`                                               |
| `DB_PORT`               | PostgreSQL port     | `5432`                                                    |
| `DB_USERNAME`           | Database username   | `postgres`                                                |
| `DB_PASSWORD`           | Database password   | `postgres`                                                |
| `DB_NAME`               | Database name       | `smart_reminder`                                          |
| `AWS_REGION`            | AWS region          | `us-east-1`                                               |
| `AWS_ENDPOINT`          | LocalStack endpoint | `http://localhost:4566`                                   |
| `AWS_ACCESS_KEY_ID`     | AWS access key      | `test`                                                    |
| `AWS_SECRET_ACCESS_KEY` | AWS secret key      | `test`                                                    |
| `SQS_QUEUE_URL`         | SQS queue URL       | `http://localhost:4566/000000000000/smart-reminder-queue` |
| `AWS_ROLE_ARN`          | IAM role ARN        | `arn:aws:iam::000000000000:role/scheduler-role`           |
| `PRODUCER_PORT`         | Producer API port   | `3000`                                                    |

## 📚 API Documentation

Once the producer is running, visit:

**Swagger UI:** `http://localhost:3000/api`

The API documentation includes:

- Request/response schemas
- Example payloads
- Try-it-out functionality

## 🧩 Key Components

### Producer (`apps/producer`)

- **JobController** - REST endpoints for job management
- **JobService** - Business logic for creating schedules
- **CreateJobDto** - Request validation

### Consumer (`apps/consumer`)

- **ConsumerService** - SQS polling and message processing
- Polls every 5 seconds with long polling (20 seconds wait time)
- Automatically deletes processed messages

### Shared (`libs/shared`)

- **Job Entity** - Database model for jobs
- **DatabaseModule** - TypeORM configuration

## 🎓 Learning Outcomes

This project demonstrates:

1. ✅ **EventBridge Scheduler** - Creating one-time scheduled events
2. ✅ **SQS Integration** - Queue-based message processing
3. ✅ **LocalStack** - Local AWS service simulation
4. ✅ **NestJS Monorepo** - Multiple apps with shared libraries
5. ✅ **TypeORM** - Database entity management
6. ✅ **AWS SDK v3** - Modern AWS client usage
7. ✅ **Docker Compose** - Multi-container orchestration

## 🔄 Deployment Notes

For **production deployment**:

1. Replace LocalStack with **real AWS services**
2. Update AWS endpoints to use actual AWS
3. Use **IAM roles** instead of static credentials
4. Enable **TypeORM migrations** (disable `synchronize`)
5. Add **error handling** and **retry logic**
6. Implement **DLQ** (Dead Letter Queue) for failed messages
7. Add **CloudWatch** logging and monitoring
8. Use **SQS FIFO** queues if message ordering is required

## 📖 Additional Resources

- [AWS EventBridge Scheduler](https://docs.aws.amazon.com/scheduler/latest/UserGuide/what-is-scheduler.html)
- [AWS SQS](https://docs.aws.amazon.com/sqs/)
- [LocalStack Documentation](https://docs.localstack.cloud/)
- [NestJS Documentation](https://docs.nestjs.com/)
- [AWS SDK for JavaScript v3](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/)

## 🐛 Troubleshooting

### LocalStack not starting

```bash
# Check logs
docker-compose logs localstack

# Restart
docker-compose restart localstack
```

### Consumer not receiving messages

1. Verify SQS queue exists:

   ```bash
   docker exec -it smart-reminder-localstack awslocal sqs list-queues
   ```

2. Check EventBridge schedule was created:

   ```bash
   docker exec -it smart-reminder-localstack awslocal scheduler list-schedules
   ```

3. Verify scheduled time is in the future

### Database connection errors

```bash
# Check PostgreSQL is running
docker ps | grep postgres

# Test connection
docker exec -it smart-reminder-postgres pg_isready -U postgres
```

## 📄 License

MIT

---

**Built with ❤️ for learning AWS EventBridge and SQS**

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ pnpm install
```

## Compile and run the project

```bash
# development
$ pnpm run start

# watch mode
$ pnpm run start:dev

# production mode
$ pnpm run start:prod
```

## Run tests

```bash
# unit tests
$ pnpm run test

# e2e tests
$ pnpm run test:e2e

# test coverage
$ pnpm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ pnpm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
