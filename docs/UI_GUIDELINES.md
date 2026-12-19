# UI & Design System Guidelines - Court Booking API

You are working on the internal web dashboard for **Court Booking API**, built with **Bootstrap 5** and **vanilla JavaScript** consuming the REST API (`/api/**`). Thymeleaf remains optional for server-rendered pages that don't need client-side data. Follow this design system strictly whenever creating or modifying HTML, CSS, JavaScript, or UI components.

## 🎨 Color Palette ("Night Pitch" / *Cancha Nocturna*)

Use a clean, high-contrast light base optimized for indoor complex staff working long shifts, paired with soccer-inspired accents and referee-card semantics for operational alerts.

### Core Brand & Surface Colors
- **Primary (`--bs-primary`):** `#15803D` (Pitch Green) — Primary buttons (*New Reservation*), active navigation states, key borders.
- **Primary Dark / Hover:** `#0F5132` (Night Turf) — Navbar background, table headers, button hover states.
- **Accent / Highlight:** `#84CC16` (Floodlight Lime) — Active/Live match indicators (`LIVE`), top navbar accent border, subtle highlights.
- **Page Background (`--bs-body-bg`):** `#F8FAFC` (Chalk White) — Main viewport background to reduce eye strain.
- **Card / Surface Background:** `#FFFFFF` (Locker Room White) — Dashboard cards, modals, and data tables with `1px solid #E2E8F0` borders.
- **Primary Text (`--bs-body-color`):** `#0F172A` (Tactical Slate) — Client names, match time slots, total prices.
- **Secondary Text:** `#475569` (Bleacher Gray) — Phone numbers, form labels, secondary metadata.

### Operational & Payment Status Semantics
Apply consistent badge and alert styling across the live dashboard and reservation tables:
- **Paid (`PAID`) / Available Court:** Background `#DCFCE7` | Text `#166534`
- **Deposit Paid (`DEPOSIT_PAID`) / Ending Soon Alert:** Background `#FEF3C7` | Text `#92400E` | Border `#F59E0B`
- **Pending Payment (`PENDING`) / Overdue Slot Alert:** Background `#FEE2E2` | Text `#991B1B` | Border `#EF4444`
- **Completed / Archived (`is_completed = true`):** Background `#F1F5F9` | Text `#64748B`

---

## 🧩 Bootstrap & CSS Integration Rules

1. **Override via CSS Variables:** Place custom styles in `src/main/resources/static/css/custom.css` loaded *after* Bootstrap CSS. Override `--bs-*` root variables instead of writing brittle `!important` rules.
2. **Navbar Styling:** Use `#0F5132` as the navbar background with a `3px solid #84CC16` bottom border and white/light text.
3. **High Scannability:** Prioritize tabular clarity for time slots (`start_time` - `end_time`), court names, client phone numbers, and quick-action buttons (such as the one-click completion tick).
4. **No Heavy Frontend Frameworks:** Stick strictly to **Bootstrap 5** utilities/components and minimal **vanilla JavaScript** that consumes the REST API (`fetch` with same-origin session cookies). Render dynamic data safely with `createElement`/`textContent` — never `innerHTML` with user-provided data. Do not introduce React, Vue, Angular, or a frontend build step. Server-side **Thymeleaf** is allowed for pages that don't need client-side data.

---

## 📋 Base CSS Reference (`custom.css`)

```css
:root {
  --bs-primary: #15803D;
  --bs-primary-rgb: 21, 128, 61;
  --bs-body-bg: #F8FAFC;
  --bs-body-color: #0F172A;

  --pitch-dark: #0F5132;
  --pitch-lime: #84CC16;
  --card-border: #E2E8F0;
}

.navbar-pitch {
  background-color: var(--pitch-dark);
  border-bottom: 3px solid var(--pitch-lime);
}

.btn-primary {
  --bs-btn-bg: #15803D;
  --bs-btn-border-color: #15803D;
  --bs-btn-hover-bg: #0F5132;
  --bs-btn-hover-border-color: #0F5132;
}

.badge-paid { background-color: #DCFCE7; color: #166534; }
.badge-deposit { background-color: #FEF3C7; color: #92400E; border: 1px solid #F59E0B; }
.badge-pending { background-color: #FEE2E2; color: #991B1B; border: 1px solid #EF4444; }
.badge-completed { background-color: #F1F5F9; color: #64748B; }