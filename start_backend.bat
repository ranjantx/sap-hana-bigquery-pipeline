@echo off

echo Starting Redis server...
REM Assuming Redis is installed and redis-server.exe is in PATH
start /B redis-server

echo Starting Celery worker...
cd backend
start /B celery -A scheduler worker --loglevel=info

echo Starting Celery beat scheduler...
start /B celery -A scheduler beat --loglevel=info

echo Waiting for services to start...
timeout /t 3 /nobreak > nul

echo Starting FastAPI server...
python main.py

pause