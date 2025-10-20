# Test Case: Bulk Create 20 Jobs

## 🕒 **Test Time Information**

- **Current BD Time**: 9:25 PM (October 20, 2025)
- **Target BD Time**: 9:28 PM (October 20, 2025)
- **BD Timezone**: UTC+6
- **UTC Time**: 15:28 (3:28 PM UTC)
- **ISO Format**: `2025-10-20T15:28:00.000Z`

---

## 📋 **Test Request**

### **Endpoint**: `POST http://localhost:3000/jobs/bulk`

### **Request Body**:

```json
{
  "jobs": [
    {
      "message": "Reminder 1: Team meeting prep",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 2: Check project status",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 3: Review pull requests",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 4: Update documentation",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 5: Send client email",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 6: Review budget report",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 7: Call team lead",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 8: Update task board",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 9: Backup project files",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 10: Review code changes",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 11: Test new feature",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 12: Update dependencies",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 13: Review security report",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 14: Schedule next sprint",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 15: Update changelog",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 16: Review metrics dashboard",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 17: Prepare demo presentation",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 18: Update API documentation",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 19: Review test coverage",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    },
    {
      "message": "Reminder 20: Deploy to staging",
      "triggerAt": "2025-10-20T15:28:00.000Z"
    }
  ]
}
```

---

## 🚀 **cURL Command**

```bash
curl -X POST http://localhost:3000/jobs/bulk \
  -H "Content-Type: application/json" \
  -d '{
  "jobs": [
    {"message": "Reminder 1: Team meeting prep", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 2: Check project status", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 3: Review pull requests", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 4: Update documentation", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 5: Send client email", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 6: Review budget report", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 7: Call team lead", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 8: Update task board", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 9: Backup project files", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 10: Review code changes", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 11: Test new feature", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 12: Update dependencies", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 13: Review security report", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 14: Schedule next sprint", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 15: Update changelog", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 16: Review metrics dashboard", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 17: Prepare demo presentation", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 18: Update API documentation", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 19: Review test coverage", "triggerAt": "2025-10-20T15:28:00.000Z"},
    {"message": "Reminder 20: Deploy to staging", "triggerAt": "2025-10-20T15:28:00.000Z"}
  ]
}'
```

---

## 📊 **Expected Response**

```json
{
  "success": [
    {
      "id": 1,
      "message": "Reminder 1: Team meeting prep",
      "triggerAt": "2025-10-20T15:28:00.000Z",
      "status": "scheduled",
      "scheduleArn": "arn:aws:scheduler:ap-south-1:273354652715:schedule/default/job-1-..."
    },
    {
      "id": 2,
      "message": "Reminder 2: Check project status",
      "triggerAt": "2025-10-20T15:28:00.000Z",
      "status": "scheduled",
      "scheduleArn": "arn:aws:scheduler:ap-south-1:273354652715:schedule/default/job-2-..."
    }
    // ... 18 more jobs
  ],
  "failed": [],
  "summary": {
    "total": 20,
    "successful": 20,
    "failed": 0
  }
}
```

---

## ⏱️ **Expected Performance**

### **Parallel Execution** (Current Implementation):

- ✅ **Database Save**: ~0.5 seconds (bulk insert)
- ✅ **Scheduler Creation**: ~2 seconds (all 20 in parallel)
- ✅ **Total Time**: ~2.5 seconds

### **What You Should See**:

```log
Creating 20 jobs in bulk...
💾 Saved 20 jobs to database
✅ Scheduled job: job-3
✅ Scheduled job: job-1
✅ Scheduled job: job-5
✅ Scheduled job: job-2
✅ Scheduled job: job-7
... (jobs complete in random order)
✅ Scheduled job: job-20
📊 Bulk creation complete: 20/20 successful
```

**Notice**: Jobs complete in random order because they run in parallel!

---

## 🔍 **Verification Steps**

### **1. Check API Response**

- ✅ Should return 20 jobs in `success` array
- ✅ `failed` array should be empty
- ✅ Summary should show: `"total": 20, "successful": 20, "failed": 0`

### **2. Check Database**

```sql
SELECT * FROM job WHERE status = 'scheduled' ORDER BY id DESC LIMIT 20;
```

Should show 20 new jobs with status `scheduled`

### **3. Check AWS EventBridge Console**

- Go to: https://ap-south-1.console.aws.amazon.com/scheduler/home?region=ap-south-1#schedules
- Filter: `default` schedule group
- Should see 20 new schedules like `job-1-<timestamp>`, `job-2-<timestamp>`, etc.

### **4. Wait for 9:28 PM BD Time (3 minutes)**

At 9:28 PM BD time, all 20 messages should arrive in SQS simultaneously!

### **5. Check Consumer Logs**

Around 9:28 PM, you should see:

```log
📨 Received 10 messages from SQS
✅ Processed job: Reminder 1: Team meeting prep
✅ Processed job: Reminder 2: Check project status
... (processing all messages)
📨 Received 10 messages from SQS
✅ Processed job: Reminder 11: Test new feature
... (second batch)
```

**Note**: SQS returns max 10 messages per request, so you'll see 2 polling cycles.

### **6. Verify All Jobs Completed**

```sql
SELECT COUNT(*) FROM job WHERE status = 'completed';
```

Should show 20 completed jobs.

---

## 🎯 **Success Criteria**

- ✅ API responds in ~2-3 seconds
- ✅ All 20 jobs created successfully
- ✅ All 20 EventBridge Schedulers created
- ✅ At 9:28 PM, all 20 messages delivered to SQS
- ✅ Consumer processes all 20 messages
- ✅ All 20 jobs marked as `completed` in database
- ✅ No duplicate processing

---

## 🔧 **Troubleshooting**

### **If Some Jobs Fail**:

Check the `failed` array in response:

```json
{
  "failed": [
    {
      "job": { "message": "Reminder 5..." },
      "error": "Rate limit exceeded"
    }
  ]
}
```

### **If Nothing Happens at 9:28 PM**:

1. Check EventBridge Console for schedule status
2. Verify SQS queue URL is correct
3. Check consumer is running: `pnpm run start:consumer`

### **If Consumer Shows Errors**:

- Check AWS credentials are valid
- Verify SQS queue permissions
- Ensure consumer has `sqs:ReceiveMessage` and `sqs:DeleteMessage` permissions

---

## 📝 **Test Notes**

### **Time Calculation**:

```
BD Time:  9:28 PM = 21:28
BD Zone:  UTC+6
UTC Time: 21:28 - 6 = 15:28
ISO:      2025-10-20T15:28:00.000Z
```

### **Alternative Time Formats**:

All these are equivalent:

- `2025-10-20T15:28:00.000Z` (Recommended)
- `2025-10-20T15:28:00Z`
- `2025-10-20T21:28:00+06:00` (BD timezone)

---

## 🚦 **Ready to Test!**

1. **Copy the cURL command above**
2. **Run it in your terminal** (make sure producer is running on port 3000)
3. **Wait ~2-3 seconds** for response
4. **Watch the logs** for parallel creation
5. **Wait until 9:28 PM BD** (3 minutes from now)
6. **Watch consumer logs** to see all 20 messages processed!

**Expected Result**: All 20 jobs created in ~2.5 seconds and triggered at exactly 9:28 PM! ⚡🎯
