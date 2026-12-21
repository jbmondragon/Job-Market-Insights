# Deploying

The API runs on Render, the website on Vercel and the database on Neon. All three have a free plan. Do the steps in this order, because each one needs an address from the step before.

Type secrets only into the settings pages of these hosts, never into a file that is in git.

## 1. Database and pipeline

1. Merge the code to `main` first. Older code does not know the Neon settings.
2. In GitHub, open **Settings**, **Secrets and variables**, **Actions** and set `DATABASE_URL` to Neon's direct address: `neon connection-string` prints it. Delete `DB_HOST`, `DB_USER`, `DB_PASSWORD` and any other `DB_*` secret.
3. Open **Actions**, **data-pipeline**, click **Run workflow** on `main` and wait for the green check.

## 2. API on Render

1. In Render, choose **New**, **Web Service** and pick this repository.
2. Use these settings:

   | Setting | Value |
   |---|---|
   | Root Directory | `api` |
   | Region | Singapore, close to the database |
   | Build Command | `pip install -r requirements.txt` |
   | Start Command | `uvicorn main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips="*"` |
   | Health Check Path | `/health` |

   Render's proxy is the only way to reach the app, so it is safe to trust its headers. Without them, all visitors would share one rate limit.
3. Add the environment variables:

   | Variable | Value |
   |---|---|
   | `PYTHON_VERSION` | `3.12.8` |
   | `DATABASE_URL` | Neon's pooled address: `neon connection-string --pooled` |
   | `ALLOWED_ORIGINS` | The website's address. Set it after step 3 |

4. Open `https://<your-api>.onrender.com/health`. It should show `{"ok":true}`. Then check `/skills/trending`, which also uses the database.

**The free plan sleeps** after 15 minutes without visitors. The next request then takes 30 to 60 seconds. The monitor in step 5 keeps it awake.

## 3. Website on Vercel

1. In Vercel, import this repository and set **Root Directory** to `web`.
2. Add the environment variables for Production:

   | Variable | Value |
   |---|---|
   | `NEXT_PUBLIC_API_URL` | The Render address, with no slash at the end |
   | `NEON_AUTH_BASE_URL` | `neon neon-auth status` prints it as Base URL |
   | `NEON_AUTH_COOKIE_SECRET` | A new random value: `python -c "import secrets; print(secrets.token_hex(32))"` |
   | `USER_SKILLS_DATABASE_URL` | `neon connection-string --pooled --role-name web_app` |

3. Deploy. The build reads data from the API, so open the API's `/health` first if it may be asleep.
4. In Render, set `ALLOWED_ORIGINS` to the website's address.

## 4. Sign-in

1. Let Neon Auth accept the website's address:

   ```powershell
   neon neon-auth domain add https://<your-site>.vercel.app
   ```

2. Neon sends the codes from a shared address that is meant for testing and has a low limit. For real visitors, add your own SMTP server under **Settings**, **Better Auth** in the Neon Console.

If the `web_app` role has no password yet, set one. It must exist before Neon can reset it. Run this in the Neon SQL Editor, with a long random value:

```sql
alter role web_app login password '<random value>';
```

Then run `neon roles reset-password web_app`, so that `neon connection-string` knows the new password.

## 5. Monitoring

In UptimeRobot, add an HTTP(s) monitor for the API's `/health` every 5 minutes, and one for the website. Turn on email alerts.

Render's free plan has 750 hours a month in total. That is enough for one service that never sleeps, not two.

GitHub emails you when a scheduled pipeline run fails. It also turns off schedules in a public repository after 60 days without a commit.

## 6. HireFlow

Optional. HireFlow shows how often its users' missing skills are asked for, and reviews the new jobs of each run.

1. In HireFlow's API settings on Render, set `MARKET_API_URL` to this API's address.
2. Choose one random secret. Set it as `MARKET_WEBHOOK_SECRET` in HireFlow, and as the GitHub secret `WEBHOOK_SECRET` here.
3. Add the GitHub secret `HIREFLOW_WEBHOOK_URL`: HireFlow's API address followed by `/api/v1/webhooks/new-jobs`.

The next pipeline run logs `Sent N new jobs to HireFlow`.

## 7. Check the live site

- [ ] Every page opens and shows data, on a phone too.
- [ ] Changing the role changes the charts and the address of the page.
- [ ] A job opens on its original job board.
- [ ] On **My fit**: sign in with a code, save two skills, add a third and see the coverage change.
- [ ] In a private window, signing in with another email address shows no skills.
- [ ] **Quality** shows a run from the last 6 hours.
- [ ] The browser console shows no errors.

## Pull requests

`.github/workflows/ci.yml` tests every pull request. To block merging until it passes, open **Settings**, **Rules**, **Rulesets** and add a branch ruleset for `main` that requires a pull request and the status check **test**. The check can be chosen after it has run once.
