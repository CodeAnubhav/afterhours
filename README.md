# afterhours

One verified person, every night at 8 pm. Delhi and Gurgaon first.

- `site/` the website, no framework
- `migrations/` the database: tables, rules, matching and photos
- `amplify.jsonc`, `build.mjs` how AWS Amplify (Gen 3) builds and runs everything
- `GUIDE.md` setup, launch, and how each layer works

Every push to `main` goes live. Never commit keys or passwords.

`site/vendor/amplify.js` is AWS's `@aws-amplifygen3/backend-client-js` 1.0.0 (Apache-2.0), bundled into one file.
Icons are from Phosphor (MIT).
