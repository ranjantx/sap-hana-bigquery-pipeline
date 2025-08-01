#!/bin/bash

# Start Redis server (if not running)
echo "Starting Redis server..."
redis-server --daemonize yes

# Start Celery worker
echo "Starting Celery worker..."
cd backend
celery -A scheduler worker --loglevel=info --detach

# Start Celery beat scheduler
echo "Starting Celery beat scheduler..."
celery -A scheduler beat --loglevel=info --detach

# Wait a moment for services to start
sleep 2

# Start FastAPI server
echo "Starting FastAPI server..."
python main.py