# GitHub Repository Setup Instructions

## Quick Setup (Automated)

### Windows:
```cmd
setup_github.bat
```

### Linux/macOS:
```bash
chmod +x setup_github.sh
./setup_github.sh
```

## Manual Setup

### 1. Create Repository on GitHub
1. Go to https://github.com/new
2. Repository name: `sap-hana-bigquery-pipeline`
3. Description: "SAP HANA to BigQuery data pipeline with FastAPI and React"
4. Set to Public or Private as needed
5. Don't initialize with README (we have one)
6. Click "Create repository"

### 2. Initialize Local Git Repository
```bash
# Navigate to project directory
cd c:\Users\RanjanKumar\Projects\dataanalytic

# Initialize git (if not already done)
git init

# Configure user
git config user.name "Ranjan Kumar"
git config user.email "your-email@example.com"
```

### 3. Add Remote Repository
```bash
# Add remote origin
git remote add origin https://github.com/ranjantx/sap-hana-bigquery-pipeline.git

# Verify remote
git remote -v
```

### 4. Add Files and Commit
```bash
# Add all files
git add .

# Create initial commit
git commit -m "Initial commit: SAP HANA to BigQuery data pipeline

- Complete data engineering pipeline with PySpark for SAP HANA to BigQuery ETL
- FastAPI backend with comprehensive REST API endpoints  
- Modern React frontend with Material-UI components
- Celery-based task scheduling and distributed processing
- Redis for watermark storage and caching
- Docker containerization with multi-service orchestration
- GitHub Actions CI/CD pipeline with automated testing and deployment
- Comprehensive error handling and retry mechanisms
- Real-time monitoring, metrics, and analytics dashboard
- Incremental data loading with watermark-based tracking
- Production-ready configuration with security best practices
- Complete documentation and setup instructions

Features:
✅ ETL Pipeline with incremental loading
✅ Web-based pipeline management interface  
✅ Automated scheduling and monitoring
✅ Docker deployment ready
✅ CI/CD pipeline with GitHub Actions
✅ Comprehensive error handling
✅ Real-time status tracking and metrics
✅ Production-ready architecture"
```

### 5. Push to GitHub
```bash
# Set main branch
git branch -M main

# Push to GitHub
git push -u origin main
```

## Post-Setup Configuration

### 1. Repository Settings

#### Branch Protection:
1. Go to Settings → Branches
2. Add rule for `main` branch:
   - ☑️ Require pull request reviews before merging
   - ☑️ Require status checks to pass before merging
   - ☑️ Require branches to be up to date before merging
   - ☑️ Include administrators

#### Repository Secrets:
Go to Settings → Secrets and variables → Actions

**Required Secrets:**
```
HANA_HOST=your-hana-server.company.com
HANA_PORT=30015
HANA_USER=your_username
HANA_PASSWORD=your_secure_password
HANA_DATABASE=your_database_name
GOOGLE_APPLICATION_CREDENTIALS_JSON={"type":"service_account",...}
BIGQUERY_PROJECT_ID=your-gcp-project-id
BIGQUERY_DATASET_ID=your_dataset_id
REDIS_HOST=your-redis-host
REDIS_PORT=6379
DOCKER_USERNAME=your_docker_username
DOCKER_PASSWORD=your_docker_password
```

**Optional Secrets:**
```
SNYK_TOKEN=your_snyk_token_for_security_scanning
SLACK_WEBHOOK=your_slack_webhook_for_notifications
```

### 2. Enable GitHub Actions
1. Go to Actions tab
2. Enable Actions for this repository
3. The workflow will automatically run on next push

### 3. Repository Topics
Add relevant topics to help others discover your project:
- `data-engineering`
- `sap-hana`
- `bigquery`
- `fastapi`
- `react`
- `pyspark`
- `etl-pipeline`
- `docker`
- `celery`

### 4. Create Issues/Projects (Optional)
Set up project management:
1. Go to Projects → New project
2. Create issues for features/bugs
3. Set up milestones for releases

## Troubleshooting

### Authentication Issues
If you encounter authentication problems:

1. **Use Personal Access Token:**
   ```bash
   # Use token instead of password
   git remote set-url origin https://YOUR_USERNAME:YOUR_TOKEN@github.com/ranjantx/sap-hana-bigquery-pipeline.git
   ```

2. **SSH Setup:**
   ```bash
   # Generate SSH key (if not exists)
   ssh-keygen -t ed25519 -C "your-email@example.com"
   
   # Add to GitHub: Settings → SSH and GPG keys
   # Change remote to SSH
   git remote set-url origin git@github.com:ranjantx/sap-hana-bigquery-pipeline.git
   ```

### Repository Already Exists
If repository exists with different content:
```bash
# Force push (use with caution)
git push -u origin main --force

# Or create new branch
git checkout -b initial-upload
git push -u origin initial-upload
```

### Large Files
If you have large files (>100MB):
```bash
# Install Git LFS
git lfs install

# Track large files
git lfs track "*.jar"
git lfs track "drivers/*"

# Add .gitattributes
git add .gitattributes
git commit -m "Add Git LFS tracking"
```

## Verification

After successful setup, verify:
1. ✅ All files visible on GitHub
2. ✅ Actions tab shows workflows
3. ✅ README displays properly
4. ✅ Repository secrets configured
5. ✅ Branch protection enabled

Repository URL: https://github.com/ranjantx/sap-hana-bigquery-pipeline