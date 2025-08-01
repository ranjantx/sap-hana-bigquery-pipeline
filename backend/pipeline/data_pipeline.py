from pyspark.sql import SparkSession
from pyspark.sql.functions import col, max as spark_max, current_timestamp, lit
from pyspark.sql.types import StructType, StructField, StringType, IntegerType, TimestampType
from google.cloud import bigquery
from google.cloud.exceptions import NotFound
import pandas as pd
from typing import Optional, Dict, Any, List
from loguru import logger
from datetime import datetime
import redis
import json
from backend.config import settings

class DataPipelineError(Exception):
    """Custom exception for data pipeline errors"""
    pass

class SAPHANAConnector:
    """Handles SAP HANA database connections and operations"""
    
    def __init__(self):
        self.connection_string = f"jdbc:sap://{settings.hana_host}:{settings.hana_port}"
        self.spark = None
        self.redis_client = redis.Redis(
            host=settings.redis_host,
            port=settings.redis_port,
            db=settings.redis_db,
            decode_responses=True
        )
    
    def get_spark_session(self) -> SparkSession:
        """Initialize and return Spark session with SAP HANA configuration"""
        try:
            if not self.spark:
                self.spark = SparkSession.builder \
                    .appName("SAP_HANA_to_BigQuery_Pipeline") \
                    .config("spark.jars", "path/to/ngdbc.jar") \
                    .config("spark.sql.adaptive.enabled", "true") \
                    .config("spark.sql.adaptive.coalescePartitions.enabled", "true") \
                    .getOrCreate()
                
                logger.info("Spark session initialized successfully")
            return self.spark
        except Exception as e:
            logger.error(f"Failed to initialize Spark session: {str(e)}")
            raise DataPipelineError(f"Spark initialization failed: {str(e)}")
    
    def get_last_watermark(self, table_name: str, watermark_column: str) -> Optional[str]:
        """Get the last processed watermark from Redis"""
        try:
            key = f"watermark:{table_name}:{watermark_column}"
            watermark = self.redis_client.get(key)
            logger.info(f"Retrieved watermark for {table_name}: {watermark}")
            return watermark
        except Exception as e:
            logger.error(f"Failed to get watermark: {str(e)}")
            return None
    
    def update_watermark(self, table_name: str, watermark_column: str, watermark_value: str):
        """Update the watermark in Redis"""
        try:
            key = f"watermark:{table_name}:{watermark_column}"
            self.redis_client.set(key, watermark_value)
            logger.info(f"Updated watermark for {table_name}: {watermark_value}")
        except Exception as e:
            logger.error(f"Failed to update watermark: {str(e)}")
            raise DataPipelineError(f"Watermark update failed: {str(e)}")
    
    def read_incremental_data(self, table_name: str, watermark_column: str, 
                            batch_size: Optional[int] = None) -> Optional[Any]:
        """Read incremental data from SAP HANA"""
        try:
            spark = self.get_spark_session()
            batch_size = batch_size or settings.batch_size
            
            # Get last watermark
            last_watermark = self.get_last_watermark(table_name, watermark_column)
            
            # Build query
            base_query = f"(SELECT * FROM {table_name}"
            if last_watermark:
                query = f"{base_query} WHERE {watermark_column} > '{last_watermark}' ORDER BY {watermark_column} LIMIT {batch_size}) as subquery"
            else:
                query = f"{base_query} ORDER BY {watermark_column} LIMIT {batch_size}) as subquery"
            
            # Read data
            df = spark.read \
                .format("jdbc") \
                .option("url", self.connection_string) \
                .option("dbtable", query) \
                .option("user", settings.hana_user) \
                .option("password", settings.hana_password) \
                .option("driver", "com.sap.db.jdbc.Driver") \
                .load()
            
            if df.count() == 0:
                logger.info(f"No new data found in {table_name}")
                return None
            
            logger.info(f"Read {df.count()} records from {table_name}")
            return df
            
        except Exception as e:
            logger.error(f"Failed to read data from {table_name}: {str(e)}")
            raise DataPipelineError(f"Data read failed: {str(e)}")

