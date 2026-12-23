# AWS Deployment Guide (Stage 5)

Production setup using **EC2 (Ubuntu)**, **RDS PostgreSQL with PostGIS**, **S3** (product & shop photos), **Gunicorn**, **Nginx**, and **free HTTPS via Let's Encrypt / Certbot**.

> **Safety & Cost Note:** None of these resources are created automatically. You only pay once *you* launch them in your own AWS account.

---

## Architecture

```mermaid
flowchart LR
    U["Shoppers / Owners (Web & Flutter)"] -->|HTTPS 443| N["EC2: Nginx"]
    N -->|"yourdomain.com"| CW["Customer Web (dist/)"]
    N -->|"shop.yourdomain.com"| SW["Shop Dashboard (dist/)"]
    N -->|"api.yourdomain.com"| G["Gunicorn -> Django REST API"]
    G -->|"Private 5432"| RDS["RDS PostgreSQL + PostGIS"]
    G -->|"HTTPS (boto3)"| S3["Amazon S3 (media/)"]
    U -->|"Public GET images"| S3
```

---

## Step 0 — Set an AWS Budget Alert First (\$0)

Before launching anything:
1. Open **AWS Billing and Cost Management → Budgets → Create budget**.
2. Choose **Zero spend** or **Monthly cost budget** (e.g., **\$10/month**).
3. Add your email to alert at **50%**, **80%**, and **100%**.

> **Cheaper starter option:** If you want the lowest possible monthly bill while testing with early boutiques, you can run **PostGIS inside Docker on a single EC2 instance** first, then move to managed RDS once orders grow.

---

## Step 1 — Create the S3 Bucket (Photos)

1. Open **S3 → Create bucket**:
   - Name: globally unique, e.g. `my-town-fashion-media`
   - Region: pick the closest region (e.g. `ap-south-1` Mumbai)
2. Under **Permissions**:
   - Uncheck *Block public access to buckets and objects granted through new public bucket or access point policies* **only if** serving photos directly from S3 (recommended alternative for strict privacy: keep Block Public Access **ON** and put **CloudFront** in front of S3, setting `AWS_S3_CUSTOM_DOMAIN`).
   - Paste [s3-bucket-policy-example.json](../deploy/s3-bucket-policy-example.json) with your bucket name replaced.
   - Paste [s3-cors.json](../deploy/s3-cors.json) under **CORS** with your real domains.
3. Open **IAM → Policies → Create policy** and paste [s3-iam-policy-example.json](../deploy/s3-iam-policy-example.json) (replace bucket name).
4. Create an IAM user (e.g. `fashion-market-s3-user`) with **only that policy attached**, then generate an access key for `backend/.env` on EC2.

---

## Step 2 — Launch RDS PostgreSQL + Enable PostGIS

1. Open **RDS → Create database**:
   - Engine: **PostgreSQL 16**
   - Template: **Free tier** (when eligible) or `db.t4g.micro`
   - DB name: `fashion_market`
   - Master username: `fashion_admin` (use a strong random password)
   - **Public access:** **No** (keep DB private!)
   - **Backups:** Enable automated backups (7 days recommended)
2. **Security Group (important!):**
   - Edit the RDS inbound rules so port **5432** allows traffic **ONLY** from your EC2 instance's Security Group ID (never `0.0.0.0/0`).
3. Once RDS is created, copy its **Endpoint** (`...rds.amazonaws.com`) for `DB_HOST`.
4. After launching EC2 (Step 3), connect from EC2 and enable PostGIS:
   ```bash
   sudo apt install -y postgresql-client
   psql -h YOUR_RDS_ENDPOINT -U fashion_admin -d fashion_market -c "CREATE EXTENSION IF NOT EXISTS postgis;"
   psql -h YOUR_RDS_ENDPOINT -U fashion_admin -d fashion_market -c "SELECT PostGIS_Version();"
   ```

---

## Step 3 — Launch EC2 (Ubuntu 24.04 LTS)

1. Open **EC2 → Launch instance**:
   - OS: **Ubuntu Server 24.04 LTS**
   - Size: `t3.small` (2 GB RAM — comfortable for building React apps + running Gunicorn). On `t3.micro` (1 GB), add a 2 GB swap file before running `npm run build`.
   - Storage: 20 GB gp3
   - **Security Group inbound rules:**
     - `SSH (22)` → **My IP only**
     - `HTTP (80)` → `0.0.0.0/0`
     - `HTTPS (443)` → `0.0.0.0/0`
2. Attach an **Elastic IP** so the server IP never changes after reboot.
3. Point your DNS `A` records to that Elastic IP:
   - `yourdomain.com` → Elastic IP
   - `www.yourdomain.com` → Elastic IP
   - `shop.yourdomain.com` → Elastic IP
   - `api.yourdomain.com` → Elastic IP

