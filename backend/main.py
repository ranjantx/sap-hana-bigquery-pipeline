from fastapi import FastAPI, HTTPException, BackgroundTasks, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime
import json
from backend.config import settings
from backend.pipeline.data_pipeline import DataPipeline, DataPipelineError
from backend.scheduler import run_table_pipeline, celery_app
import redis
from loguru import logger

# Initialize FastAPI app
app = FastAPI(
    title="SAP HANA to BigQuery Data Pipeline API",
    description="API for managing data pipeline from SAP HANA to Google BigQuery",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # React development server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files for React frontend
app.mount("/static", StaticFiles(directory="frontend/build/static"), name="static")

# Redis client for status tracking
redis_client = redis.Redis(
    host=settings.redis_host,
    port=settings.redis_port,
    db=settings.redis_db,
    decode_responses=True
)

# Pydantic models
class TableConfig(BaseModel):
    table_name: str
    watermark_column: str
    target_table: Optional[str] = None
    batch_size: Optional[int] = None

class PipelineRun(BaseModel):
    run_id: str
    table_name: str
    status: str
    records_processed: int
    timestamp: str
    error_message: Optional[str] = None

class PipelineStatus(BaseModel):
    status: str
    message: str
    records_processed: int
    run_id: str
    last_watermark: Optional[str] = None

# API endpoints
@app.get("/")
async def root():
    """Root endpoint"""
    return {"message": "SAP HANA to BigQuery Data Pipeline API"}

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    try:
        # Check Redis connection
        redis_client.ping()
        
        # Check Celery worker
        active_tasks = celery_app.control.inspect().active()
        
        return {
            "status": "healthy",
            "timestamp": datetime.now().isoformat(),
            "services": {
                "redis": "connected",
                "celery": "active" if active_tasks else "inactive"
            }
        }
    except Exception as e:
        logger.error(f"Health check failed: {str(e)}")
        raise HTTPException(status_code=503, detail="Service unhealthy")

@app.post("/pipeline/run", response_model=PipelineStatus)
async def run_pipeline(config: TableConfig, background_tasks: BackgroundTasks):
    """Trigger pipeline run for a specific table"""
    try:
        table_config = config.dict()
        if not table_config.get("target_table"):
            table_config["target_table"] = table_config["table_name"].lower()
        
        # Submit task to Celery
        task = run_table_pipeline.delay(table_config)
        
        return {
            "status": "submitted",
            "message": f"Pipeline task submitted for {config.table_name}",
            "records_processed": 0,
            "run_id": task.id
        }
    except Exception as e:
        logger.error(f"Failed to submit pipeline task: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/pipeline/run-sync", response_model=PipelineStatus)
async def run_pipeline_sync(config: TableConfig):
    """Run pipeline synchronously for a specific table"""
    try:
        pipeline = DataPipeline()
        table_config = config.dict()
        if not table_config.get("target_table"):
            table_config["target_table"] = table_config["table_name"].lower()
        
        result = pipeline.run_pipeline(table_config)
        return PipelineStatus(**result)
    except DataPipelineError as e:
        logger.error(f"Pipeline execution failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.get("/pipeline/status", response_model=List[PipelineRun])
async def get_pipeline_status():
    """Get recent pipeline run status"""
    try:
        pipeline = DataPipeline()
        status_list = pipeline.get_pipeline_status()
        return [PipelineRun(**status) for status in status_list]
    except Exception as e:
        logger.error(f"Failed to get pipeline status: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/pipeline/task/{task_id}")
async def get_task_status(task_id: str):
    """Get status of a specific Celery task"""
    try:
        task_result = celery_app.AsyncResult(task_id)
        
        if task_result.state == "PENDING":
            response = {
                "task_id": task_id,
                "status": "pending",
                "message": "Task is waiting to be processed"
            }
        elif task_result.state == "SUCCESS":
            response = {
                "task_id": task_id,
                "status": "success",
                "result": task_result.result
            }
        elif task_result.state == "FAILURE":
            response = {
                "task_id": task_id,
                "status": "failed",
                "error": str(task_result.info)
            }
        else:
            response = {
                "task_id": task_id,
                "status": task_result.state,
                "message": "Task is being processed"
            }
        
        return response
    except Exception as e:
        logger.error(f"Failed to get task status: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/pipeline/tables")
async def get_available_tables():
    """Get list of available tables for pipeline configuration"""
    # This would typically query SAP HANA metadata
    # For now, returning example tables
    return {
        "tables": [
            {
                "table_name": "CUSTOMER_DATA",
                "suggested_watermark": "LAST_MODIFIED",
                "description": "Customer master data"
            },
            {
                "table_name": "SALES_ORDERS",
                "suggested_watermark": "CREATED_DATE",
                "description": "Sales order transactions"
            },
            {
                "table_name": "INVENTORY",
                "suggested_watermark": "UPDATED_AT",
                "description": "Product inventory data"
            },
            {
                "table_name": "FINANCIAL_DATA",
                "suggested_watermark": "POSTING_DATE",
                "description": "Financial transactions"
            }
        ]
    }

@app.delete("/pipeline/task/{task_id}")
async def cancel_task(task_id: str):
    """Cancel a running task"""
    try:
        celery_app.control.revoke(task_id, terminate=True)
        return {"message": f"Task {task_id} cancelled successfully"}
    except Exception as e:
        logger.error(f"Failed to cancel task: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/pipeline/metrics")
async def get_pipeline_metrics():
    """Get pipeline performance metrics"""
    try:
        # Get recent pipeline runs from Redis
        recent_runs = redis_client.lrange("recent_pipeline_runs", 0, -1)
        runs_data = [json.loads(run) for run in recent_runs]
        
        # Calculate metrics
        total_runs = len(runs_data)
        successful_runs = len([r for r in runs_data if r["status"] == "success"])
        failed_runs = len([r for r in runs_data if r["status"] == "failed"])
        total_records = sum(r["records_processed"] for r in runs_data)
        
        success_rate = (successful_runs / total_runs * 100) if total_runs > 0 else 0
        
        # Group by table
        table_metrics = {}
        for run in runs_data:
            table = run["table_name"]
            if table not in table_metrics:
                table_metrics[table] = {
                    "total_runs": 0,
                    "successful_runs": 0,
                    "total_records": 0,
                    "last_run": None
                }
            
            table_metrics[table]["total_runs"] += 1
            if run["status"] == "success":
                table_metrics[table]["successful_runs"] += 1
            table_metrics[table]["total_records"] += run["records_processed"]
            
            if not table_metrics[table]["last_run"] or run["timestamp"] > table_metrics[table]["last_run"]:
                table_metrics[table]["last_run"] = run["timestamp"]
        
        return {
            "overall": {
                "total_runs": total_runs,
                "successful_runs": successful_runs,
                "failed_runs": failed_runs,
                "success_rate": round(success_rate, 2),
                "total_records_processed": total_records
            },
            "by_table": table_metrics
        }
    except Exception as e:
        logger.error(f"Failed to get metrics: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.api_host,
        port=settings.api_port,
        reload=settings.api_reload
    )