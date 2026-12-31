# Switching sign-in on

Sign-in stays off until every setting below is in Vercel. Until then `/sign-in` says so, and nothing
else in the app changes. Keys go straight into Vercel: never into chat, a file or this repository.

To sign in on your own computer instead, see [On your computer](#on-your-computer).

## 1. Database, on Neon

Either way, keep the region in London and leave Neon's own sign-in ("Managed Better Auth") off.

- **Straight from Neon:** in an organization whose name doesn't start with "Vercel", create a project
  and copy its connection string.
- **Through Vercel:** connect the database to this app's project for **Production only**. Untick
  Preview and Development, and leave both "Create database branch" options unticked. Vercel then adds
  `DATABASE_URL` itself.

Each live release creates or updates the tables before it goes out (`apps/api/migrate.ts`). If that
fails, the release stops and the previous version stays up.

## 2. Google

In the [Google Cloud console](https://console.cloud.google.com/auth/overview), create a project, then:

1. Under **Branding**, name the app and give a support email address. Leave the logo empty.
2. Under **Audience**, choose **External** and add the owner's address as a test user. Leave the status
   as Testing: for the basic name and email permissions Google
   [shows no warning and needs no tester list](https://support.google.com/cloud/answer/15549945?hl=en).
   Publishing needs a home page and a privacy policy link, so it waits for the app's privacy page.
3. Under **Clients**, create a **Web application** client with this one redirect address:
   `https://dnp-park-day-planner.vercel.app/api/auth/callback/google`

## 3. Settings, in Vercel

Project settings, Environment Variables, for **Production only**. Mark each as sensitive.

| Name                   | Value                                                      |
| ---------------------- | ---------------------------------------------------------- |
| `DATABASE_URL`         | The Neon connection string, unless Vercel added it         |
| `BETTER_AUTH_SECRET`   | The output of `openssl rand -base64 32`, used nowhere else |
| `GOOGLE_CLIENT_ID`     | From the Google client                                     |
| `GOOGLE_CLIENT_SECRET` | From the Google client                                     |
| `OWNER_EMAIL`          | The Google address of the app's owner, who needs no invite |

`APP_URL` is only needed if the live address differs from the one Vercel reports for production. The
Google redirect address must match it.

Redeploy, then open `/sign-in` on the live address.

## If it goes wrong

- **"Signing in isn't switched on yet":** a setting is missing. The function's log names which.
- **Google says "redirect_uri_mismatch":** the redirect address in step 2 has a typo.
- **"This Google account hasn't been invited":** `OWNER_EMAIL` is a different address.

## On your computer

`pnpm dev` runs the screens and the sign-in server together. Its database is a folder,
`.local/database`, which Git ignores. It is created on first use, starts empty and never connects to
Neon, so nothing done locally can reach real trips. Sign-in needs its own Google client and a `.env`
file.

To try the app signed in without any of this, become a [test visitor](test-visitors.md).

1. In the [Google Cloud console](https://console.cloud.google.com/auth/clients), open the project the
   live app uses and create a second **Web application** client, named "Local". Leave JavaScript
   origins empty and add this one redirect address:
   `http://localhost:5173/api/auth/callback/google`
2. Keep the window with the client ID and secret open. Google
   [shows the secret only once](https://support.google.com/cloud/answer/15549257?hl=en).
3. In the repository folder, create the file with a fresh secret already in it:

   ```bash
   sed "s|^BETTER_AUTH_SECRET=.*|BETTER_AUTH_SECRET=$(openssl rand -base64 32)|" .env.example > .env
   ```

4. Open `.env` in an editor. Paste in the client ID and secret, and set `OWNER_EMAIL` to the Google
   address you will sign in with.
5. Run `pnpm dev`, or restart it, and open <http://localhost:5173/sign-in>.

Never put the live client, secret or database address in `.env`. A `DATABASE_URL` there is ignored.

- **To start again with an empty database:** stop `pnpm dev` and delete `.local/database`.
- **After changing `.env`:** restart `pnpm dev`. Changes to the API's code restart it by themselves.
- **"Signing in isn't switched on yet":** the terminal names the missing setting.
- **"Port 5173 is already in use":** stop the other copy. The port is fixed because the Google
  redirect address names it. On another port everything works except signing in.
- **Use `localhost`, not `127.0.0.1`:** sign-in only answers the address Google sends people back to.
