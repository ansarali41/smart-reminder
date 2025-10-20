#!/bin/bash

echo "🚀 Initializing LocalStack resources..."

# Wait a bit for LocalStack to be fully ready
sleep 5

# Create SQS Queue
echo "📦 Creating SQS queue..."
awslocal sqs create-queue \
  --queue-name smart-reminder-queue \
  --region us-east-1

# Get Queue URL
QUEUE_URL=$(awslocal sqs get-queue-url --queue-name smart-reminder-queue --query 'QueueUrl' --output text)
echo "✅ SQS Queue created: $QUEUE_URL"

# Get Queue ARN
QUEUE_ARN=$(awslocal sqs get-queue-attributes \
  --queue-url "$QUEUE_URL" \
  --attribute-names QueueArn \
  --query 'Attributes.QueueArn' \
  --output text)
echo "✅ Queue ARN: $QUEUE_ARN"

# Create IAM Role for EventBridge Scheduler
echo "🔐 Creating IAM role..."
awslocal iam create-role \
  --role-name scheduler-role \
  --assume-role-policy-document '{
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
  }'

# Attach policy to role
awslocal iam put-role-policy \
  --role-name scheduler-role \
  --policy-name scheduler-policy \
  --policy-document '{
    "Version": "2012-10-17",
    "Statement": [
      {
        "Effect": "Allow",
        "Action": [
          "sqs:SendMessage"
        ],
        "Resource": "*"
      }
    ]
  }'

echo "✅ IAM role created: arn:aws:iam::000000000000:role/scheduler-role"

echo "🎉 LocalStack initialization complete!"