---

## Step 4 — Prepare the Server

SSH into EC2:
```bash
ssh -i your-key.pem ubuntu@YOUR_ELASTIC_IP
```

Install system dependencies (GeoDjango/PostGIS libs, Python 3.12, Node 22, Nginx, Certbot):
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl nginx certbot python3-certbot-nginx \
  python3-venv python3-dev build-essential libpq-dev \
  binutils libproj-dev gdal-bin libgdal-dev libgeos-dev

# Install Node.js 22 LTS (for building the two React apps)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

Clone your private/public GitHub repo:
```bash
sudo mkdir -p /srv/fashion-marketplace
sudo chown ubuntu:ubuntu /srv/fashion-marketplace
git clone https://github.com/YOUR_USER/fashion-marketplace.git /srv/fashion-marketplace
cd /srv/fashion-marketplace
```

Create the Python virtual environment:
```bash
python3 -m venv /srv/fashion-marketplace/backend/.venv
```

Create production `.env` files (never commit them!):
```bash
cp backend/.env.prod.example backend/.env
nano backend/.env   # Fill in SECRET_KEY, RDS creds, S3 creds, and real domains

cat <<'EOF' > frontend/shop/.env
VITE_API_BASE_URL=https://api.yourdomain.com/api/v1
VITE_BRAND_NAME=Your Brand
EOF

cat <<'EOF' > frontend/customer/.env
VITE_API_BASE_URL=https://api.yourdomain.com/api/v1
VITE_BRAND_NAME=Your Brand
VITE_DEFAULT_LAT=12.9719
VITE_DEFAULT_LNG=77.6412
EOF
```

Generate a strong `SECRET_KEY`:
```bash
python3 -c "import secrets; print(secrets.token_urlsafe(64))"
```

---

## Step 5 — Configure Gunicorn, Nginx & HTTPS

1. Install Gunicorn systemd service:
   ```bash
   sudo cp deploy/gunicorn.service /etc/systemd/system/gunicorn-fashion.service
   sudo systemctl daemon-reload
   sudo systemctl enable gunicorn-fashion
   ```
2. Run the deploy script (installs prod deps, migrates, collects static, builds both React apps, starts Gunicorn):
   ```bash
   chmod +x deploy/deploy.sh
   bash deploy/deploy.sh
   ```
3. Create your first Django Admin account:
   ```bash
   cd /srv/fashion-marketplace/backend
   DJANGO_SETTINGS_MODULE=config.settings.prod .venv/bin/python manage.py createsuperuser
   ```
4. Enable Nginx config (replace `yourdomain.com` first!):
   ```bash
   sudo cp deploy/nginx.conf /etc/nginx/sites-available/fashion-marketplace
   sudo nano /etc/nginx/sites-available/fashion-marketplace
   sudo ln -s /etc/nginx/sites-available/fashion-marketplace /etc/nginx/sites-enabled/
   sudo rm -f /etc/nginx/sites-enabled/default
   sudo nginx -t && sudo systemctl reload nginx
   ```
5. Enable free HTTPS SSL certificates (auto-renews!):
   ```bash
   sudo certbot --nginx \
     -d yourdomain.com \
     -d www.yourdomain.com \
     -d shop.yourdomain.com \
     -d api.yourdomain.com
   ```
6. Verify everything:
   - `https://api.yourdomain.com/api/v1/health/` → `{"status": "ok"}`
   - `https://api.yourdomain.com/admin/` → log in with your superuser
   - `https://shop.yourdomain.com` → Shop Owner Dashboard
   - `https://yourdomain.com` → Customer Storefront

For future updates, just push to GitHub and run `bash deploy/deploy.sh` on EC2.

---

## Step 6 — Point the Flutter Android App to Production

1. Remove `android:usesCleartextTraffic="true"` from `mobile/android/app/src/main/AndroidManifest.xml` (production uses HTTPS).
2. Build a signed release APK/AAB:
   ```powershell
   cd mobile
   flutter build appbundle --release --dart-define=API_BASE_URL=https://api.yourdomain.com/api/v1
   ```

---

## Pre-Launch Security Checklist

- [ ] `DEBUG=False` and unique 64+ char `SECRET_KEY` in `backend/.env`
- [ ] Zero `.env` files committed to Git (`git status` / `git ls-files`)
- [ ] RDS port `5432` restricted **strictly** to the EC2 Security Group
- [ ] EC2 SSH port `22` restricted to your IP only
- [ ] IAM user for S3 has least-privilege policy (`media/*` only)
- [ ] Automated RDS backups turned ON
- [ ] AWS Budget email alert configured
- [ ] HTTPS active & `SECURE_SSL_REDIRECT=True`
- [ ] Test one real end-to-end order, pickup code verification, and image upload on production
