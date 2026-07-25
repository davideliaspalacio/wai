-- Trip Intake — planning checklist + cached AI prep notes for the traveler-
-- facing planning hub (/trip/[id]).

alter table public.submissions
  add column if not exists planning jsonb not null default '{
    "flights": "todo",
    "hotels": "todo",
    "car": "todo",
    "visa": "todo",
    "vaccines": "todo",
    "insurance": "todo"
  }'::jsonb,
  add column if not exists prep_notes jsonb; -- cached AI trip-prep notes (nullable)
