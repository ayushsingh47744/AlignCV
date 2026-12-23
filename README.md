<div align="center">

# AlignCV

**Compare your resume with a job description and see which edits would make your experience clearer.**

[![AlignCV checks and release](https://github.com/ayushsingh47744/AlignCV/actions/workflows/aligncv.yml/badge.svg?branch=main)](https://github.com/ayushsingh47744/AlignCV/actions/workflows/aligncv.yml)
![Node.js 24](https://img.shields.io/badge/Node.js-24-25634A)
![React](https://img.shields.io/badge/React-Vite-5946C8)
![Hosting](https://img.shields.io/badge/AWS-EC2-232F3E)

**[Open AlignCV Live Demo](http://16.176.116.181/)**

Choose **Try a sample**. This demo uses unencrypted HTTP, so please use sample data only.

[Quick start](#quick-start) · [Scoring](#how-the-score-works) · [Architecture](#architecture) · [API](#api) · [Deployment](#deployment)

</div>

AlignCV is a MERN application that compares an English resume with a specific role. It highlights matching terms, points out gaps and suggests how to make project contributions more concrete. The Express server calculates the score locally. Optional Google Gemini feedback adds a suggested rewrite without changing the score.

## A sample analysis

Select **Try a sample** and then **Analyze resume** to explore the built-in Cloud Data Engineer example. The sample covers 12 of 16 selected job terms and scores **77/100**.

| Category | Sample | What the result means |
| --- | ---: | --- |
| Job terms | 45 / 60 | The resume mentions AWS, Python, SQL and nine other selected terms. |
| Action statements | 15 / 15 | Three statements describe work the applicant performed. |
| Measurable results | 8 / 16 | One statement includes a recognized metric, 50,000 records per day. |
| Section cues | 9 / 9 | The scorer finds skills, education and project or experience cues. |

The sample job mentions **Airflow** and **Docker**. If you used Airflow, explain what you scheduled and how you handled failures. If you haven't used it, leave it out. A missing term is a prompt to review your experience.

## Quick start

Use **Node.js 24**, npm and Git. The frontend and backend have separate dependencies. Basic scoring works without MongoDB or a Gemini key.

### 1. Start the API

~~~bash
git clone https://github.com/ayushsingh47744/AlignCV.git
cd AlignCV/backend
npm ci
npm run dev
~~~

Open [the API configuration endpoint](http://127.0.0.1:5000/api/config). Both flags can be false when running in local scoring mode.

### 2. Start the frontend

Open a second terminal at the repository root.

~~~bash
cd frontend
npm ci
npm run dev
~~~

Open [localhost:5173](http://localhost:5173). Vite forwards requests under `/api` to Express on `127.0.0.1:5000`. No frontend environment file is required.

### 3. Enable optional features

Copy [backend/.env.example](backend/.env.example) to `backend/.env`, fill in the settings you need and restart the backend. Keep credentials out of Git.

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string for score history. A local example is `mongodb://127.0.0.1:27017/aligncv`. |
| `GEMINI_API_KEY` | Server-side API key for optional coaching. |
| `GEMINI_MODEL` | A text generation model available to your Google account. |

Check `GET /api/config` again. The `history` flag reports the database connection. The `ai` flag indicates that a key is configured. Test a coaching request with sample data to verify provider access.

## How the score works

[The scoring engine](backend/score.js) normalizes common aliases such as “Amazon Web Services” and “AWS”, removes common words and uses TextRank to select up to 16 terms from the job description. Words that appear near each other form a weighted graph. The algorithm ranks them over 20 iterations.

| Signal | Calculation | Maximum |
| --- | --- | ---: |
| Job terms | Round 60 × distinct matched terms ÷ selected terms | 60 |
| Action statements | 5 points for each of up to three statements with a recognized action verb | 15 |
| Measurable results | 8 points for each of up to two action statements with a recognized metric | 16 |
| Section cues | 3 points each for skills, education and experience or projects | 9 |

Repeating a keyword earns no extra points. Matching can miss synonyms, misread negation or count words without context. The score is an editing aid and cannot predict an employer’s screening decision.

### Inputs and privacy

- Upload a PDF, DOCX or TXT file up to 3 MiB, or paste 80–30,000 characters. PDF extraction reads the first 12 pages. For image-only scans, run OCR separately and paste the text.
- Paste 40–10,000 characters of job description with at least four distinct usable terms. Use **Print / Save PDF** to keep a copy of the report.
- The application processes uploads in memory. Opting into coaching sends the extracted resume and job text to Google Gemini. If that request fails, the local analysis remains available.
- Opting into history stores the score, term counts, timestamp and a hash of a browser token in MongoDB. The history view shows the latest ten entries. Records expire after approximately 30 days. **Clear all** deletes the entries associated with that browser token. Anyone using the same browser profile can see them.

## Architecture

~~~mermaid
flowchart TD
    Browser[React in browser] -->|HTTP requests| Nginx[Nginx on EC2]
    Nginx -->|Static assets| Files[React production build]
    Nginx -->|/api/| API[Express on port 5000]
    PM2[PM2] -->|Manages| API
    API --> Parser[PDF, DOCX or text extraction]
    Parser --> Score[TextRank and scoring rules]
    API -->|Optional history| DB[(MongoDB Atlas)]
    API -->|Opt-in coaching| AI[Google Gemini]
~~~

| Code | Responsibility |
| --- | --- |
| [frontend/src/main.jsx](frontend/src/main.jsx) | Upload form, sample data, results and print view |
| [frontend/src/History.jsx](frontend/src/History.jsx) | Browser token and score history |
| [backend/server.js](backend/server.js) | Express routes, Multer uploads, PDF parsing with unpdf and Gemini calls |
| [backend/docx.js](backend/docx.js) | DOCX text extraction |
| [backend/models/Analysis.js](backend/models/Analysis.js) | Mongoose schema, database connection and expiry index |
| [backend/score.test.js](backend/score.test.js) | Scoring tests |

## API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/config` | Check optional features |
| POST | `/api/score` | Analyze a resume and return the breakdown, matched terms, missing terms and suggestions |
| GET | `/api/history` | Retrieve the latest ten saved scores for a browser |
| DELETE | `/api/history` | Remove all saved scores for that browser |

The scoring endpoint accepts multipart form data. Send `job` with either `file` or `resume`. Set `ai=yes` for coaching or `save=yes` for history. Saving, reading and deleting history require the browser's `X-History-Key` header.

<details>
<summary>Try the API with sample text in Bash</summary>

~~~bash
curl -fsS http://127.0.0.1:5000/api/score \
  --form-string 'job=Cloud data engineer with Python, SQL, AWS Glue, Spark, Airflow and ETL pipeline experience.' \
  --form-string 'resume=Skills: Python, SQL, AWS Glue. Projects: Built ETL pipelines on AWS. Processed 50,000 records daily with Spark. Education: B.Tech.'
~~~

</details>

## Deployment

The deployment uses **GitHub Actions** for checks and an **EC2 systemd timer** to pull tested commits. Nginx serves the React build from `/var/www/aligncv` and proxies API traffic to the PM2 process `aligncv-backend`.

1. A push to `main` triggers [the workflow](.github/workflows/aligncv.yml). It checks the backend syntax and PDF dependency, runs the tests and builds React.
2. After successful checks, the publish job advances `aligncv-ready` if the tested commit is still the tip of `main`.
3. The EC2 timer checks that branch roughly every two minutes. [The deployment script](ops/redeploy.sh) skips unchanged commits, prepares a temporary build and restarts the backend through PM2.
4. Once the local API responds, the script publishes the frontend assets and records the deployed commit. A failed backend restart may interrupt service. There is no automatic rollback.

See [DEPLOYMENT.md](DEPLOYMENT.md) for the one-time setup on an existing Ubuntu EC2 host, manual redeployment and recovery. This setup assumes PM2 and Nginx are already configured. Avoid running the standalone `deploy.sh` alongside it because both setups manage the same backend port.

> Use synthetic data on an HTTP demo. Enable HTTPS before accepting personal resumes. Keep the Express port private and limit repository write access to trusted maintainers.

### Verify a release

A green [Actions run](https://github.com/ayushsingh47744/AlignCV/actions) confirms that the release is ready. On EC2, compare the first two commit hashes below to check whether the server published it.

~~~bash
cd ~/AlignCV
cat ~/.local/state/aligncv/live
git ls-remote origin refs/heads/aligncv-ready
systemctl is-active aligncv-deploy.timer
sudo journalctl -u aligncv-deploy.service -n 20 --no-pager
~~~

After the hashes match, refresh the browser and test the changed feature. The deployment check only verifies that the API responds.

## Local checks

Run from the repository root in Bash or PowerShell.

~~~bash
npm --prefix backend ci
npm --prefix backend test
npm --prefix frontend ci
npm --prefix frontend run build
~~~

The tests cover whole-word matching, aliases, duplicate keywords, the full scoring rubric and insufficient job descriptions.

---

Built by [Ayush Singh](https://github.com/ayushsingh47744).
