# cPanel Deployment Guide

This document outlines how to deploy the MarketRank API backend to a standard cPanel shared hosting environment. The architecture has been specifically modified to run efficiently without requiring a VPS, persistent daemons, or root access.

## 1. Directory Structure

Do **NOT** upload the entire Laravel project into `public_html`. This is a severe security risk that exposes your `.env` file.

1. Create a folder in your home directory (outside of `public_html`), e.g., `/home/username/marketrank-api`.
2. Upload the entire `services/api` codebase to this folder.
3. The only folder that should be publicly accessible is the `public` folder.

## 2. Setting Up the Web Root (Symlink)

Instead of moving files, create a symlink from your `public_html` directory to the Laravel `public` directory.

Connect via SSH and run:
```bash
ln -s /home/username/marketrank-api/public /home/username/public_html/api
```
This maps `https://yourdomain.com/api` directly to Laravel. The included `public/.htaccess` will handle routing.

## 3. Environment Configuration (.env)

Copy `.env.example` to `.env` inside `/home/username/marketrank-api`.

**Crucial cPanel Settings:**
```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://yourdomain.com/api

# Ensure sessions use secure cookies and database driver
SESSION_DRIVER=database
SESSION_SECURE_COOKIE=true
SESSION_HTTP_ONLY=true
SESSION_LIFETIME=120

# Use standard file/database cache, do not use Redis/Memcached unless explicitly available in cPanel
CACHE_STORE=file
QUEUE_CONNECTION=database
```

Run `php artisan key:generate` to set the `APP_KEY`.

## 4. Cron Job (Background Tasks)

Because cPanel does not allow persistent supervisor daemons (like `queue:work`), all background tasks are batched and processed via cron.

In cPanel -> Cron Jobs, add the following command to run **every minute** (`* * * * *`):
```bash
/usr/local/bin/php /home/username/marketrank-api/artisan schedule:run >> /dev/null 2>&1
```
*(Check with your host if the PHP binary path is different, e.g., `/opt/cpanel/ea-php82/root/usr/bin/php`)*

This cron handles:
- Syncing listings (`sync:process`)
- Pruning old cache/logs (`storage:cleanup`)

## 5. Storage and Permissions

Ensure the storage directories are writable by the web server:
```bash
chmod -R 775 /home/username/marketrank-api/storage
chmod -R 775 /home/username/marketrank-api/bootstrap/cache
```

Run database migrations:
```bash
php artisan migrate --force
```

## 6. Clear Caches for Production

Run the following Artisan commands to optimize the application for production:
```bash
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

## 7. Verifying Deployment

Visit the health check endpoint in your browser:
`https://yourdomain.com/api/v1/health`

It should return a `200 OK` JSON response indicating that the database, cache, and filesystem are working correctly.
