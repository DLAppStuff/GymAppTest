-- Gym Genius — app settings that should follow you across devices:
-- workout templates, which milestones were already celebrated, rest-timer defaults.
-- Additive and idempotent. Until this is run, the app keeps these on each device only.
-- Run this in the Supabase dashboard: SQL Editor → New query → paste → Run.

alter table public.gym_data
  add column if not exists settings jsonb not null default '{}'::jsonb;
