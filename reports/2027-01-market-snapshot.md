# Remote job market snapshot

**Data as of 21 December 2026.** 2,887 active job postings from 1,523 companies, without duplicates, from three public job-board APIs: Arbeitnow, Himalayas and Remotive.

Skills were found by looking for 21 skills in each posting. 1,137 postings (39%) name at least one of them. Read the [caveats](#caveats) before you reuse a number.

## 1. Python is the most requested skill

![Top skills](images/top-skills.png)

Python appears in 434 of 2,887 postings (15.0%). Excel follows with 256 (8.9%), then AWS with 250 (8.7%) and SQL with 220 (7.6%).

**Takeaway:** of the skills measured, Python is asked for in the most postings, and by a clear margin.

## 2. For data analysts, SQL comes first

![Skills in data analyst jobs](images/data-analyst-skills.png)

Of 55 data analyst postings, 24 ask for SQL (43.6%), 17 for Python (30.9%), 15 for Tableau (27.3%) and 13 for Power BI (23.6%). This is a small sample: two postings more or less move a figure by almost 4 points.

**Takeaway:** in this sample, SQL is a better first skill for an analyst than Python. Tableau and Power BI are too close to say which one is asked for more.

## 3. Python is most often paired with AWS and SQL

![Skill pairs](images/skill-pairs.png)

125 postings ask for both Python and AWS, and 123 for both Python and SQL. The next pairs are Python with Docker (70), React with TypeScript (66) and AWS with Docker (65).

**Takeaway:** employers that want Python often want a cloud or data skill with it.

## 4. Postings that name Python or AWS show higher pay

![Salary range by skill](images/salaries.png)

Across the 576 postings with a usable salary, the median is $120,000 a year. It is $156,000 for postings that ask for Python (69 salaries), $151,898 for AWS (48) and $85,000 for customer support (52).

**Takeaway:** pay differs a lot between skills. This does not show that learning a skill raises pay: postings for Python are also more often engineering jobs.

## 5. Most postings do not show pay

![Data quality by source](images/quality.png)

Only 20% of postings have a usable salary. Himalayas gives one for 41.3% of its postings and Remotive for 78.6%, but Remotive has only 14 postings here. Arbeitnow's API has no salary field, so its share is 0%.

**Takeaway:** the salary figures mostly describe Himalayas postings, not the whole market.

## Caveats

- **This is not the whole job market.** It covers three job boards, which mostly list remote jobs and jobs in Europe and the United States. It says nothing about local jobs in the Philippines.
- **It is one moment, not a trend.** Collection started on 20 December 2026. Growth needs about 8 weeks of data.
- **Only 21 skills are counted**, by looking for their names. A posting that describes a skill in other words is missed, and a word used in another sense, such as "excel in your role", can be counted. The accuracy of this step has not been measured yet.
- **Roles come from words in the job title.** Only 7 postings are for virtual assistants, too few for any conclusion.
- **Salaries are what employers advertise**, converted to US dollars at fixed rates and to a full year. Some pay periods were guessed from the size of the number. Groups with fewer than 20 salaries are left out.
- The percentages by source in finding 5 include duplicate postings. The other figures do not.

The [methodology](../docs/technical.md#how-the-data-is-made) explains every step.
