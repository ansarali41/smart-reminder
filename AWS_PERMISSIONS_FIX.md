# AWS Permissions Fix - EventBridge Scheduler to SQS

## 🔍 Problem

EventBridge Scheduler is creating schedules successfully, but messages are not appearing in the SQS queue. This is a **permissions issue**.

## 📋 Current Time Info

- **Bangladesh Time**: 4:43 PM (Oct 20, 2025)
- **UTC Time**: 10:43 AM (Oct 20, 2025)
- **Schedule Created For**: 10:40 PM BD time (4:40 PM UTC)

**Note**: Your schedule is in the PAST! It was set for 10:40 PM BD time, but it's already 4:43 PM. The schedule won't trigger until you create a FUTURE time.

## ✅ Fix AWS Permissions

### Step 1: Update SQS Queue Policy

The SQS queue needs to allow EventBridge Scheduler to send messages.

1. Go to **AWS Console** → **SQS** → Select your queue `smart-reminder-queue`
2. Click **Access Policy** tab
3. Click **Edit**
4. Replace the policy with:

```json
{
  "Version": "2012-10-17",
  "Id": "EventBridgeSchedulerToSQSPolicy",
  "Statement": [
    {
      "Sid": "AllowEventBridgeScheduler",
      "Effect": "Allow",
      "Principal": {
        "Service": "scheduler.amazonaws.com"
      },
      "Action": "sqs:SendMessage",
      "Resource": "arn:aws:sqs:ap-south-1:273354652715:smart-reminder-queue",
      "Condition": {
        "ArnEquals": {
          "aws:SourceArn": "arn:aws:scheduler:ap-south-1:273354652715:schedule/*"
        }
      }
    }
  ]
}
```

5. Click **Save**

### Step 2: Verify IAM Role Permissions

Your IAM role `EventBridgeSchedulerToSQS` should have this policy:

1. Go to **AWS Console** → **IAM** → **Roles** → `EventBridgeSchedulerToSQS`
2. Check **Permissions** tab
3. Ensure it has this inline policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["sqs:SendMessage"],
      "Resource": "arn:aws:sqs:ap-south-1:273354652715:smart-reminder-queue"
    }
  ]
}
```

### Step 3: Verify Trust Relationship

The IAM role must trust EventBridge Scheduler:

1. In the same IAM Role page, click **Trust relationships** tab
2. Click **Edit trust policy**
3. Ensure it looks like:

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

## 🧪 Testing After Fix

### 1. Restart Both Apps

```bash
# Terminal 1 - Producer
pnpm run start:dev producer

# Terminal 2 - Consumer
pnpm run start:dev consumer
```

### 2. Create a Job with FUTURE Time

**Important**: Create a job that will trigger in the NEXT FEW MINUTES!

Current BD time: 4:43 PM (16:43)  
Create a job for: **4:50 PM BD time** (in 7 minutes)

Convert to UTC:

- BD Time: 4:50 PM (16:50)
- UTC Time: 10:50 AM (10:50:00)

**API Request** (via Swagger at http://localhost:3000/api):

```json
{
  "message": "Test message - should arrive at 4:50 PM BD time",
  "triggerAt": "2025-10-20T10:50:00Z"
}
```

### 3. Watch the Logs

**Producer logs should show**:

```
📋 Creating schedule:
   Name: job-<uuid>
   Expression: at(2025-10-20T10:50:00)
   SQS ARN: arn:aws:sqs:ap-south-1:273354652715:smart-reminder-queue
   Role ARN: arn:aws:iam::273354652715:role/EventBridgeSchedulerToSQS
✅ Job <uuid> scheduled successfully
```

**Consumer logs should show** (after 4:50 PM):

```
🔍 Polling queue: https://sqs.ap-south-1.amazonaws.com/273354652715/smart-reminder-queue
📩 Received 1 message(s) from SQS
📩 Received message: "Test message - should arrive at 4:50 PM BD time"
   Job ID: <uuid>
   Triggered at: 2025-10-20T10:50:00.000Z
✅ Job <uuid> marked as completed
🗑️  Message deleted from queue
```

## 🕐 Time Zone Conversion Helper

Use this formula to convert BD time to UTC for testing:

```
UTC Time = BD Time - 6 hours

Examples:
- BD 5:00 PM (17:00) → UTC 11:00 AM (11:00:00)
- BD 6:00 PM (18:00) → UTC 12:00 PM (12:00:00)
- BD 7:00 PM (19:00) → UTC 1:00 PM (13:00:00)
```

**Format for API**: `2025-10-20T{HH}:{MM}:00Z` (where HH:MM is UTC time)

## 🔍 Debugging Checklist

If messages still don't appear:

### Check EventBridge Scheduler Console

1. Go to **AWS Console** → **EventBridge** → **Scheduler** → **Schedules**
2. Find your schedule (name: `job-<uuid>`)
3. Check:
   - ✅ State: Should be "ENABLED"
   - ✅ Target: Should show your SQS queue ARN
   - ✅ Time: Should be in the FUTURE
   - ✅ Next invocation: Should show upcoming time

### Check SQS Queue Metrics

1. Go to **AWS Console** → **SQS** → Your queue
2. Click **Monitoring** tab
3. After the scheduled time passes, check:
   - **Messages Sent**: Should increase by 1
   - **Messages Available**: Should show 1 (if consumer isn't running)
   - **Messages Received**: Should increase when consumer processes it

### Check CloudWatch Logs

1. Go to **CloudWatch** → **Logs** → Log groups
2. Look for `/aws/events/scheduler` or similar
3. Check for any error messages from EventBridge Scheduler

## 📝 Common Issues

### Issue 1: "Schedule time is in the past"

**Solution**: Create a schedule at least 1 minute in the future

### Issue 2: "Access Denied" in logs

**Solution**: Check SQS queue policy (Step 1 above)

### Issue 3: "Messages in queue but consumer not processing"

**Solution**: Check consumer logs for errors, verify queue URL is correct

### Issue 4: "Schedule created but never executed"

**Solution**: Check IAM role trust relationship (Step 3 above)

## 🎯 Quick Test Script

After fixing permissions, run this to create a test job 5 minutes from now:

```bash
# Get current UTC time + 5 minutes
TRIGGER_TIME=$(date -u -v+5M '+%Y-%m-%dT%H:%M:00Z')

# Create job
curl -X POST http://localhost:3000/jobs \
  -H "Content-Type: application/json" \
  -d "{
    \"message\": \"Test at $(date)\",
    \"triggerAt\": \"$TRIGGER_TIME\"
  }"

echo "Created job for: $TRIGGER_TIME"
echo "Wait 5 minutes and check consumer logs!"
```

## ✅ Success Indicators

You'll know it's working when:

1. ✅ Producer creates schedule without errors
2. ✅ EventBridge Scheduler shows "ENABLED" state
3. ✅ After trigger time, SQS shows "Messages Sent" metric increased
4. ✅ Consumer logs show "Received message"
5. ✅ Database shows job status changed from "scheduled" to "completed"

**Good luck! 🚀**
