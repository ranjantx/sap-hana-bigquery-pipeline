#!/bin/bash

# GitHub Repository Setup Script
# This script initializes Git, adds all files, and pushes to GitHub

echo "🚀 Setting up GitHub repository for SAP HANA to BigQuery Pipeline..."

# Check if git is installed
if ! command -v git &> /dev/null; then
    echo "❌ Git is not installed. Please install Git first."
    exit 1
fi

# Set repository details
GITHUB_USERNAME="ranjantx"
REPO_NAME="sap-hana-bigquery-pipeline"
REMOTE_URL="https://github.com/${GITHUB_USERNAME}/${REPO_NAME}.git"

echo "📁 Repository: ${REMOTE_URL}"

# Initialize git repository if not already initialized
if [ ! -d ".git" ]; then
    echo "🔧 Initializing Git repository..."
    git init
    echo "✅ Git repository initialized"
else
    echo "✅ Git repository already exists"
fi

# Configure git user (you may want to customize this)
echo "👤 Configuring Git user..."
git config user.name "Ranjan Kumar"
git config user.email "ranjan@ranjantx.com"

# Add all files to staging
echo "📂 Adding all files to Git..."
git add .

# Check if there are any changes to commit
if git diff --staged --quiet; then
    echo "⚠️  No changes to commit"
else
    # Create initial commit
    echo "💬 Creating initial commit..."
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

    echo "✅ Initial commit created"
fi

# Check if remote origin exists
if git remote get-url origin &> /dev/null; then
    echo "🔗 Remote origin already exists"
    git remote set-url origin ${REMOTE_URL}
else
    echo "🔗 Adding remote origin..."
    git remote add origin ${REMOTE_URL}
fi

echo "🌐 Remote URL set to: ${REMOTE_URL}"

# Set default branch to main
git branch -M main

echo "📤 Pushing to GitHub..."
echo "⚠️  You may be prompted for GitHub credentials"
echo "💡 Consider using a Personal Access Token for authentication"

# Push to GitHub
if git push -u origin main; then
    echo ""
    echo "🎉 SUCCESS! Repository has been pushed to GitHub!"
    echo "🔗 Visit your repository at: https://github.com/${GITHUB_USERNAME}/${REPO_NAME}"
    echo ""
    echo "📋 Next steps:"
    echo "1. Visit GitHub and verify all files are uploaded"
    echo "2. Set up repository secrets for CI/CD pipeline"
    echo "3. Configure branch protection rules"
    echo "4. Add collaborators if needed"
    echo "5. Create issues/projects for tracking"
    echo ""
    echo "🔐 Required GitHub Secrets for CI/CD:"
    echo "   - HANA_HOST, HANA_PORT, HANA_USER, HANA_PASSWORD, HANA_DATABASE"
    echo "   - GOOGLE_APPLICATION_CREDENTIALS_JSON, BIGQUERY_PROJECT_ID, BIGQUERY_DATASET_ID"
    echo "   - DOCKER_USERNAME, DOCKER_PASSWORD"
    echo "   - SNYK_TOKEN (optional, for security scanning)"
else
    echo ""
    echo "❌ Failed to push to GitHub"
    echo "💡 Possible solutions:"
    echo "1. Make sure the repository exists on GitHub"
    echo "2. Check your GitHub authentication (username/token)"
    echo "3. Ensure you have push permissions to the repository"
    echo "4. Try creating the repository first: https://github.com/new"
    echo ""
    echo "🔧 Manual setup:"
    echo "   git remote set-url origin ${REMOTE_URL}"
    echo "   git push -u origin main"
fi