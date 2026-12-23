# Hyperlocal Fashion Marketplace (v1)

A monorepo connecting local shoppers with verified clothing boutiques in one town — browse nearby shops, reserve for pickup, and manage stock & orders.

## Structure
- `backend/` — Django 5 + DRF + PostgreSQL/PostGIS shared API *(Stage 1 — complete)*
- `frontend/shop/` — React shop owner dashboard *(Stage 2 — complete)*
- `frontend/customer/` — React customer web storefront *(Stage 3 — complete)*
- `mobile/` — Flutter Android-first mobile app *(Stage 4 — complete; see `mobile/README.md`)*
- `deploy/` & `docs/aws-deployment.md` — AWS deployment configs & guide *(Stage 5 — complete)*

## Quickstart (Backend + Shop Dashboard)

1. Copy env files:
   ```powershell
   Copy-Item .env.example .env
   Copy-Item backend\.env.example backend\.env
   Copy-Item frontend\shop\.env.example frontend\shop\.env
   ```
   Edit `backend\.env` and set a strong `SECRET_KEY` and matching `DB_PASSWORD` (same as `POSTGRES_PASSWORD` in root `.env`).

2. Start PostGIS, Django API, and Shop Owner Dashboard:
   ```powershell
   docker compose up -d --build
   ```

3. Seed demo data:
   ```powershell
   docker compose exec backend python manage.py seed_marketplace
   ```

4. Run backend tests (including concurrent overselling protection):
   ```powershell
   docker compose exec backend python manage.py test tests --verbosity=2
   ```

5. Explore:
   - Customer Web Storefront: `http://localhost:5174`
   - Shop Owner Dashboard: `http://localhost:5173`
   - API docs (Swagger): `http://localhost:8001/api/docs/`
   - Django Admin: `http://localhost:8001/admin/`