class BigQueryConnector:
    """Handles Google BigQuery operations"""
    
    def __init__(self):
        try:
            self.client = bigquery.Client(project=settings.bigquery_project_id)
            self.dataset_id = settings.bigquery_dataset_id
            logger.info("BigQuery client initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize BigQuery client: {str(e)}")
            raise DataPipelineError(f"BigQuery initialization failed: {str(e)}")
    
    def create_table_if_not_exists(self, table_name: str, schema: List[bigquery.SchemaField]):
        """Create BigQuery table if it doesn't exist"""
        try:
            table_id = f"{settings.bigquery_project_id}.{self.dataset_id}.{table_name}"
            
            try:
                self.client.get_table(table_id)
                logger.info(f"Table {table_name} already exists")
            except NotFound:
                table = bigquery.Table(table_id, schema=schema)
                table = self.client.create_table(table)
                logger.info(f"Created table {table_name}")
                
        except Exception as e:
            logger.error(f"Failed to create table {table_name}: {str(e)}")
            raise DataPipelineError(f"Table creation failed: {str(e)}")
    
    def load_data(self, df: Any, table_name: str, write_disposition: str = "WRITE_APPEND"):
        """Load data to BigQuery"""
        try:
            # Convert Spark DataFrame to Pandas
            pandas_df = df.toPandas()
            
            table_id = f"{settings.bigquery_project_id}.{self.dataset_id}.{table_name}"
            
            job_config = bigquery.LoadJobConfig(
                write_disposition=write_disposition,
                autodetect=True
            )
            
            job = self.client.load_table_from_dataframe(
                pandas_df, table_id, job_config=job_config
            )
            
            job.result()  # Wait for the job to complete
            
            logger.info(f"Loaded {len(pandas_df)} rows to {table_name}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to load data to {table_name}: {str(e)}")
            raise DataPipelineError(f"Data load failed: {str(e)}")

class DataPipeline:
    """Main data pipeline orchestrator"""
    
    def __init__(self):
        self.hana_connector = SAPHANAConnector()
        self.bq_connector = BigQueryConnector()
        self.redis_client = redis.Redis(
            host=settings.redis_host,
            port=settings.redis_port,
            db=settings.redis_db,
            decode_responses=True
        )
    
    def run_pipeline(self, table_config: Dict[str, Any]) -> Dict[str, Any]:
        """Run the complete data pipeline for a table"""
        table_name = table_config["table_name"]
        watermark_column = table_config["watermark_column"]
        target_table = table_config.get("target_table", table_name)
        
        pipeline_run_id = f"{table_name}_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        
        try:
            # Log pipeline start
            logger.info(f"Starting pipeline for {table_name} - Run ID: {pipeline_run_id}")
            
            # Read incremental data
            df = self.hana_connector.read_incremental_data(table_name, watermark_column)
            
            if df is None:
                return {
                    "status": "success",
                    "message": "No new data to process",
                    "records_processed": 0,
                    "run_id": pipeline_run_id
                }
            
            # Add metadata columns
            df = df.withColumn("pipeline_run_id", lit(pipeline_run_id)) \
                   .withColumn("processed_at", current_timestamp())
            
            # Load to BigQuery
            success = self.bq_connector.load_data(df, target_table)
            
            if success:
                # Update watermark
                max_watermark = df.agg(spark_max(col(watermark_column))).collect()[0][0]
                if max_watermark:
                    self.hana_connector.update_watermark(table_name, watermark_column, str(max_watermark))
                
                records_processed = df.count()
                
                # Log success
                self.log_pipeline_run(pipeline_run_id, table_name, "success", records_processed)
                
                return {
                    "status": "success",
                    "message": f"Successfully processed {records_processed} records",
                    "records_processed": records_processed,
                    "run_id": pipeline_run_id,
                    "last_watermark": str(max_watermark)
                }
            
        except Exception as e:
            logger.error(f"Pipeline failed for {table_name}: {str(e)}")
            self.log_pipeline_run(pipeline_run_id, table_name, "failed", 0, str(e))
            raise DataPipelineError(f"Pipeline execution failed: {str(e)}")
    
    def log_pipeline_run(self, run_id: str, table_name: str, status: str, 
                        records_processed: int, error_message: str = None):
        """Log pipeline run details to Redis"""
        try:
            log_data = {
                "run_id": run_id,
                "table_name": table_name,
                "status": status,
                "records_processed": records_processed,
                "timestamp": datetime.now().isoformat(),
                "error_message": error_message
            }
            
            key = f"pipeline_log:{run_id}"
            self.redis_client.setex(key, 86400 * 7, json.dumps(log_data))  # Keep for 7 days
            
            # Also maintain a recent runs list
            recent_runs_key = "recent_pipeline_runs"
            self.redis_client.lpush(recent_runs_key, json.dumps(log_data))
            self.redis_client.ltrim(recent_runs_key, 0, 99)  # Keep last 100 runs
            
        except Exception as e:
            logger.error(f"Failed to log pipeline run: {str(e)}")
    
    def get_pipeline_status(self) -> List[Dict[str, Any]]:
        """Get recent pipeline run status"""
        try:
            recent_runs = self.redis_client.lrange("recent_pipeline_runs", 0, 9)  # Last 10 runs
            return [json.loads(run) for run in recent_runs]
        except Exception as e:
            logger.error(f"Failed to get pipeline status: {str(e)}")
            return []