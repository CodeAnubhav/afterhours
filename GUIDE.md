# afterhours guide

The website, database, sign-in and photos all run on AWS Amplify (Gen 3, Mumbai region). Every push to `main` goes live by itself.

## Google sign-in, once

1. In [Google Cloud Console](https://console.cloud.google.com), make a project called afterhours. Under **Google Auth Platform**, set it up as **External** and publish it to **production**, or only test users can sign in.
2. Create an OAuth client of type **Web application**. Add this redirect address exactly: `https://afterhours.backend.amplify.app/auth/callback/google`
3. Put the client ID in `amplify.jsonc`. It isn't a secret.
4. In Amplify, open **Environment variables** and add the client secret as `GOOGLE_CLIENT_SECRET`. Mark it as a **secret**, for **production**, with **backend** scope. Never put it in GitHub or in a chat.

## Make yourself admin

1. Join the waitlist on the live site with your own email.
2. In the AWS console, open **Amplify**, then **afterhours**, then **SQL Editor**. Choose **production**, put your email in this line and run it:

```sql
insert into public.admins (user_id) select id from auth."user" where email = 'YOU@EXAMPLE.COM';
```

3. Reload the site. An **Admin** link appears at the top.

## Test with one friend

Do this on two real phones, with the link opened **inside Instagram**. Try Jio and Airtel.

1. Both of you join and finish the profile chat. Your areas, languages, ages, intention and who you want to meet must all fit.
2. In Admin, approve both, press **Open afterhours**, then **Make matches now**.
3. Both answer the question. The photo should clear on both phones.
4. Send messages. They should arrive in about 2 seconds, with typing dots.
5. Try **Chat khatam karo** and **Report** too, then press **Close to the waitlist**.

## Launch

1. Put the link in your Instagram bio.
2. Every day, check photos and read reports in Admin.
3. At about 25 women and 25 men approved, copy their emails, send one email in Bcc, and press **Open afterhours**. The first matches are made at the next 8 pm.

## Limits to know

- **Sign-in is Google only.** That gives you real, working emails and sends none, so there is no daily limit. People without a Google account can't join.
- **Instagram's browser:** Google refuses to sign people in there, so the site shows them a button that opens Chrome or Safari.
- **Bots:** Amplify's firewall blocks known bad visitors on every plan. The database only answers people signed in with a verified Google email, limits how often one person can upload, and doesn't count known bots as visits. AWS's stronger bot filter needs a paid plan.
- **Requests:** the free plan allows 1,000,000 a month, and overages are off, so the site stops if it runs out. Check **Usage** in Amplify once a week.
- **Free plan pauses:** a database nobody uses for 7 days is paused, and so is one that uses up its monthly allowance. Your data stays. Check usage under **Database**.
- **Costs:** set a small budget alert in AWS Billing.

## How it works, layer by layer

| Layer | What it does | Where it lives |
|---|---|---|
| **Screens** | Everything people see | `site/app.js`, `site/styles.css` |
| **Words** | Profile questions, replies, suggestions | `site/options.js` |
| **Connector** | The only file that talks to the database | `site/backend.js` |
| **Sign-in** | Google | `amplify.jsonc` |
| **Admin** | Your dashboard | `site/admin.js` |
| **Pickers, camera** | Dropdowns, dates, live selfie | `site/ui.js` |
| **Traffic** | Visits and share links | `site/track.js` |
| **Rules and data** | Who can see and do what, matching, photos, reports | `migrations/` |
| **Build** | Fills in the database address and page security | `build.mjs` |

**Chat:** a message is saved in the database first. While a chat is on screen, the other phone asks "anything new?" every 2 seconds, slowing to every 30 when it goes quiet, to save the free plan's requests. Each time, the database checks that the person belongs in that match. Chats are not end-to-end encrypted.

**Photos:** each person has a photo, a tiny blurred copy and a selfie, all kept in the database. Only the blurred copy opens until both have answered. The selfie opens only for its owner and admins, and is deleted on approval.

**Selfie:** it can only be taken live in the app, showing a number of fingers the database picks. Check that number in **Photos** before you approve. A determined technical person could still fake a camera, so look carefully.

**Traffic:** make a separate link for every post in **Admin, Traffic**. We store daily totals, and the link each person joined from.

**8 pm:** Amplify has no timer, so the first person to open the app after 8 pm runs the matching for everyone. It runs once a day.

**Matching:** people must fit on intention, who they want to meet, age and language, and must never have met before. Each pair gets a score out of 100: the kind of person they want 25, topics 20, life right now 15, evenings and area 15, Sunday 10, places 5, music 5, style 5. The best pairs are made first, then pairs are rearranged so as many people as possible get someone. Anyone left out moves up the next night. People on a break, reported, already chatting, or away for 3 days are skipped.

**Deleting an account** removes the profile, photos and chats. The sign-in name and email stay until you delete them under **Authentication** in Amplify.

## Changing things

- **Pictures:** replace files in `site/img` and keep the same names.
- **Colours:** edit the first lines of `site/styles.css`.
- **Contact:** the site points to @raahiclub. To show an email instead, add `CONTACT_EMAIL` under **Environment variables** for production, then redeploy.
- **Database rules:** never edit a file in `migrations/` that has been deployed. Add a new file with a later date in its name.
- **Undo a bad deploy:** open **Deployments** and use **Instant rollback**. This brings back the old website, not old data.

## Not in version 1

- Phone notifications. People get an 8 pm Google Calendar reminder instead. Add this first if people forget to come back.
- ID checks. You check faces only, so don't say "ID verified" in your posts.
- Photos, voice notes or calls in chat.

Before you grow past a small group, have someone who knows India's data protection law read the privacy note. You're holding people's photos and private chats.
