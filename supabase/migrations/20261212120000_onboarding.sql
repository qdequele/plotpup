-- First-run screen ("what have you seen?"): everyone goes through it once per account, including accounts
-- that already have a library. Null means not done yet; the app sets it when the screen is finished.

alter table public.profiles add column onboarded_at timestamptz;
