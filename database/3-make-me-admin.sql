-- Join the waitlist on your own site first. Then put your email below and run this.
insert into public.admins (user_id) select id from auth.users where email = 'YOU@EXAMPLE.COM';
