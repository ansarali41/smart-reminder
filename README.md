# Smart Reminder 🔔

> A production-ready NestJS application demonstrating **AWS EventBridge Scheduler** and **SQS** integration for scheduled job processing.

[![NestJS](https://img.shields.io/badge/NestJS-11.0.1-E0234E?logo=nestjs)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![AWS](https://img.shields.io/badge/AWS-EventBridge%20%2B%20SQS-FF9900?logo=amazon-aws)](https://aws.amazon.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql)](https://www.postgresql.org/)

---

## 📖 Table of Contents

- [What is This?](#what-is-this)
- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Usage Examples](#usage-examples)
- [API Documentation](#api-documentation)
- [Project Structure](#project-structure)
- [Configuration](#configuration)
- [Development](#development)
- [AWS Cleanup](#aws-cleanup)
- [Troubleshooting](#troubleshooting)
- [Learn More](#learn-more)

---

## What is This?

**Smart Reminder** is a learning project that shows you how to build a real-world scheduled job system using:

- **AWS EventBridge Scheduler** - Schedule jobs to run at specific times
- **Amazon SQS** - Queue messages for reliable processing
- **NestJS** - Modern TypeScript framework
- **PostgreSQL** - Store job data
- **TypeORM** - Database ORM

### Real-World Use Cases

- 📧 Send reminder emails at specific times
- 📅 Schedule notifications for events
- 🔔 Create automated alerts
- ⏰ Process time-based workflows
- 📊 Generate scheduled reports

---

## Architecture

### System Overview

```
┌─────────────┐      ┌──────────────────┐      ┌─────────────┐
│   REST API  │──1──▶│   PostgreSQL     │      │ EventBridge │
│  (Producer) │      │  (Store Jobs)    │      │  Scheduler  │
└─────────────┘      └──────────────────┘      └─────────────┘
       │                                               │
       │ 2. Create                                     │
       │   Schedule                                    │ 3. Trigger
       ▼                                               │    (at time)
┌─────────────┐                                        │
│ EventBridge │                                        ▼
│  Scheduler  │──────────────────────────────────▶┌─────────────┐
└─────────────┘        4. Send Message            │  SQS Queue  │
                                                   └─────────────┘
                                                          │
                                                          │ 5. Poll
                                                          ▼
                                                   ┌─────────────┐
                                                   │  Consumer   │
                                                   │   Service   │
                                                   └─────────────┘
                                                          │
                                                          │ 6. Update
                                                          ▼
                                                   ┌─────────────┐
                                                   │ PostgreSQL  │
                                                   └─────────────┘
```

### How It Works

1. **📨 Create Job**: POST to `/jobs` with message and trigger time
2. **💾 Save to DB**: Job stored in PostgreSQL with status "pending"
3. **⏰ Schedule**: EventBridge Scheduler created for the trigger time
4. **📤 Trigger**: At scheduled time, EventBridge sends message to SQS
5. **📥 Poll**: Consumer continuously polls SQS queue
6. **✅ Process**: Consumer processes message and updates job status to "completed"

---

---

## Quick Start

### Prerequisites

- **Node.js** 18+ and **pnpm** installed
- **Docker** and **Docker Compose** installed
- **AWS Account** (free tier is sufficient)

### 1. Clone and Install

```bash
# Clone the repository (if applicable)
cd smart-reminder

# Install dependencies
pnpm install
```

### 2. Setup Environment

```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your AWS credentials
# Required variables:
# - AWS_REGION=ap-south-1
# - AWS_ACCESS_KEY_ID=your-key
# - AWS_SECRET_ACCESS_KEY=your-secret
# - SQS_QUEUE_URL=your-queue-url
```

### 3. Start Database

```bash
# Start PostgreSQL
docker-compose up -d

# Verify database is running
docker ps
```

### 4. Run the Applications

**Terminal 1 - Start Producer (REST API):**

```bash
pnpm run start:producer:dev
```

✅ Producer running on: `http://localhost:3000`  
� API Docs available at: `http://localhost:3000/api`

**Terminal 2 - Start Consumer (SQS Poller):**

```bash
pnpm run start:consumer:dev
```

✅ Consumer polling SQS queue every 5 seconds

### 5. Create Your First Job

```bash
# Create a job scheduled for 2 minutes from now
curl -X POST http://localhost:3000/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "message": "My first reminder!",
    "triggerAt": "2025-10-20T16:00:00.000Z"
  }'
```

**Expected Response:**

```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "message": "My first reminder!",
  "triggerAt": "2025-10-20T16:00:00.000Z",
  "status": "scheduled",
  "scheduleArn": "arn:aws:scheduler:ap-south-1:...",
  "createdAt": "2025-10-20T15:58:00.000Z"
}
```

Wait for the scheduled time and watch the **Consumer logs** to see your job processed! 🎉

---

## Usage Examples

### 1. Create Single Job

**Endpoint:** `POST /jobs`

```bash
curl -X POST http://localhost:3000/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Team meeting in 30 minutes",
    "triggerAt": "2025-10-20T21:30:00.000Z"
  }'
```

**Response:**

```json
{
  "id": "abc123",
  "message": "Team meeting in 30 minutes",
  "triggerAt": "2025-10-20T21:30:00.000Z",
  "status": "scheduled",
  "scheduleArn": "arn:aws:scheduler:ap-south-1:...",
  "createdAt": "2025-10-20T21:00:00.000Z"
}
```

### 2. Create Bulk Jobs (20+ jobs at once)

**Endpoint:** `POST /jobs/bulk`

```bash
curl -X POST http://localhost:3000/jobs/bulk \
  -H "Content-Type: application/json" \
  -d '{
    "jobs": [
      {"message": "Reminder 1", "triggerAt": "2025-10-20T22:00:00.000Z"},
      {"message": "Reminder 2", "triggerAt": "2025-10-20T22:00:00.000Z"},
      {"message": "Reminder 3", "triggerAt": "2025-10-20T22:00:00.000Z"}
    ]
  }'
```

**Performance:** Creates all jobs in parallel (~2 seconds for 20 jobs!)

**Response:**

```json
{
  "success": [
    { "id": "1", "message": "Reminder 1", "status": "scheduled" },
    { "id": "2", "message": "Reminder 2", "status": "scheduled" },
    { "id": "3", "message": "Reminder 3", "status": "scheduled" }
  ],
  "failed": [],
  "summary": {
    "total": 3,
    "successful": 3,
    "failed": 0
  }
}
```

### 3. Get All Jobs

**Endpoint:** `GET /jobs`

```bash
curl http://localhost:3000/jobs
```

### 4. Get Single Job

**Endpoint:** `GET /jobs/:id`

```bash
curl http://localhost:3000/jobs/abc123
```

---

## API Documentation

### Interactive API Docs (Swagger)

Once the producer is running, visit:

**🔗 http://localhost:3000/api**

Features:

- ✅ Try all endpoints directly in browser
- ✅ View request/response schemas
- ✅ Example payloads
- ✅ Authentication testing

### API Endpoints

| Method | Endpoint     | Description          | Response Time  |
| ------ | ------------ | -------------------- | -------------- |
| `POST` | `/jobs`      | Create single job    | ~500ms         |
| `POST` | `/jobs/bulk` | Create multiple jobs | ~2s (parallel) |
| `GET`  | `/jobs`      | List all jobs        | ~50ms          |
| `GET`  | `/jobs/:id`  | Get job by ID        | ~30ms          |

---

---

## Project Structure

```text
smart-reminder/
├── apps/
│   ├── producer/                    # REST API Application
│   │   └── src/
│   │       ├── jobs/
│   │       │   ├── dto/
│   │       │   │   ├── create-job.dto.ts        # Single job validation
│   │       │   │   └── create-bulk-jobs.dto.ts  # Bulk jobs validation
│   │       │   ├── job.controller.ts            # API endpoints
│   │       │   ├── job.service.ts               # Business logic
│   │       │   └── job.module.ts                # Module definition
│   │       ├── app.module.ts
│   │       └── main.ts                          # Entry point (port 3000)
│   │
│   └── consumer/                    # SQS Consumer Application
│       └── src/
│           ├── consumer.service.ts              # SQS polling logic
│           ├── app.module.ts
│           └── main.ts                          # Entry point (port 3001)
│
├── libs/
│   └── shared/                      # Shared Libraries
│       └── src/
│           ├── entities/
│           │   └── job.entity.ts                # Database model
│           ├── database/
│           │   └── database.module.ts           # TypeORM config
│           ├── aws/
│           │   └── aws-config.builder.ts        # AWS SDK config
│           └── index.ts
│
├── guides/                          # � Documentation
│   ├── AWS_SETUP_GUIDE.md                      # AWS setup instructions
│   ├── AWS_CLEANUP_GUIDE.md                    # Resource cleanup
│   ├── BULK_API_GUIDE.md                       # Bulk job creation
│   ├── BULK_PERFORMANCE.md                     # Performance guide
│   └── ... (16 total guides)
│
├── cleanup-aws-resources.js         # Automated cleanup script
├── docker-compose.yml               # PostgreSQL setup
├── .env.example                     # Environment template
├── nest-cli.json                    # Monorepo configuration
├── package.json                     # Dependencies
└── README.md                        # This file
```

### Key Files

| File                                        | Purpose                          |
| ------------------------------------------- | -------------------------------- |
| `apps/producer/src/jobs/job.service.ts`     | Creates EventBridge Schedulers   |
| `apps/consumer/src/consumer.service.ts`     | Polls and processes SQS messages |
| `libs/shared/src/aws/aws-config.builder.ts` | Centralized AWS configuration    |
| `libs/shared/src/entities/job.entity.ts`    | Database schema                  |
| `cleanup-aws-resources.js`                  | Delete all AWS resources         |

---

## Configuration

### Environment Variables

Create a `.env` file in the root directory:

```bash
# Database (Local PostgreSQL via Docker)
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=smart_reminder

# AWS Configuration
AWS_REGION=ap-south-1                  # Your AWS region
AWS_ACCESS_KEY_ID=your-access-key      # Your AWS access key
AWS_SECRET_ACCESS_KEY=your-secret-key  # Your AWS secret key

# SQS Queue
SQS_QUEUE_URL=https://sqs.ap-south-1.amazonaws.com/123456789/smart-reminder-queue

# IAM Role (for EventBridge)
AWS_ROLE_ARN=arn:aws:iam::123456789:role/EventBridgeSchedulerToSQS

# Application Ports
PRODUCER_PORT=3000
CONSUMER_PORT=3001
```

### AWS Resources Setup

**Required AWS Resources:**

1. **SQS Queue**: `smart-reminder-queue`
2. **IAM Role**: `EventBridgeSchedulerToSQS` with permissions to send to SQS
3. **IAM User**: With permissions to:
   - Create/Delete EventBridge Schedulers
   - Send/Receive/Delete SQS messages

**📖 Full Setup Guide:** See `guides/AWS_SETUP_GUIDE.md`

---

## Development

### Available Commands

```bash
# Install dependencies
pnpm install

# Start producer (REST API)
pnpm run start:producer:dev          # Development mode with hot-reload
pnpm run start:producer              # Production mode

# Start consumer (SQS Poller)
pnpm run start:consumer:dev          # Development mode with hot-reload
pnpm run start:consumer              # Production mode

# Build applications
pnpm run build                       # Build all
pnpm run build:producer              # Build producer only
pnpm run build:consumer              # Build consumer only

# Code quality
pnpm run format                      # Format code with Prettier
pnpm run lint                        # Lint code with ESLint

# Testing
pnpm run test                        # Run unit tests
pnpm run test:e2e                    # Run end-to-end tests
pnpm run test:cov                    # Generate coverage report
```

### Docker Commands

```bash
# Start PostgreSQL
docker-compose up -d

# Stop PostgreSQL
docker-compose down

# View logs
docker-compose logs -f postgres

# Reset database (⚠️ deletes all data)
docker-compose down -v
docker-compose up -d

# Access PostgreSQL CLI
docker exec -it smart-reminder-postgres psql -U postgres -d smart_reminder

# Check database
SELECT * FROM job ORDER BY "createdAt" DESC LIMIT 10;
```

### Database Schema

The `job` table structure:

| Column        | Type      | Description                                   |
| ------------- | --------- | --------------------------------------------- |
| `id`          | UUID      | Primary key                                   |
| `message`     | VARCHAR   | Job message/payload                           |
| `triggerAt`   | TIMESTAMP | When to trigger                               |
| `status`      | ENUM      | `pending`, `scheduled`, `completed`, `failed` |
| `scheduleArn` | VARCHAR   | EventBridge Scheduler ARN                     |
| `createdAt`   | TIMESTAMP | Job creation time                             |
| `updatedAt`   | TIMESTAMP | Last update time                              |

---

## AWS Cleanup

### ⚠️ Important: Avoid Unexpected Charges

When you're done testing, **delete all AWS resources** to avoid charges:

### Automated Cleanup (Recommended)

```bash
# Run the cleanup script
node cleanup-aws-resources.js
```

This will delete:

- ✅ All EventBridge Schedulers
- ✅ SQS Queue
- ⚠️ IAM Role (manual deletion required)

### Manual Cleanup

1. **Delete EventBridge Schedulers:**
   - Go to EventBridge Console → Schedules
   - Select all schedules → Delete

2. **Delete SQS Queue:**
   - Go to SQS Console
   - Select `smart-reminder-queue` → Delete

3. **Delete IAM Role:**
   - Go to IAM Console → Roles
   - Search `EventBridgeSchedulerToSQS` → Delete

**📖 Full Cleanup Guide:** See `guides/AWS_CLEANUP_GUIDE.md`

---

## Troubleshooting

### Consumer Not Receiving Messages

**Problem:** Consumer logs show polling but no messages

**Solutions:**

1. Check EventBridge Scheduler exists:

   ```bash
   aws scheduler list-schedules --region ap-south-1
   ```

2. Verify trigger time is in the future (UTC timezone)

3. Check SQS queue policy allows EventBridge to send messages

4. Verify consumer has correct `SQS_QUEUE_URL` in `.env`

### Database Connection Errors

**Problem:** `ECONNREFUSED` or `Connection terminated`

**Solutions:**

1. Verify PostgreSQL is running:

   ```bash
   docker ps | grep postgres
   ```

2. Check `.env` has correct database credentials

3. Restart PostgreSQL:
   ```bash
   docker-compose restart postgres
   ```

### AWS Credential Errors

**Problem:** `Could not load credentials` or `Access Denied`

**Solutions:**

1. Verify `.env` has valid `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`

2. Check IAM user has required permissions:
   - `scheduler:CreateSchedule`
   - `scheduler:DeleteSchedule`
   - `sqs:SendMessage`
   - `sqs:ReceiveMessage`
   - `sqs:DeleteMessage`

3. Verify SQS queue policy allows your IAM role

### Jobs Not Triggering

**Problem:** Jobs created but messages never arrive in SQS

**Solutions:**

1. Verify EventBridge Scheduler has correct IAM role

2. Check IAM role has permission to send to SQS

3. Verify SQS queue URL is correct in EventBridge schedule

4. Check EventBridge Scheduler status in AWS Console

---

## Learn More

### 📚 Project Guides

| Guide                  | Description                      |
| ---------------------- | -------------------------------- |
| `AWS_SETUP_GUIDE.md`   | Complete AWS resource setup      |
| `AWS_CLEANUP_GUIDE.md` | How to delete all resources      |
| `BULK_API_GUIDE.md`    | Bulk job creation documentation  |
| `BULK_PERFORMANCE.md`  | Performance optimization details |
| `TEST_BULK_20_JOBS.md` | Example test cases               |
| `ARCHITECTURE.md`      | System design and architecture   |
| `API_TESTING_GUIDE.md` | API testing examples             |

### � External Resources

- [AWS EventBridge Scheduler Documentation](https://docs.aws.amazon.com/scheduler/latest/UserGuide/what-is-scheduler.html)
- [Amazon SQS Documentation](https://docs.aws.amazon.com/sqs/)
- [NestJS Documentation](https://docs.nestjs.com/)
- [TypeORM Documentation](https://typeorm.io/)
- [AWS SDK for JavaScript v3](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/)

### 🎓 What You'll Learn

By working with this project, you'll understand:

✅ **AWS EventBridge Scheduler** - Schedule one-time events  
✅ **Amazon SQS** - Queue-based message processing  
✅ **NestJS Monorepo** - Multi-application architecture  
✅ **TypeORM** - Database ORM with PostgreSQL  
✅ **AWS SDK v3** - Modern AWS service integration  
✅ **Parallel Processing** - High-performance bulk operations  
✅ **Producer-Consumer Pattern** - Distributed system design  
✅ **Environment Configuration** - Secure credential management

---

## Performance Benchmarks

### Single Job Creation

- **API Response Time:** ~500ms
- **Database Insert:** ~50ms
- **EventBridge Schedule:** ~400ms

### Bulk Job Creation (20 jobs)

- **Sequential (old):** ~20 seconds
- **Parallel (current):** ~2 seconds
- **Performance Gain:** 10x faster ⚡

**See `BULK_PERFORMANCE.md` for detailed benchmarks**

---

## Tech Stack

| Technology          | Version | Purpose                 |
| ------------------- | ------- | ----------------------- |
| **NestJS**          | 11.0.1  | Backend framework       |
| **TypeScript**      | 5.7     | Programming language    |
| **TypeORM**         | 0.3.20  | Database ORM            |
| **PostgreSQL**      | 16      | Database                |
| **AWS SDK v3**      | Latest  | AWS service integration |
| **Docker**          | -       | Container runtime       |
| **Swagger/OpenAPI** | -       | API documentation       |

---

## Features

✅ **Single Job Creation** - Create one job at a time  
✅ **Bulk Job Creation** - Create 20+ jobs in parallel  
✅ **Job Status Tracking** - Monitor job lifecycle  
✅ **Automatic Scheduling** - EventBridge handles timing  
✅ **Reliable Processing** - SQS ensures message delivery  
✅ **Database Persistence** - PostgreSQL stores all jobs  
✅ **API Documentation** - Interactive Swagger UI  
✅ **Error Handling** - Graceful failure management  
✅ **Duplicate Prevention** - Avoid processing same job twice  
✅ **AWS Cleanup Tools** - Easy resource deletion

---

## Production Considerations

### Before Deploying to Production

1. **Security:**
   - ✅ Use IAM roles instead of static credentials
   - ✅ Enable HTTPS/TLS for API
   - ✅ Add API rate limiting
   - ✅ Implement authentication/authorization

2. **Database:**
   - ✅ Disable TypeORM `synchronize` (use migrations)
   - ✅ Add database indexes for performance
   - ✅ Set up automated backups
   - ✅ Use connection pooling

3. **AWS:**
   - ✅ Set up CloudWatch logging
   - ✅ Add CloudWatch alarms for errors
   - ✅ Configure Dead Letter Queue (DLQ)
   - ✅ Enable SQS encryption

4. **Monitoring:**
   - ✅ Add application logging (Winston, Pino)
   - ✅ Set up error tracking (Sentry, DataDog)
   - ✅ Monitor SQS queue depth
   - ✅ Track job success/failure rates

5. **Scalability:**
   - ✅ Run multiple consumer instances
   - ✅ Use SQS FIFO queues if ordering matters
   - ✅ Implement job retry logic
   - ✅ Add graceful shutdown handlers

---

## Contributing

Contributions are welcome! Please feel free to:

- 🐛 Report bugs
- 💡 Suggest new features
- 📖 Improve documentation
- 🔧 Submit pull requests

---

## License

This project is [MIT licensed](LICENSE).

---

## Support

Need help? Here's how to get support:

1. 📚 Check the guides in the `guides/` folder
2. 🐛 Open an issue on GitHub
3. 💬 Review troubleshooting section above
4. 📖 Read AWS and NestJS documentation

---

## Acknowledgments

Built with ❤️ to demonstrate:

- AWS EventBridge Scheduler integration
- SQS message processing
- NestJS monorepo architecture
- Production-ready TypeScript patterns

**Perfect for learning AWS services in a real-world context!** 🚀

---

**Star ⭐ this repo if you found it helpful!**
