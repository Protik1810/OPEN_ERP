# WTL ERP System - Deployment Guide

## System Requirements

| Component  | Requirement  |
| ---------- | ------------ |
| Node.js    | v18+         |
| PostgreSQL | v14+         |
| Redis      | v6+          |
| Memory     | 2GB minimum  |
| Storage    | 10GB minimum |

## Quick Start (Development)

```bash
# Clone repository
git clone <repo-url>
cd ERP_WTL

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your database credentials

# Initialize database
npm run db:sync
npm run db:seed

# Start development server
npm run dev
```

## Production Deployment

### Option 1: Docker (Recommended)

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f app
```

### Option 2: Manual Deployment

1. **Set up PostgreSQL database**

   ```sql
   CREATE DATABASE wtl_erp;
   CREATE USER erp_user WITH PASSWORD 'your_password';
   GRANT ALL PRIVILEGES ON DATABASE wtl_erp TO erp_user;
   ```

2. **Set up Redis**

   ```bash
   sudo systemctl start redis
   ```

3. **Configure environment**

   ```env
   NODE_ENV=production
   PORT=3000
   DATABASE_URL=postgresql://erp_user:password@localhost:5432/wtl_erp
   REDIS_URL=redis://localhost:6379
   SESSION_SECRET=your-secure-secret-key
   ```

4. **Run migrations and seed**

   ```bash
   npm run db:sync
   npm run db:seed
   ```

5. **Start with PM2**
   ```bash
   npm install -g pm2
   pm2 start server.js --name wtl-erp
   pm2 save
   ```

### Nginx Reverse Proxy

```nginx
server {
    listen 80;
    server_name erp.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Default Credentials

| Role  | Email         | Password |
| ----- | ------------- | -------- |
| Admin | admin@wtl.com | admin123 |

**⚠️ Change default passwords immediately after first login!**

## Troubleshooting

| Issue                   | Solution                                          |
| ----------------------- | ------------------------------------------------- |
| EADDRINUSE              | Kill existing process: `taskkill /F /IM node.exe` |
| DB Connection Failed    | Check PostgreSQL service and credentials          |
| Redis Connection Failed | Check Redis service is running                    |
| Login Fails             | Verify session secret is set                      |

## Backup & Restore

```bash
# Backup database
pg_dump wtl_erp > backup.sql

# Restore database
psql wtl_erp < backup.sql
```
