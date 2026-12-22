# Deploy OpportunityHub with Render and Vercel

This setup uses Render for the Express API, Vercel for the React website, and
MongoDB Atlas for the database.

## 1. Prepare MongoDB Atlas

1. Create an Atlas cluster and a database user with a strong password.
2. In **Network Access**, allow connections from Render. Render's outbound IP
   addresses can vary, so Atlas may require `0.0.0.0/0`. Use a strong,
   unique database password if you choose this option.
3. Copy the Atlas connection string. Replace the username, password, and
   cluster name with your own values. URL-encode special characters in the
   password.

## 2. Deploy the API to Render

1. Push the project to a GitHub repository.
2. In Render, create a **Web Service** and connect the repository.
3. Set **Root Directory** to `server`.
4. Set **Build Command** to `npm ci`.
5. Set **Start Command** to `npm start`.
6. Add these environment variables in Render:

   | Name | Value |
   | --- | --- |
   | `NODE_ENV` | `production` |
   | `MONGO_URI` | The MongoDB Atlas connection string |
   | `JWT_SECRET` | A long, random secret; generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
   | `FRONTEND_URL` | The Vercel website origin; fill this in after step 3 |
   | `ADZUNA_APP_ID` | Optional Adzuna app ID |
   | `ADZUNA_APP_KEY` | Optional Adzuna app key |
   | `ADZUNA_COUNTRY` | Optional; for example, `in` |
   | `SCHOLARSHIP_API_URL` | Optional; defaults to the Opportunity Desk feed |

   Render supplies `PORT` automatically. Do not set it manually. The server
   requires Node.js 20.19 or newer.

7. Deploy the service. Copy its public URL, for example
   `https://opportunityhub-api.onrender.com`.
8. Check `https://your-render-service.onrender.com/api/health`. It should
   respond with `{"ok":true}`.

## 3. Deploy the website to Vercel

1. In Vercel, import the same GitHub repository.
2. Set **Root Directory** to `client`.
3. Use `npm run build` as the build command and `dist` as the output directory.
4. Add the environment variable `VITE_API_URL` with the Render URL from step 2,
   without a trailing slash or `/api`. For example:
   `https://opportunityhub-api.onrender.com`.
5. Deploy and copy the Vercel website origin, for example
   `https://opportunityhub.vercel.app`.

## 4. Allow the Vercel site to call the API

1. In Render, set `FRONTEND_URL` to the Vercel website origin, with no trailing
   slash.
2. If using more than one website origin, separate them with commas.
3. Save the variable and redeploy the Render service.
4. Open the Vercel website. Check that opportunities load, then test account
   registration, login, and saving an opportunity.

The API allows the local Vite origin outside production and only the origins
listed in `FRONTEND_URL` in production. `VITE_API_URL` is a public frontend
setting; never put database credentials or `JWT_SECRET` in a `VITE_` variable.

## Notes

- Keep real credentials in Render's environment settings, not in source files.
  The `.env` file is ignored by Git; `.env.example` contains placeholders for
  local development.
- If Atlas rejects the connection, check its network access list and confirm
  that special characters in the database password are URL-encoded.
- Free Render services may sleep when idle, so the first request can take
  longer. Opportunity listings also depend on the availability and coverage
  of their external sources.
