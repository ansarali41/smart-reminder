# 🔐 AWS Setup Guide for Production

This guide shows you how to configure real AWS services instead of LocalStack.

## 📋 Prerequisites

- AWS Account ([Sign up here](https://aws.amazon.com/))
- AWS CLI installed (optional but recommended)

---

## 🔑 Step 1: Create IAM User & Get Credentials

### 1.1 Create IAM User

1. Go to [AWS IAM Console](https://console.aws.amazon.com/iam/)
2. Click **Users** → **Create user**
3. User name: `smart-reminder-app`
4. Click **Next**
5. Select **Attach policies directly**
6. Add these policies:
   - ✅ `AmazonSQSFullAccess`
   - ✅ `EventBridgeFullAccess` (or search for "EventBridge" and select it)
7. Click **Next** → **Create user**

### 1.2 Create Access Key

1. Click on the user you just created
2. Go to **Security credentials** tab
3. Scroll to **Access keys** section
4. Click **Create access key**
5. Select **Application running outside AWS**
6. Click **Next** → **Create access key**
7. **IMPORTANT:** Copy these values (you won't see them again!):
   - ✅ **Access key ID** (e.g., `AKIAIOSFODNN7EXAMPLE`)
   - ✅ **Secret access key** (e.g., `wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY`)

---

## 🪣 Step 2: Create SQS Queue

### 2.1 Via AWS Console

1. Go to [AWS SQS Console](https://console.aws.amazon.com/sqs/)
2. Click **Create queue**
3. **Type:** Standard
4. **Name:** `smart-reminder-queue`
5. **Configuration:**
   - Visibility timeout: `30 seconds` (default is fine)
   - Message retention period: `4 days` (default)
   - Delivery delay: `0 seconds`
   - Maximum message size: `256 KB`
   - Receive message wait time: `20 seconds` (enables long polling)
6. Click **Create queue**
7. **Copy the Queue URL** - it looks like:
   ```
   https://sqs.us-east-1.amazonaws.com/123456789012/smart-reminder-queue
   ```

### 2.2 Copy the Queue ARN

1. Click on your queue name
2. In the **Details** section, copy the **ARN**:
   ```
   arn:aws:sqs:us-east-1:123456789012:smart-reminder-queue
   ```

---

## 📅 Step 3: Create IAM Role for EventBridge Scheduler

### 3.1 Create Role

1. Go to [IAM Roles Console](https://console.aws.amazon.com/iam/home#/roles)
2. Click **Create role**
3. **Trusted entity type:** AWS service
4. **Use case:** Select **EventBridge Scheduler**
   - If you don't see it, select **Custom trust policy** and use this:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Principal": {
           "Service": "scheduler.amazonaws.com"
         },
         "Action": "sts:AssumeRole"
       }
     ]
   }
   ```
5. Click **Next**

### 3.2 Attach Permissions

1. Click **Create policy** (opens in new tab)
2. Switch to **JSON** tab
3. Paste this policy:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": ["sqs:SendMessage"],
         "Resource": "arn:aws:sqs:us-east-1:123456789012:smart-reminder-queue"
       }
     ]
   }
   ```
   **⚠️ IMPORTANT:** Replace the Resource ARN with YOUR queue ARN from Step 2.2
4. Click **Next**
5. Policy name: `EventBridgeToSQSPolicy`
6. Click **Create policy**
7. Go back to the role creation tab
8. Refresh the policies list
9. Search for `EventBridgeToSQSPolicy` and select it
10. Click **Next**

### 3.3 Name the Role

1. Role name: `EventBridgeSchedulerToSQS`
2. Click **Create role**
3. **Copy the Role ARN** - it looks like:
   ```
   arn:aws:iam::123456789012:role/EventBridgeSchedulerToSQS
   ```

---

## ⚙️ Step 4: Update .env File

Now update your `.env` file with the real AWS credentials:

```bash
# Database Configuration (keep same)
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=smart_reminder
DB_SYNC=true
DB_LOGGING=false

# AWS Configuration (PRODUCTION)
AWS_REGION=us-east-1
# REMOVE this line for production (or comment it out):
# AWS_ENDPOINT=http://localhost:4566

# PASTE YOUR IAM USER CREDENTIALS HERE:
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY

# PASTE YOUR SQS QUEUE URL HERE:
SQS_QUEUE_URL=https://sqs.us-east-1.amazonaws.com/123456789012/smart-reminder-queue

# PASTE YOUR IAM ROLE ARN HERE:
AWS_ROLE_ARN=arn:aws:iam::123456789012:role/EventBridgeSchedulerToSQS

# Application Ports
PRODUCER_PORT=3000
CONSUMER_PORT=3001
```

**🔴 CRITICAL CHANGES:**

1. ✅ **Remove or comment out** `AWS_ENDPOINT` (this tells the app to use real AWS)
2. ✅ **Replace** `AWS_ACCESS_KEY_ID` with your real access key
3. ✅ **Replace** `AWS_SECRET_ACCESS_KEY` with your real secret key
4. ✅ **Replace** `SQS_QUEUE_URL` with your queue URL
5. ✅ **Replace** `AWS_ROLE_ARN` with your role ARN

---

## 🚀 Step 5: Test with Real AWS

### 5.1 Keep PostgreSQL Running

```bash
# Keep only PostgreSQL from docker-compose
# You can comment out LocalStack in docker-compose.yml
docker-compose up postgres -d
```

### 5.2 Start Your Apps

```bash
# Terminal 1
pnpm start:producer:dev

# Terminal 2
pnpm start:consumer:dev
```

### 5.3 Create a Test Job

```bash
curl -X POST http://localhost:3000/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Testing real AWS EventBridge!",
    "triggerAt": "2025-10-20T23:00:00Z"
  }'
```

**Set `triggerAt` to 1-2 minutes in the future!**

---

## 🔍 Verify in AWS Console

### Check EventBridge Schedules

1. Go to [EventBridge Scheduler Console](https://console.aws.amazon.com/scheduler/)
2. You should see a schedule named `job-{uuid}`
3. Click on it to see details

### Check SQS Messages

1. Go to [SQS Console](https://console.aws.amazon.com/sqs/)
2. Click on your queue
3. Click **Send and receive messages**
4. Click **Poll for messages**
5. After the scheduled time, you'll see your message!

### Check CloudWatch Logs (Optional)

1. Go to [CloudWatch Console](https://console.aws.amazon.com/cloudwatch/)
2. Click **Log groups**
3. You can set up logging for EventBridge and SQS here

---

## 💰 AWS Costs (Free Tier)

**Good News:** This project stays within AWS Free Tier!

- **SQS:** 1 million requests/month FREE
- **EventBridge:** 14 million events/month FREE (Scheduler is different, check latest pricing)
- **EventBridge Scheduler:** Limited free usage, then ~$1 per million invocations

**For learning:** You'll likely stay under $1/month or FREE!

---

## 🔒 Security Best Practices

### ⚠️ Never Commit Credentials

```bash
# Make sure .env is in .gitignore (already done)
echo ".env" >> .gitignore
```

### 🔐 For Production Deployment

**If deploying to EC2/ECS/Lambda:**

1. **Use IAM Roles** instead of access keys
2. Remove `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` from `.env`
3. Attach IAM role to your EC2 instance or ECS task
4. The AWS SDK will automatically use the instance role

**IAM Role for EC2 (Recommended):**

1. Create IAM role with policies:
   - `AmazonSQSFullAccess`
   - `EventBridgeFullAccess`
2. Attach role to EC2 instance
3. Remove credentials from `.env`:
   ```bash
   # No need for these when using instance role:
   # AWS_ACCESS_KEY_ID=...
   # AWS_SECRET_ACCESS_KEY=...
   ```

---

## 🧹 Clean Up (To Avoid Charges)

When you're done testing:

### Delete EventBridge Schedules

```bash
# Via AWS Console
1. Go to EventBridge Scheduler
2. Select schedules
3. Click Delete
```

### Delete SQS Queue

```bash
# Via AWS Console
1. Go to SQS
2. Select queue
3. Click Delete
```

### Delete IAM User & Role

```bash
# Via AWS Console
1. IAM → Users → Delete user
2. IAM → Roles → Delete role
```

---

## 🐛 Troubleshooting

### "Access Denied" Errors

1. **Check IAM permissions:**
   - User has SQS and EventBridge permissions
   - Role has SQS SendMessage permission
   - Role trust policy allows scheduler.amazonaws.com

2. **Check credentials in .env:**
   - Access key ID is correct
   - Secret access key is correct
   - No extra spaces or quotes

### "Queue does not exist"

1. **Check SQS_QUEUE_URL in .env:**
   - Format: `https://sqs.REGION.amazonaws.com/ACCOUNT_ID/QUEUE_NAME`
   - Region matches AWS_REGION
   - Queue name is correct

### "Invalid Role ARN"

1. **Check AWS_ROLE_ARN in .env:**
   - Format: `arn:aws:iam::ACCOUNT_ID:role/ROLE_NAME`
   - Role exists and has correct permissions
   - Role has trust policy for scheduler.amazonaws.com

### Schedule Not Triggering

1. **Check time:**
   - `triggerAt` must be in the future
   - Use ISO 8601 format with UTC timezone (Z)
   - Example: `2025-10-20T23:30:00Z`

2. **Check EventBridge Console:**
   - Schedule was created
   - Schedule is "Enabled"
   - Target is configured correctly

---

## 📊 Comparison: LocalStack vs Real AWS

| Feature               | LocalStack (Local)      | Real AWS (Production)   |
| --------------------- | ----------------------- | ----------------------- |
| **Cost**              | FREE                    | FREE (within free tier) |
| **Setup**             | `docker-compose up`     | AWS Console setup       |
| **Credentials**       | `test` / `test`         | Real IAM credentials    |
| **Endpoint**          | `http://localhost:4566` | Default AWS endpoints   |
| **Use Case**          | Development & Learning  | Production              |
| **Internet Required** | No                      | Yes                     |

---

## 🎯 Quick Reference

### For Local Development (LocalStack)

```bash
# .env
AWS_ENDPOINT=http://localhost:4566
AWS_ACCESS_KEY_ID=test
AWS_SECRET_ACCESS_KEY=test
SQS_QUEUE_URL=http://localhost:4566/000000000000/smart-reminder-queue
AWS_ROLE_ARN=arn:aws:iam::000000000000:role/scheduler-role
```

### For Production (Real AWS)

```bash
# .env
AWS_REGION=us-east-1
# AWS_ENDPOINT is NOT set (or commented out)
AWS_ACCESS_KEY_ID=YOUR_REAL_ACCESS_KEY
AWS_SECRET_ACCESS_KEY=YOUR_REAL_SECRET_KEY
SQS_QUEUE_URL=https://sqs.us-east-1.amazonaws.com/YOUR_ACCOUNT_ID/smart-reminder-queue
AWS_ROLE_ARN=arn:aws:iam::YOUR_ACCOUNT_ID:role/EventBridgeSchedulerToSQS
```

---

## ✅ Checklist for AWS Setup

- [ ] Create IAM user
- [ ] Generate access keys
- [ ] Create SQS queue
- [ ] Copy queue URL and ARN
- [ ] Create IAM role for EventBridge
- [ ] Attach SQS SendMessage policy
- [ ] Copy role ARN
- [ ] Update .env file
- [ ] Remove/comment AWS_ENDPOINT
- [ ] Test creating a job
- [ ] Verify in AWS Console

---

**Need help?** Check the troubleshooting section or the main README.md!
