#!/bin/bash

echo "🚀 Setting up Smart Reminder project..."

# Copy .env.example to .env if it doesn't exist
if [ ! -f .env ]; then
  echo "📝 Creating .env file from .env.example..."
  cp .env.example .env
  echo "✅ .env file created"
else
  echo "ℹ️  .env file already exists"
fi

# Make init-localstack.sh executable
chmod +x scripts/init-localstack.sh
echo "✅ Made init-localstack.sh executable"

# Install dependencies
echo "📦 Installing dependencies..."
pnpm install

# Start Docker services
echo "🐳 Starting Docker services..."
docker-compose up -d

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 10

# Check if LocalStack is ready
echo "🔍 Checking LocalStack health..."
curl -s http://localhost:4566/_localstack/health | grep '"sqs": "available"' > /dev/null
if [ $? -eq 0 ]; then
  echo "✅ LocalStack is ready"
else
  echo "⚠️  LocalStack might not be fully ready yet. Give it a few more seconds."
fi

# Check if PostgreSQL is ready
echo "🔍 Checking PostgreSQL..."
docker exec smart-reminder-postgres pg_isready -U postgres > /dev/null 2>&1
if [ $? -eq 0 ]; then
  echo "✅ PostgreSQL is ready"
else
  echo "⚠️  PostgreSQL might not be fully ready yet. Give it a few more seconds."
fi

echo ""
echo "🎉 Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Build the apps: pnpm build:producer && pnpm build:consumer"
echo "  2. Start Producer:  pnpm start:producer:dev"
echo "  3. Start Consumer:  pnpm start:consumer:dev (in a new terminal)"
echo "  4. Visit API docs:  http://localhost:3000/api"
echo ""
