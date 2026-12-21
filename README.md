# Job Market Insights

**Which skills should you learn next to match more jobs?** Job Market Insights answers that with real job postings instead of guesses.

It collects postings from three public job boards every 6 hours, works out which skills employers ask for and what they pay, and shows how much of the market your own skills cover.

### [Open the live app](https://job-market-insights-vtpw.vercel.app)

![Overview page with the number of active jobs and the most requested skills](docs/images/overview.png)

## Why I built it

Job seekers get plenty of advice about what to learn, and little of it comes with numbers. The evidence is public, but it is spread over thousands of postings that no one has time to read.

This app reads them and turns them into answers:

- **What do employers ask for?** The most requested skills, for each type of role
- **Which skills belong together?** The pairs that appear in the same posting
- **What does it pay?** Yearly salary ranges by skill, with the number of salaries behind each one
- **Where do I stand?** The share of jobs you match today, and the 3 skills that would add the most

## My Market Fit

Sign in with a code sent to your email and save your skills. The app compares them with every active job where it found skills, then tests each skill you are missing to see how many more jobs you would match with it.

![My Market Fit result: 33.3% coverage, with Tableau, Power BI and Excel as the skills to learn next](docs/images/my-fit.png)

In this example, someone with SQL, Python and AWS matches 12 of 36 data analyst jobs. Learning Tableau would add 11 more. That is a more useful answer than a list of popular skills.

## Better together with HireFlow

[HireFlow](https://github.com/jbmondragon/HireFlow) is my other project: an AI job application agent that scores jobs against your resume and drafts tailored documents for you to approve. ([Live app](https://hireflow-rho-seven.vercel.app), with a demo that needs no account.)

**Job Market Insights knows the market. HireFlow knows the person.** They are separate apps that make each other more useful:

```mermaid
flowchart LR
  B[Public job boards] --> J[Job Market Insights]
  J -->|skill demand| H[HireFlow]
  J -->|new jobs, signed| H
  H --> S[Better match scores]
  H --> R[Suggestions to review]
  R --> Y{You decide}
```

- **Smarter match scores.** HireFlow can blend market demand into a score: 80% your fit for the job, 20% how much of the demand your skills cover. A missing skill then says how often it is asked for, such as "Appears in 38% of data analyst jobs".
- **Fresh jobs to review.** After each update, new postings can be sent to HireFlow. Its daily agent scores the best ones and suggests them.
- **You stay in control.** HireFlow never applies to a job by itself, and every job links back to its original posting.

If one app is down, the other keeps working.

## What makes it stand out

- **It gives advice, not only charts.** It calculates what each new skill would do for you.
- **It runs by itself.** Collecting, cleaning, checking and publishing happen on a schedule, with no manual step.
- **It is honest about its data.** Figures come with their sample size, small salary samples are hidden, and growth stays hidden until there is enough history to measure it. A [quality page](https://job-market-insights-vtpw.vercel.app/quality) shows how complete each source is.
- **It protects its users.** There are no passwords to leak, and the database itself keeps each person's skills private.
- **It respects its sources.** It uses only public job-board APIs, credits them and links to the original posting.
- **It is tested like a product.** Every change is checked automatically, from the calculations to the pages on a phone-sized screen.
- **It is fast and accessible.** In local Lighthouse mobile tests, five main pages scored 90 to 97 for performance and 100 for accessibility.

## What the data says so far

From 2,887 active postings on 21 December 2026:

- **Python** is the most requested of the 21 skills measured, in 15% of postings.
- **SQL** comes first for data analysts, in 44% of 55 postings.
- Only **1 in 5** postings has a usable salary.

Read the [full report](reports/2027-01-market-snapshot.md), including what the data cannot tell you.

## What I worked on

| Area | What it involved |
|---|---|
| Data engineering | A scheduled pipeline with Python, dbt and PostgreSQL that removes duplicates, extracts skills and converts salaries to one currency |
| Backend | A FastAPI service with caching, rate limits and signed messages between two apps |
| Frontend | A Next.js and TypeScript site with interactive charts, filters you can share as a link, and CSV downloads |
| Security | Email sign-in, private user data and a limited database login for the website |
| Delivery | Automated tests, CI with GitHub Actions, and hosting on Vercel, Render and Neon |

## Current limits

It covers three job boards, which mostly list remote, European and US jobs, and looks for 21 skills. The accuracy of the skill detection is not measured yet. That is the next step, followed by more skills and trends over time.

## Learn more

- [Technical guide](docs/technical.md): architecture, setup, tests and known limitations
- [Deployment guide](docs/deploy.md): how it is hosted
- [Market report](reports/2027-01-market-snapshot.md): the first findings, with charts

---

Built by **Jake Mondragon**. See more of my work in my [portfolio](https://jakemondragon.vercel.app). Released under the terms in [LICENSE](LICENSE).
