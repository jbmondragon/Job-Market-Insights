# Skill extraction evaluation

Measures how well the pipeline finds skills in job postings, by comparing its results with a labelled sample of 100 jobs.

**Current status:** no score is published yet. The labels in `labels.csv` were converted from a much longer list of free-form skill names to the project's 21 skills, and have not been checked against the job descriptions by hand. Until they are, a score would not show real accuracy.

## Files

| File | In git | Contents |
|---|---|---|
| `export_sample.py` | Yes | Picks the sample from the database |
| `score.py` | Yes | Compares the labels with the predictions |
| `predicted.csv` | Yes | Skills the pipeline found for each sampled job |
| `labels.csv` | Yes | The correct skills for each sampled job |
| `to_label.csv` | No | The sample with full descriptions, ready to label |
| `review.csv` | No | Descriptions next to the current labels. The `check` column marks unclear ones |
| `labels_original.csv` | No | The labels before they were converted |

Files with full job descriptions stay out of git, because the text belongs to the job boards.

## Steps

Run the commands from the repository root, with the virtual environment active.

### 1. Export a sample

```powershell
python -m eval.export_sample
```

This picks 100 active and inactive jobs, without duplicates, in a fixed random order. It writes `to_label.csv` and `predicted.csv`. If either file exists, it stops without changing anything, so labels cannot be lost.

The sample depends on the jobs in the database at that moment. A later export can contain different jobs.

### 2. Label the jobs

Fill in the `true_skills` column of `to_label.csv`, for example in Google Sheets. Do not look at `predicted.csv` first, because it would influence the labels.

- Use only the skill names in `ingest/skills.yaml` (the part before the colon), separated by `;`, for example `python; power bi`.
- Include a skill if the job wants the person to have it, whether it is required or nice to have.
- Include a skill that is clearly described in other words, such as "answer customer tickets" for `customer support`.
- Leave out a word used in another sense, such as "excel in your role".
- Write `none` if no skill applies. An empty cell means the job is not labelled yet.

Delete the `description` column and save the result as `eval/labels.csv`. Keep the `job_key` and `true_skills` columns.

### 3. Score

```powershell
python -m eval.score
```

The script stops and lists the problems if a label is empty or is not in `skills.yaml`. Otherwise it prints each job with a difference, the counts for each skill, and the overall figures:

| Figure | Question it answers |
|---|---|
| Precision | Of the skills the pipeline found, how many were right? |
| Recall | Of the skills the jobs really ask for, how many were found? |
| F1 | One number that balances the two |

## Reading the result

- **Low precision:** a spelling in `skills.yaml` is too broad and matches other words.
- **Low recall:** `skills.yaml` is missing spellings that employers use.
- The figures cover only the 21 skills in the dictionary, not every skill a job asks for.
- The AI step is not connected, so they measure dictionary matching only.

Publish the first score. After you use these 100 jobs to improve the dictionary, a new score on the same jobs looks better than it really is. To measure an improvement, label new jobs.

When you publish a score, also state the number of jobs and how they were labelled.
