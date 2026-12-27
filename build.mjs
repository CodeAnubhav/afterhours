// Amplify runs this. It copies site/ to dist/ and fills in your settings from environment variables,
// so keys are set in Amplify and never saved in GitHub.
// It also adds the page's security rules, because Amplify Gen 3 cannot send custom headers for a plain site.
import { cpSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
const { SUPABASE_URL = '', SUPABASE_KEY = '', CONTACT_EMAIL = '', INSTAGRAM = '', SITE_URL = '' } = process.env;
const stop = m => { console.error('\nBuild stopped: ' + m + '\n'); process.exit(1); };

let role = ''; try { role = JSON.parse(Buffer.from(SUPABASE_KEY.split('.')[1], 'base64url')).role; } catch {}
if (SUPABASE_KEY.startsWith('sb_secret_') || role === 'service_role') stop('SUPABASE_KEY is a secret key. It would open your whole database to everyone. Use the publishable (or anon) key, and replace the secret key in Supabase now.');
if (!SUPABASE_URL !== !SUPABASE_KEY) stop('set both SUPABASE_URL and SUPABASE_KEY, or neither.');
if (SUPABASE_URL && !/^https:\/\/[^/]+\/?$/.test(SUPABASE_URL)) stop('SUPABASE_URL should look like https://abcdefgh.supabase.co');

rmSync('dist', { recursive: true, force: true });
cpSync('site', 'dist', { recursive: true });
if (SUPABASE_URL) writeFileSync('dist/config.js', Object.entries({ SUPABASE_URL: SUPABASE_URL.replace(/\/$/, ''), SUPABASE_KEY, CONTACT_EMAIL, INSTAGRAM }).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};\n`).join('')
  // stops another site from showing afterhours inside its own page to trick people into tapping
  + "if (self !== top) { document.documentElement.style.display = 'none'; throw new Error('afterhours cannot run inside another site'); }\n");
else console.warn('\nNo Supabase settings yet, so this is the sample preview. Signups will not be saved.\n');
const db = SUPABASE_URL ? new URL(SUPABASE_URL).host : '';
const rules = ["default-src 'self'", "script-src 'self' https://cdn.jsdelivr.net", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com", `img-src 'self' data: blob:${db && ' https://' + db}`, `connect-src 'self'${db && ` https://${db} wss://${db}`}`,
  "object-src 'none'", "base-uri 'self'", "form-action 'self'"].join('; ');
const link = SITE_URL.replace(/\/$/, '');
if (!link) console.warn('SITE_URL is not set, so shared links will not show a picture.');
writeFileSync('dist/index.html', readFileSync('dist/index.html', 'utf8').replaceAll('YOUR-SITE-LINK', link)
  .replace('<meta charset="utf-8">', m => `${m}\n<meta http-equiv="Content-Security-Policy" content="${rules}">\n<meta name="referrer" content="strict-origin-when-cross-origin">`));
console.log('Built dist/' + (link && ' for ' + link));
