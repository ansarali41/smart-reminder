const {
  SchedulerClient,
  ListSchedulesCommand,
  DeleteScheduleCommand,
} = require('@aws-sdk/client-scheduler');
const {
  SQSClient,
  PurgeQueueCommand,
  DeleteQueueCommand,
  GetQueueUrlCommand,
} = require('@aws-sdk/client-sqs');
const {
  IAMClient,
  DeleteRoleCommand,
  ListAttachedRolePoliciesCommand,
  DetachRolePolicyCommand,
  DeleteRolePolicyCommand,
  ListRolePoliciesCommand,
} = require('@aws-sdk/client-iam');

// Load environment variables
require('dotenv').config();

// AWS Configuration
const AWS_REGION = process.env.AWS_REGION || 'ap-south-1';
const AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID;
const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY;
const SQS_QUEUE_NAME = 'smart-reminder-queue';
const IAM_ROLE_NAME = 'EventBridgeSchedulerToSQS';
const SCHEDULE_GROUP_NAME = 'default';

// Validate credentials
if (!AWS_ACCESS_KEY_ID || !AWS_SECRET_ACCESS_KEY) {
  console.error('❌ Error: AWS credentials not found in .env file');
  console.error(
    '   Please make sure AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY are set',
  );
  process.exit(1);
}

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// AWS client configuration
const awsConfig = {
  region: AWS_REGION,
  credentials: {
    accessKeyId: AWS_ACCESS_KEY_ID,
    secretAccessKey: AWS_SECRET_ACCESS_KEY,
  },
};

// Initialize AWS clients
const schedulerClient = new SchedulerClient(awsConfig);
const sqsClient = new SQSClient(awsConfig);
const iamClient = new IAMClient(awsConfig);

/**
 * Delete all EventBridge Schedulers
 */
async function deleteAllSchedulers() {
  log('\n🗑️  Step 1: Deleting EventBridge Schedulers...', 'cyan');

  try {
    // List all schedules
    const listCommand = new ListSchedulesCommand({
      GroupName: SCHEDULE_GROUP_NAME,
      MaxResults: 100, // Adjust if you have more than 100 schedules
    });

    const response = await schedulerClient.send(listCommand);
    const schedules = response.Schedules || [];

    if (schedules.length === 0) {
      log('   ✅ No schedulers found to delete', 'green');
      return { deleted: 0, failed: 0 };
    }

    log(`   📋 Found ${schedules.length} schedulers`, 'blue');

    // Delete each schedule
    const deletePromises = schedules.map(async (schedule) => {
      try {
        const deleteCommand = new DeleteScheduleCommand({
          Name: schedule.Name,
          GroupName: SCHEDULE_GROUP_NAME,
        });

        await schedulerClient.send(deleteCommand);
        log(`   ✅ Deleted: ${schedule.Name}`, 'green');
        return { success: true, name: schedule.Name };
      } catch (error) {
        log(`   ❌ Failed to delete ${schedule.Name}: ${error.message}`, 'red');
        return { success: false, name: schedule.Name, error: error.message };
      }
    });

    const results = await Promise.all(deletePromises);
    const deleted = results.filter((r) => r.success).length;
    const failed = results.filter((r) => !r.success).length;

    log(
      `\n   📊 Summary: ${deleted} deleted, ${failed} failed`,
      deleted === schedules.length ? 'green' : 'yellow',
    );

    return { deleted, failed };
  } catch (error) {
    log(`   ❌ Error listing schedulers: ${error.message}`, 'red');
    return { deleted: 0, failed: 0, error: error.message };
  }
}

/**
 * Delete SQS Queue
 */
async function deleteSQSQueue() {
  log('\n🗑️  Step 2: Deleting SQS Queue...', 'cyan');

  try {
    // Get queue URL
    const getUrlCommand = new GetQueueUrlCommand({
      QueueName: SQS_QUEUE_NAME,
    });

    const urlResponse = await sqsClient.send(getUrlCommand);
    const queueUrl = urlResponse.QueueUrl;

    log(`   📋 Found queue: ${queueUrl}`, 'blue');

    // Optional: Purge queue first (delete all messages)
    try {
      log('   🧹 Purging queue messages...', 'yellow');
      const purgeCommand = new PurgeQueueCommand({
        QueueUrl: queueUrl,
      });
      await sqsClient.send(purgeCommand);
      log('   ✅ Queue purged', 'green');
    } catch (purgeError) {
      // Purge might fail if queue was recently purged (60-second cooldown)
      log(`   ⚠️  Purge skipped: ${purgeError.message}`, 'yellow');
    }

    // Delete queue
    log('   🗑️  Deleting queue...', 'yellow');
    const deleteCommand = new DeleteQueueCommand({
      QueueUrl: queueUrl,
    });

    await sqsClient.send(deleteCommand);
    log('   ✅ SQS Queue deleted successfully', 'green');
    log(
      '   ℹ️  Note: Queue will be permanently deleted after 60 seconds',
      'blue',
    );

    return { success: true };
  } catch (error) {
    if (
      error.name === 'QueueDoesNotExist' ||
      error.name === 'AWS.SimpleQueueService.NonExistentQueue'
    ) {
      log('   ✅ Queue does not exist (already deleted)', 'green');
      return { success: true, alreadyDeleted: true };
    }

    log(`   ❌ Error deleting queue: ${error.message}`, 'red');
    return { success: false, error: error.message };
  }
}

/**
 * Delete IAM Role (optional)
 */
