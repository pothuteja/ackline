# Ackline — Real-Time Incident & SLA Platform

Ackline is a full-stack incident response and SLA tracking platform built with **Angular 22** (Standalone Components + Signals) and **Supabase** (PostgreSQL, Auth, Row-Level Security, and Realtime WebSockets).

## Key Features
- **Live Incident Queue & KPI Bar:** Real-time open, P1 critical, SLA-breached, and resolved counters with `tabular-nums` ticking SLA countdowns.
- **URL-Synced Filtering:** Search, status, and severity filters persist across reloads and shareable URLs.
- **Slide-Over Detail Drawer & Audit Trail:** Status transitions and assignee changes automatically append structured audit entries to the incident timeline.
- **Real-Time Multi-Client Sync:** PostgreSQL changes broadcast over Supabase Realtime WebSockets so open tabs update without refreshing.
- **Role-Based Access Control (RBAC):** `admin`, `agent`, and `reporter` permissions enforced at both the Angular route/UI layer and PostgreSQL Row-Level Security (RLS).
- **Configurable SLA Policies:** Admins can update P1/P2/P3 response and resolution targets directly from `/sla-policies`.

## Tech Stack
- **Frontend:** Angular 22, TypeScript (Strict Mode), Signals, Reactive Forms, Custom CSS Design Tokens
- **Backend & Database:** Supabase PostgreSQL, Row-Level Security (RLS), Triggers & Sequences, Supabase Auth, Supabase Realtime
- **Hosting:** Vercel

## Local Development
1. Clone the repository and install dependencies:
   ```bash
   npm install