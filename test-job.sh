#!/bin/bash

echo "🧪 Testing Smart Reminder - EventBridge + SQS"
echo "=============================================="
echo ""

# Calculate a time 2 minutes in the future
TRIGGER_TIME=$(date -u -v+2M '+%Y-%m-%dT%H:%M:%SZ' 2>/dev/null || date -u -d '+2 minutes' '+%Y-%m-%dT%H:%M:%SZ' 2>/dev/null)

echo "📅 Current time (UTC): $(date -u '+%Y-%m-%dT%H:%M:%SZ')"
echo "⏰ Trigger time (UTC): $TRIGGER_TIME"
echo ""

# Create a job
echo "1️⃣  Creating a scheduled job..."
RESPONSE=$(curl -s -X POST http://localhost:3000/jobs \
  -H "Content-Type: application/json" \
  -d "{
    \"message\": \"Test job created at $(date '+%H:%M:%S')\",
    \"triggerAt\": \"$TRIGGER_TIME\"
  }")

echo "Response:"
echo "$RESPONSE" | jq '.' 2>/dev/null || echo "$RESPONSE"
echo ""

# Extract job ID
JOB_ID=$(echo "$RESPONSE" | jq -r '.id' 2>/dev/null)

if [ "$JOB_ID" != "null" ] && [ -n "$JOB_ID" ]; then
  echo "✅ Job created successfully!"
  echo "   Job ID: $JOB_ID"
  echo ""
  
  echo "2️⃣  Fetching job details..."
  sleep 1
  curl -s http://localhost:3000/jobs/$JOB_ID | jq '.' 2>/dev/null
  echo ""
  
  echo "3️⃣  What happens next:"
  echo "   ⏱  EventBridge will send message to SQS at: $TRIGGER_TIME"
  echo "   📥 Consumer will poll and receive the message"
  echo "   📝 Consumer will log the message and update job status"
  echo "   ✅ Job status will change to 'completed'"
  echo ""
  
  echo "4️⃣  Watch your consumer terminal for:"
  echo "   📩 Received message: \"Test job created at ...\""
  echo "   ✅ Job $JOB_ID marked as completed"
  echo ""
  
  echo "5️⃣  After 2 minutes, check job status again:"
  echo "   curl http://localhost:3000/jobs/$JOB_ID | jq '.status'"
else
  echo "❌ Failed to create job"
  echo "Response: $RESPONSE"
fi

echo ""
echo "📚 Other useful commands:"
echo "   - Get all jobs:     curl http://localhost:3000/jobs | jq '.'"
echo "   - Get single job:   curl http://localhost:3000/jobs/{id} | jq '.'"
echo "   - Swagger UI:       open http://localhost:3000/api"
echo ""
