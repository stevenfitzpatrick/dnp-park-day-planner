# Switching sign-in on

Sign-in stays off until every setting below is in Vercel. Until then `/sign-in` says so, and nothing
else in the app changes. Keys go straight into Vercel: never into chat, a file or this repository.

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
