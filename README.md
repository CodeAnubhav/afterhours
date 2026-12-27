# afterhours

One verified person, every night at 8 pm. Delhi and Gurgaon first.

- `site/` the website, no framework
- `database/` tables, rules, matching and the 8 pm timer, run in Supabase
- `build.mjs`, `amplify.jsonc` how AWS Amplify (Gen 3) builds it
- `GUIDE.md` setup, launch, and how each layer works

Every push to `main` goes live. Run `node build.mjs` to build it yourself.
Without Supabase settings, it builds a sample preview.
Never commit keys, or your email in `database/3-make-me-admin.sql`.
