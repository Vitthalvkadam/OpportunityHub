# OpportunityHub

OpportunityHub brings career and learning opportunities together in one place.
Users can explore jobs, internships, scholarships, courses, and competitions,
then save interesting listings and track their application progress.

## Features

- Search and filter opportunities by keyword, location, qualification, skills,
  deadline, and company.
- Browse by opportunity type.
- Sort results by recommended order, newest posting date, or nearest deadline.
- Save opportunities to a personal dashboard.
- Track saved opportunities as Saved, Applied, Interview, Accepted, or Rejected.
- Use a responsive interface on desktop and mobile.

## Opportunity types and sources

- **Jobs and internships:** Adzuna, Arbeitnow, and Remotive
- **Courses:** Coursera
- **Competitions:** Codeforces
- **Scholarships:** Opportunity Desk WordPress feed

Listings depend on the availability and coverage of these external sources.
The company filter searches listings returned by the sources; it is not a
direct feed from Amazon, Google, or other individual companies.

## Search behavior

- Qualification and skills filters look for matching words in a listing's text.
- Newest sorting uses posting dates when a source provides them; undated
  listings appear after dated listings.
- Deadlines within a week are highlighted. Competition deadlines use the
  contest start date.
- Search results are cached for six hours.

## Technology

- **Frontend:** React, Vite, and Tailwind CSS
- **Backend:** Node.js and Express
- **Database:** MongoDB with Mongoose
- **Authentication:** JSON Web Tokens
