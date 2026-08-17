# ==========================================
# ENTERPRISE BACKEND DOCKERFILE
# ==========================================
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y gcc sqlite3 libsqlite3-dev && rm -rf /var/lib/apt/lists/*

# Copy backend requirements and install
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
# Install gunicorn for enterprise production server
RUN pip install --no-cache-dir gunicorn

# Create directories for volumes
RUN mkdir -p /app/uploads /app/processed_data

# Give permissions to a non-root user for security
RUN useradd -m -u 1000 user
RUN chown -R user:user /app
USER user

# Copy backend code
COPY --chown=user:user . .

# Set environment variables for production
ENV PYTHONUNBUFFERED=1
ENV PORT=8000

EXPOSE 8000

# Run FastAPI using Gunicorn with Uvicorn workers for high concurrency
CMD ["gunicorn", "app.main:app", "--workers", "4", "--worker-class", "uvicorn.workers.UvicornWorker", "--bind", "0.0.0.0:8000"]
