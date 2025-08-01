from celery import Celery
from celery.schedules import crontab
from backend.config import settings
from backend.pipeline.data_pipeline import DataPipeline
from typing import Dict, Any
import json
from loguru import logger

# Initialize Celery
celery_app = Celery(
    "data_pipeline_scheduler",
    broker=f"redis://{settings.redis_host}:{settings.redis_port}/{settings.redis_db}",
    backend=f"redis://{settings.redis_host}:{settings.redis_port}/{settings.redis_db}"
)

# Celery configuration
celery_app.conf.update(
    task_serializer='json',
    accept_content=['json'],
    result_serializer='json',
    timezone='UTC',
    enable_utc=True,
    result_expires=3600,
)

@celery_app.task(bind=True, max_retries=settings.max_retries)
def run_table_pipeline(self, table_config: Dict[str, Any]):
    """Celery task to run pipeline for a specific table"""
    try:
        pipeline = DataPipeline()
        result = pipeline.run_pipeline(table_config)
        logger.info(f"Pipeline completed for {table_config['table_name']}: {result}")
        return result
    except Exception as e:
        logger.error(f"Pipeline task failed: {str(e)}")
        if self.request.retries < settings.max_retries:
            logger.info(f"Retrying task (attempt {self.request.retries + 1})")
            raise self.retry(countdown=60 * (self.request.retries + 1))
        else:
            logger.error(f"Task failed after {settings.max_retries} retries")
            raise

@celery_app.task
def run_all_pipelines():
    """Run all configured pipelines"""
    # Example table configurations - customize based on your needs
    table_configs = [
        {
            "table_name": "CUSTOMER_DATA",
            "watermark_column": "LAST_MODIFIED",
            "target_table": "customer_data"
        },
        {
            "table_name": "SALES_ORDERS",
            "watermark_column": "CREATED_DATE",
            "target_table": "sales_orders"
        },
        {
            "table_name": "INVENTORY",
            "watermark_column": "UPDATED_AT",
            "target_table": "inventory"
        }
    ]
    
    results = []
    for config in table_configs:
        try:
            result = run_table_pipeline.delay(config)
            results.append({
                "table": config["table_name"],
                "task_id": result.id,
                "status": "submitted"
            })
        except Exception as e:
            logger.error(f"Failed to submit task for {config['table_name']}: {str(e)}")
            results.append({
                "table": config["table_name"],
                "status": "failed",
                "error": str(e)
            })
    
    return results

# Periodic task schedule
celery_app.conf.beat_schedule = {
    'run-pipeline-every-30-minutes': {
        'task': 'backend.scheduler.run_all_pipelines',
        'schedule': crontab(minute=f'*/{settings.pipeline_schedule_minutes}'),
    },
}

if __name__ == "__main__":
    celery_app.start()