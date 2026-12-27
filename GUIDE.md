# Put afterhours live

Supabase and Gmail run on free plans. AWS Amplify can charge once you pass its free allowance, so set a small budget alert in AWS Billing first. Set aside about two hours the first time. Menu names in these tools change now and then, so if a label is slightly different, look for the closest one.

## What you need

- This GitHub repo
- A Supabase account (login, database, photos, live chat)
- A new Gmail account just for afterhours (sends the login codes)
- An AWS account (Amplify hosts the website)

## Step 1: Create the backend

1. In Supabase, create a **new project** on the free plan. Choose the Mumbai region and save the database password somewhere safe.
2. Open **SQL Editor**. Paste everything from `database/1-setup.sql` and press Run. Do this once only.
3. Do the same with `database/2-daily-timer.sql`. This makes the matches at 8 pm India time every day.

If you see an error in this step, stop and send it to Claude before going on.

## Step 2: Turn on login emails

Supabase's built-in email only reaches your own team, so real users get no code until you do this.

1. In the new Gmail account, turn on 2-step verification, then create an **app password**.
2. In Supabase, open **Authentication**, find the **SMTP** settings and turn on custom SMTP:
   - Host: `smtp.gmail.com`
   - Port: `465`
   - Username and sender: the Gmail address
   - Password: the app password
3. Open **Email templates**. In both "Confirm signup" and "Magic Link", replace the body with:
   `afterhours ka code: {{ .Token }}`
4. Open **Rate limits** and raise emails per hour before you post on Instagram. It starts low.

## Step 3: Copy two values from Supabase

In Supabase, open **Project Settings**, then **API**. Copy the project URL and the **publishable** (or **anon**) key.

Never use the **secret** or **service_role** key. It opens the whole database. The build stops if you paste one by mistake.

## Step 4: Put it online with AWS Amplify

You need the latest AWS CLI (version 2), Git and Node.js 22 or later on your computer.

1. Get the code and sign in. Use the AWS region you want the site to live in.

```bash
git clone https://github.com/CodeAnubhav/afterhours
cd afterhours
aws login
aws amplifygen3 app list
```

2. Create the app and connect GitHub. The first time, it prints an AWS link for connecting GitHub. Approve only this repo, then run the command again.

```bash
aws amplifygen3 create --name afterhours --git . --git-branch main
```

3. Add your settings, with your own values.

```bash
aws amplifygen3 var set SUPABASE_URL "https://YOUR-PROJECT.supabase.co" -e preview -e production
aws amplifygen3 var set SUPABASE_KEY "YOUR-PUBLISHABLE-KEY" -e preview -e production
aws amplifygen3 var set CONTACT_EMAIL "YOUR-EMAIL" -e preview -e production
aws amplifygen3 var set INSTAGRAM "https://instagram.com/YOUR-PAGE" -e preview -e production
```

4. Try a test link (anyone who has it can open it) first, then go live.

```bash
aws amplifygen3 deploy
aws amplifygen3 deploy -e production
```

5. Set the live link it prints, so shared links show a picture, and deploy once more.

```bash
aws amplifygen3 var set SITE_URL "https://YOUR-LIVE-LINK" -e production
aws amplifygen3 deploy -e production
```

After this, every push to `main` goes live by itself. A changed setting only takes effect on the next deploy.

## Step 5: Make yourself admin

1. Join the waitlist on your live site with your own email.
2. Open `database/3-make-me-admin.sql`, put your email in it, and run it in the SQL Editor.
3. Reload the site. An **Admin** link appears at the top.

## Step 6: Test with one friend

Do this on two real phones, with the link opened **inside Instagram**. Try Jio and Airtel, because Supabase was reportedly blocked on some Indian networks in early 2026.

1. Both of you join and finish the profile chat.
2. In Admin, approve both, press **Open afterhours**, then **Make matches now**.
3. Both answer the question. The photo should clear on both phones.
4. Send messages. They should arrive in about a second, with typing dots.
5. Try **Chat khatam karo** and **Report** too, then press **Close to the waitlist**.

For you two to match, your areas, languages, age ranges, intention and who you want to meet must all fit.

## Step 7: Launch

1. Put the link in your Instagram bio.
2. Every day, check photos and read reports in Admin.
3. At about 25 women and 25 men approved, copy their emails, send one email in Bcc, and press **Open afterhours**. The first matches are made at the next 8 pm.

# How it works, layer by layer

| Layer | What it does | Where it lives |
|---|---|---|
| **Screens** | Everything people see | `site/app.js`, `site/styles.css` |
| **Words** | Profile questions, replies, suggestions | `site/options.js` |
| **Connector** | The only file that talks to Supabase | `site/backend.js` |
| **Login** | Emails a code, keeps people signed in | Supabase Auth |
| **Rules and data** | Who can see and do what, matching, reports | `database/1-setup.sql` |
| **Photos** | Private storage, opened only when allowed | Supabase Storage |
| **Live line** | Tells phones that something is new | Supabase Realtime |
| **8 pm timer** | Closes old chats and makes new matches | `database/2-daily-timer.sql` |

## How a chat message travels

1. Meher taps send. Her bubble appears at once, slightly faded.
2. Her phone asks the database to save it.
3. The database checks that she is in this match, that both have answered, and that she isn't flooding.
4. It saves the message, then sends an empty "poke" on that match's private channel.
5. Your phone hears the poke and asks the database for anything new.
6. The database checks that you belong in this match, then hands it over. The bubble pops in.

The message text is never put on the live channel. Even if someone guessed the channel, the database would refuse to let them join.

**Typing dots** use the same private channel and are never saved.

**If the live line drops**, the app checks for news every 4 seconds until it returns. When the line is up, it still checks every 20 seconds in case a poke was missed.

The same poke tells both phones when an answer arrives, when a chat ends, and when 8 pm changes something.

## How photos stay hidden

Each person has three files: the photo, a tiny blurred copy 16 pixels wide, and the selfie. Before both people answer, only the blurred copy can be opened. After that, the photo can. The selfie is only ever open to that person and to admins, and is deleted on approval.

## How matching works

People must fit on intention, who they want to meet, age, area and language. Then each pair gets a score: personality 35, lifestyle 25, places 20, music 20. The best pairs are made first, and people who have waited longer move up. Nobody is ever matched with the same person twice.

# Running it

- **No match today?** Usually there are too few people who fit, or they haven't opened the app in three days.
- **Site stopped loading?** Free Supabase projects pause after about a week without activity. Open the dashboard and resume it.
- **Emails stopped?** Gmail limits how many it sends in a day. Move to a dedicated email service when signups grow.
- **Change the pictures:** replace files in `site/img` and keep the same names.
- **Change the colours:** edit the first lines of `site/styles.css`.
- **Change a database rule later:** never rerun the whole setup file. Change `create function` to `create or replace function` for that one function and run only that.

# Not in version 1

- Phone notifications. People get an 8 pm Google Calendar reminder instead. Add this first if people forget to come back.
- ID checks. You check faces only, so don't say "ID verified" in your posts.
- Photos, voice notes or calls in chat.

Before you grow past a small group, have someone who knows India's data protection law read the privacy note. You're holding people's photos and private chats.
