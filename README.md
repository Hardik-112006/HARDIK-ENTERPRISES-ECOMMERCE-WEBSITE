# Hardik Enterprises — Medical Apparel E-Commerce & Enquiry Platform

B2B + B2C medical apparel e-commerce and enquiry platform built with React, TypeScript, Tailwind CSS, Node.js, Express.js, and PostgreSQL.

## Structure
- `hardik_enterprises_schema_and_demo_data.sql` — Existing PostgreSQL schema and demo catalogue
- `backend/` — Express REST API, PostgreSQL integration, authentication, notifications
- `frontend/` — React + TypeScript + Tailwind CSS storefront and admin portal

## Setup
1. Create PostgreSQL database `hardik_enterprises` and run `hardik_enterprises_schema_and_demo_data.sql`.
2. Copy `backend/.env.example` to `backend/.env` and configure `DATABASE_URL`, `JWT_SECRET`, and optional SMTP/WhatsApp settings.
3. Install dependencies:
   - `npm --prefix backend install`
   - `npm --prefix frontend install`
4. Run incremental migrations & seed initial admin:
   - `npm --prefix backend run db:init`
   - `npm --prefix backend run db:seed-admin`
5. Start development servers:
   - `npm run dev:backend`
   - `npm run dev:frontend`