async function deleteIAMRole() {
  log('\n🗑️  Step 3: Deleting IAM Role (Optional)...', 'cyan');
  log('   ⚠️  This will delete the EventBridge to SQS IAM role', 'yellow');

  try {
    // First, detach all managed policies
    const listAttachedCommand = new ListAttachedRolePoliciesCommand({
      RoleName: IAM_ROLE_NAME,
    });

    const attachedPolicies = await iamClient.send(listAttachedCommand);

    if (
      attachedPolicies.AttachedPolicies &&
      attachedPolicies.AttachedPolicies.length > 0
    ) {
      log(
        `   📋 Found ${attachedPolicies.AttachedPolicies.length} attached policies`,
        'blue',
      );

      for (const policy of attachedPolicies.AttachedPolicies) {
        const detachCommand = new DetachRolePolicyCommand({
          RoleName: IAM_ROLE_NAME,
          PolicyArn: policy.PolicyArn,
        });
        await iamClient.send(detachCommand);
        log(`   ✅ Detached policy: ${policy.PolicyName}`, 'green');
      }
    }

    // Delete inline policies
    const listInlineCommand = new ListRolePoliciesCommand({
      RoleName: IAM_ROLE_NAME,
    });

    const inlinePolicies = await iamClient.send(listInlineCommand);

    if (inlinePolicies.PolicyNames && inlinePolicies.PolicyNames.length > 0) {
      log(
        `   📋 Found ${inlinePolicies.PolicyNames.length} inline policies`,
        'blue',
      );

      for (const policyName of inlinePolicies.PolicyNames) {
        const deleteInlineCommand = new DeleteRolePolicyCommand({
          RoleName: IAM_ROLE_NAME,
          PolicyName: policyName,
        });
        await iamClient.send(deleteInlineCommand);
        log(`   ✅ Deleted inline policy: ${policyName}`, 'green');
      }
    }

    // Finally, delete the role
    const deleteRoleCommand = new DeleteRoleCommand({
      RoleName: IAM_ROLE_NAME,
    });

    await iamClient.send(deleteRoleCommand);
    log('   ✅ IAM Role deleted successfully', 'green');

    return { success: true };
  } catch (error) {
    if (error.name === 'NoSuchEntity') {
      log('   ✅ IAM Role does not exist (already deleted)', 'green');
      return { success: true, alreadyDeleted: true };
    }

    log(`   ❌ Error deleting IAM role: ${error.message}`, 'red');
    log('   ℹ️  You can delete it manually from AWS Console if needed', 'blue');
    return { success: false, error: error.message };
  }
}

/**
 * Main cleanup function
 */
async function cleanup() {
  log(
    '\n╔════════════════════════════════════════════════════════════╗',
    'magenta',
  );
  log(
    '║       AWS Resource Cleanup - Smart Reminder Project       ║',
    'magenta',
  );
  log(
    '╚════════════════════════════════════════════════════════════╝',
    'magenta',
  );

  log('\n⚠️  This will delete the following resources:', 'yellow');
  log('   1. All EventBridge Schedulers', 'yellow');
  log('   2. SQS Queue (smart-reminder-queue)', 'yellow');
  log('   3. IAM Role (EventBridgeSchedulerToSQS)', 'yellow');

  log('\n📍 Region: ap-south-1 (Mumbai)', 'blue');

  // Ask for confirmation
  const readline = require('readline').createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const confirmed = await new Promise((resolve) => {
    readline.question('\n❓ Do you want to continue? (yes/no): ', (answer) => {
      readline.close();
      resolve(answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y');
    });
  });

  if (!confirmed) {
    log('\n❌ Cleanup cancelled by user', 'red');
    process.exit(0);
  }

  log('\n🚀 Starting cleanup...', 'green');

  // Execute cleanup steps
  const schedulersResult = await deleteAllSchedulers();
  const sqsResult = await deleteSQSQueue();
  const iamResult = await deleteIAMRole();

  // Final summary
  log(
    '\n╔════════════════════════════════════════════════════════════╗',
    'magenta',
  );
  log(
    '║                    Cleanup Summary                         ║',
    'magenta',
  );
  log(
    '╚════════════════════════════════════════════════════════════╝',
    'magenta',
  );

  log(`\n📊 EventBridge Schedulers:`, 'cyan');
  log(
    `   ✅ Deleted: ${schedulersResult.deleted}`,
    schedulersResult.deleted > 0 ? 'green' : 'yellow',
  );
  if (schedulersResult.failed > 0) {
    log(`   ❌ Failed: ${schedulersResult.failed}`, 'red');
  }

  log(`\n📊 SQS Queue:`, 'cyan');
  log(
    `   ${sqsResult.success ? '✅ Deleted' : '❌ Failed'}`,
    sqsResult.success ? 'green' : 'red',
  );

  log(`\n📊 IAM Role:`, 'cyan');
  log(
    `   ${iamResult.success ? '✅ Deleted' : '❌ Failed'}`,
    iamResult.success ? 'green' : 'red',
  );

  log('\n✅ Cleanup completed!', 'green');
  log('\n💡 Tips:', 'blue');
  log('   - SQS queues are permanently deleted after 60 seconds', 'blue');
  log('   - EventBridge Schedulers are deleted immediately', 'blue');
  log('   - You can verify cleanup in AWS Console', 'blue');
  log('   - Your local database is NOT affected', 'blue');

  log(
    '\n🎉 Your AWS account is now clean! Free tier charges avoided.',
    'green',
  );
}

// Run cleanup
cleanup().catch((error) => {
  log(`\n❌ Fatal error during cleanup: ${error.message}`, 'red');
  console.error(error);
  process.exit(1);
});
