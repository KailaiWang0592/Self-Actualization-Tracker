# Productivity Tracker — Design Doc

## Overview
A personal productivity tracker web app. Two views: Log and Data. The goal is minimal friction for daily logging and clean analytics over time.

## Tech stack
- Vanilla HTML, CSS, JavaScript — no frameworks
- localStorage for persistence (no backend)
- Single HTML file or simple multi-file structure (index.html, style.css, app.js)

---

## Data model

Each entry is one day. Stored as a JSON array in localStorage under the key `plog`.

```json
[
  {
    "date": "2026-03-15",
    "deep": 3.0,
    "shallow": 2.0,
    "gym": true,
    "sleep": 7,
    "diet": 8
  }
]
```

- `date` — ISO string YYYY-MM-DD, unique per entry (one per day)
- `deep` — hours of deep work, float, step 0.5
- `shallow` — hours of shallow work, float, step 0.5
- `gym` — boolean
- `sleep` — integer 1–10 rating
- `diet` — integer 1–10 rating

Entries are sorted descending by date. If user logs the same date twice, the newer entry overwrites the old one.

---

## Views

### Log tab
Purpose: log today's entry as fast as possible. Target: under 30 seconds.

Fields:
- **Date picker** — defaults to today, user can change
- **Deep work** — +/− stepper, 0.5h increments, default 3.0
- **Shallow work** — +/− stepper, 0.5h increments, default 2.0
- **Gym** — two-button toggle: "Went" / "Rest day", default Went
- **Sleep rating** — range slider 1–10, default 7
- **Diet rating** — range slider 1–10, default 7
- **Save button** — saves to localStorage, shows brief confirmation

### Data tab
Purpose: see trends and patterns at a glance.

Sections:
1. **Summary stats** (4 metric cards):
   - Avg deep work (hours)
   - Avg shallow work (hours)
   - Gym frequency (% of logged days)
   - Avg sleep / avg diet (combined card)

2. **Insight card** (auto-computed):
   - Compare avg deep work on days-after-gym vs days-after-rest
   - Show: "After gym days, deep work averages Xh more/less than rest days."
   - Only show if enough data exists (5+ entries)

3. **Entries table** — all entries, newest first, columns: Date, Deep/Shallow, Gym, Sleep/Diet, Delete button

---

## UX rules
- No page reloads — tab switching is pure JS show/hide
- Deleting an entry updates the table and stats immediately
- Empty state in Data tab: friendly message "No entries yet — log your first day."
- All displayed numbers rounded (no floating point artifacts)
- Sliders show current value inline next to the label

---

## Style
- Clean, minimal, dark-friendly
- Use CSS variables for colors so dark mode is easy to add later
- Mobile-friendly layout (max-width ~580px, centered)
- No external dependencies or CDN imports