from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    # SAP HANA Configuration
    hana_host: str
    hana_port: int = 30015
    hana_user: str
    hana_password: str
    hana_database: str
    
    # Google BigQuery Configuration
    google_application_credentials: str
    bigquery_project_id: str
    bigquery_dataset_id: str
    
    # Redis Configuration
    redis_host: str = "localhost"
    redis_port: int = 6379
    redis_db: int = 0
    
    # Pipeline Configuration
    batch_size: int = 10000
    max_retries: int = 3
    pipeline_schedule_minutes: int = 30
    log_level: str = "INFO"
    
    # FastAPI Configuration
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    api_reload: bool = True
    
    class Config:
        env_file = ".env"

settings = Settings()