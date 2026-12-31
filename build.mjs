// Amplify runs this. It copies site/ to dist/ and fills in the database
// address and public key, which Amplify provides by itself.
// It also adds the page's security rules, because Amplify Gen 3 cannot send custom headers for a plain site.
import { cpSync, mkdirSync, rmSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const { AMPLIFY_BACKEND_URL: BACKEND_URL = '', AMPLIFY_BACKEND_PUBLISHABLE_KEY: BACKEND_KEY = '', AMPLIFY_APP_URL = '', SITE_URL = '', CONTACT_EMAIL = '', INSTAGRAM = '' } = process.env;
const stop = m => { console.error('\nBuild stopped: ' + m + '\n'); process.exit(1); };

if (!BACKEND_URL !== !BACKEND_KEY) stop('the database address and its key must come together.');

rmSync('dist', { recursive: true, force: true });
cpSync('site', 'dist', { recursive: true });
if (BACKEND_URL) writeFileSync('dist/config.js', Object.entries({ BACKEND_URL: BACKEND_URL.replace(/\/$/, ''), BACKEND_KEY, CONTACT_EMAIL, INSTAGRAM }).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};\n`).join('')
  // stops another site from showing afterhours inside its own page to trick people into tapping
  + "if (self !== top) { document.documentElement.style.display = 'none'; throw new Error('afterhours cannot run inside another site'); }\n");
else console.warn('\nNo database yet, so this is the sample preview. Signups will not be saved.\n');
// Amplify can keep handing out an old app.js after an update. So the page loads its code from a folder
// named after the code itself: any change makes a new address, and nobody gets an old copy.
const code = [...readdirSync('dist').filter(f => /\.(js|css)$/.test(f) && !['rescue.js', 'sw.js'].includes(f)), 'vendor/amplify.js'].sort();
const hash = createHash('sha256');
for (const f of [...code, ...['img', 'fonts'].flatMap(d => readdirSync('dist/' + d).sort().map(f => `${d}/${f}`))]) hash.update(f).update(readFileSync('dist/' + f));
const v = 'v/' + hash.digest('hex').slice(0, 12);
mkdirSync(`dist/${v}/vendor`, { recursive: true });
for (const f of [...code, 'img', 'fonts']) cpSync('dist/' + f, `dist/${v}/${f}`, { recursive: true });
const pics = t => t.replace(/(["'`])img\//g, `$1${v}/img/`); // pictures get a new address with every change too
for (const f of code.filter(f => f.endsWith('.js') && !f.startsWith('vendor'))) writeFileSync(`dist/${v}/${f}`, pics(readFileSync(`dist/${v}/${f}`, 'utf8')));
writeFileSync('dist/sw.js', readFileSync('dist/sw.js', 'utf8').replace('VERSION', v.slice(2)));
const db = BACKEND_URL ? new URL(BACKEND_URL).host : '';
const rules = ["default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
  "font-src 'self'", "img-src 'self' data: blob:", `connect-src 'self'${db && ' https://' + db}`,
  "object-src 'none'", "base-uri 'self'", "form-action 'self'"].join('; ');
const link = (SITE_URL || AMPLIFY_APP_URL).replace(/\/$/, '');
if (!link) console.warn('The live link is not known, so shared links will not show a picture.');
writeFileSync('dist/index.html', pics(readFileSync('dist/index.html', 'utf8')).replaceAll('YOUR-SITE-LINK', link)
  .replace('href="styles.css"', `href="${v}/styles.css"`).replaceAll('href="fonts/', `href="${v}/fonts/`).replace('src="app.js"', `src="${v}/app.js"`)
  .replace('<meta charset="utf-8">', m => `${m}\n<meta http-equiv="Content-Security-Policy" content="${rules}">\n<meta name="referrer" content="strict-origin-when-cross-origin">`));
console.log('Built dist/' + (link && ' for ' + link));
