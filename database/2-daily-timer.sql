-- Runs the matching every day at 8:00 pm India time (14:30 UTC).
create extension if not exists pg_cron;
select cron.schedule('afterhours-8pm', '30 14 * * *', 'select public.run_daily()');
