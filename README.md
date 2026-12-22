# OpportunityHub

Needs Node.js 20.19+ and MongoDB (local or a MongoDB Atlas cluster).

## Run
Terminal 1:

    cd server
    cp .env.example .env     # set JWT_SECRET, MONGO_URI, Adzuna keys
    npm install
    npm run dev

Terminal 2:

    cd client
    npm install
    npm run dev

Open http://localhost:5173

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for deploying the API to Render and the
website to Vercel.

## Data sources
- Jobs and internships: Adzuna (needs free key), Arbeitnow, Remotive
- Courses: Coursera catalog
- Competitions: Codeforces (the deadline shown is the contest start)
- Scholarships: Opportunity Desk WordPress feed (change with SCHOLARSHIP_API_URL)

Qualification and skills filters match words in each listing's text, because
these sources do not provide them as separate fields. Results are cached for 6 hours.
Check each provider's terms before deploying publicly.

## Search tips
- Use the company filter to look for listings from Amazon, Google, Microsoft,
  Apple, Meta, NVIDIA and other large tech companies.
- Company listings depend on what the job sources currently provide; this app
  does not have a separate direct feed from each company.
- Sort by newest when a source includes a posting date. Listings without a
  posting date appear after dated listings.
- Deadlines within a week are highlighted on opportunity cards.
