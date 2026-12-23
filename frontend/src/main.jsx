import History, { historyHeaders } from "./History.jsx";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  FileText,
  BriefcaseBusiness,
  ArrowRight,
  UploadCloud,
  ShieldCheck,
  Sparkles,
  Printer,
  ArrowLeft,
  CircleHelp,
  X,
  Check,
  TriangleAlert,
} from "lucide-react";
import "./style.css";
const sample = `Rahul Yadav • Data Engineer
Skills: Python, SQL, AWS Glue, Spark, S3, ETL, Athena
Projects
Built ETL pipelines for YouTube analytics with Python on AWS.
Processed 50,000 records daily with Spark and S3.
Automated data validation with SQL and AWS Glue.
Education
B.Tech in Computer Science`;
const example = `Cloud Data Engineer
Develop ETL pipelines in Python and SQL on AWS. Use Spark, AWS Glue and S3 for data processing. Monitor pipelines with Airflow, implement data validation and manage deployments with Docker. Familiarity with Athena and Redshift is helpful.`;
function Art() {
  return (
    <svg className="art" viewBox="0 0 310 166" aria-hidden="true">
      <defs>
        <pattern id="dots" width="11" height="11" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.2" fill="#c8bff5" />
        </pattern>
      </defs>
      <rect y="20" width="310" height="135" fill="url(#dots)" />
      <g transform="rotate(-12 150 82)">
        <rect
          x="79"
          y="16"
          width="115"
          height="137"
          rx="12"
          fill="#b9a8ff"
          stroke="#31255f"
          strokeWidth="2"
        />
      </g>
      <g transform="rotate(8 156 84)">
        <rect x="102" y="9" width="115" height="143" rx="12" fill="#302957" />
        <rect
          x="99"
          y="6"
          width="115"
          height="143"
          rx="12"
          fill="white"
          stroke="#302957"
          strokeWidth="2"
        />
        <circle cx="128" cy="37" r="15" fill="#dbd4ff" />
        <path
          d="M154 31h39M154 42h24M119 68h74M119 81h57M119 94h68M119 116h31"
          stroke="#b3a5ec"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>
      <circle cx="211" cy="112" r="36" fill="#322859" />
      <circle
        cx="209"
        cy="109"
        r="35"
        fill="#bcf4cc"
        stroke="#302957"
        strokeWidth="2"
      />
      <path
        d="M194 109l10 10 21-22"
        fill="none"
        stroke="#253347"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M50 70q3 20 20 21-17 2-20 21-2-19-20-21 18-2 20-21M255 8q2 16 16 19-14 2-16 18-3-16-17-18 14-3 17-19"
        fill="#7854ee"
        stroke="#302957"
        strokeWidth="1.6"
      />
    </svg>
  );
}
function App() {
  const [db, setDb] = useState(false),
    [save, setSave] = useState(false);
  const [resume, R] = useState(""),
    [file, F] = useState(null),
    [job, J] = useState(""),
    [paste, P] = useState(false),
    [result, S] = useState(null),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [enabled, A] = useState(false),
    [ai, C] = useState(false);
  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((r) => {
        A(r.ai);
        setDb(r.history);
      })
      .catch(() => {});
  }, []);
  function load(f) {
    if (!f) return;
    if (f.size > 3145728 || !/[.](pdf|docx|txt)$/i.test(f.name)) {
      F(null);
      E("Choose a PDF, DOCX or TXT up to 3 MB.");
      return;
    }
    F(f);
    E("");
  }
  async function analyze(e) {
    e.preventDefault();
    E("");
    if (paste ? resume.trim().length < 80 : !file)
      return E("Upload a resume or paste at least 80 characters.");
    if (job.trim().length < 40)
      return E("Add at least 40 characters of job description.");
    B(true);
    const data = new FormData();
    if (paste) data.append("resume", resume);
    else data.append("file", file);
    data.append("job", job);
    data.append("ai", ai ? "yes" : "no");
    try {
      if (save) data.append("save", "yes");
      let headers = {};
      if (save)
        try {
          headers = historyHeaders();
        } catch {}
      const r = await fetch("/api/score", {
          method: "POST",
          headers,
          body: data,
        }),
        d = await r.json();
      if (!r.ok) E(d.error);
      else {
        S(d);
        window.scrollTo(0, 0);
      }
    } catch {
      E("Connection failed. Check your server and try again.");
    } finally {
      B(false);
    }
  }
  return (
    <>
      <header>
        <nav>
          <strong>
            <i>
              <Layers />
            </i>
            AlignCV
          </strong>
          <button onClick={() => document.querySelector("dialog").showModal()}>
            <CircleHelp /> How scoring works
          </button>
        </nav>
      </header>
      <dialog>
        <button
          className="close"
          onClick={() => document.querySelector("dialog").close()}
          aria-label="Close"
        >
          <X />
        </button>
        <h2>Inside the score</h2>
        <p>
          TextRank ranks words that appear near other important words in the job
          description. Your resume earns up to 60 points for covering the top 16
          terms.
        </p>
        <p>
          Get 5 points per line with a recognized action verb (up to 15), 8 per
          action line with a recognized metric (up to 16), and 3 each for
          skills, education and experience or project cues.
        </p>
        <p>
          English only. Exact word matching can miss synonyms and context. This
          practice score cannot predict a hiring decision. Optional Gemini
          coaching never changes the score.
        </p>
      </dialog>
      <main>
        {result ? (
          <Report d={result} edit={() => S(null)} />
        ) : (
          <>
            <section className="hero">
              <div>
                <b>
                  <Sparkles /> RESUME MATCH CHECKER
                </b>
                <h1>
                  How well does your
                  <br />
                  resume <em>fit the role?</em>
                </h1>
              </div>
              <Art />
            </section>
            <form onSubmit={analyze}>
              <fieldset disabled={busy}>
                <div className="grid">
                  <article>
                    <div className="row">
                      <h2>
                        <FileText /> Your resume
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          P(!paste);
                          E("");
                        }}
                      >
                        {paste ? "Upload file" : "Paste text"}
                      </button>
                    </div>
                    {paste ? (
                      <textarea
                        aria-label="Resume"
                        maxLength={30000}
                        value={resume}
                        placeholder="Paste your resume text here…"
                        onChange={(e) => R(e.target.value)}
                      />
                    ) : (
                      <label
                        className="drop"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (!busy) load(e.dataTransfer.files[0]);
                        }}
                      >
                        <input
                          type="file"
                          accept=".pdf,.docx,.txt"
                          onChange={(e) => {
                            load(e.target.files[0]);
                            e.target.value = "";
                          }}
                        />
                        <i>{file ? <Check /> : <UploadCloud />}</i>
                        <strong>
                          {file ? file.name : "Drop your resume here"}
                        </strong>
                        <span>
                          {file ? "Click to replace" : "or "}{" "}
                          {!file && <u>browse files</u>}
                        </span>
                        <small>PDF, DOCX or TXT · Max 3 MB</small>
                      </label>
                    )}
                  </article>
                  <article>
                    <div className="row">
                      <h2>
                        <BriefcaseBusiness /> Job description
                      </h2>
                      <button
                        type="button"
                        onClick={() => J("")}
                        disabled={!job}
                      >
                        Clear
                      </button>
                    </div>
                    <div className="job">
                      <textarea
                        aria-label="Job description"
                        maxLength={10000}
                        value={job}
                        placeholder="Paste the job description here, including responsibilities, skills and requirements…"
                        onChange={(e) => J(e.target.value)}
                      />
                      <small>{job.length.toLocaleString()} / 10,000</small>
                    </div>
                  </article>
                </div>
                {db && (
                  <label className="consent">
                    <input
                      type="checkbox"
                      checked={save}
                      onChange={(e) => setSave(e.target.checked)}
                    />{" "}
                    Save score and term counts for 30 days on this browser’s
                    history
                  </label>
                )}
                {enabled && (
                  <label className="consent">
                    <input
                      type="checkbox"
                      checked={ai}
                      onChange={(e) => C(e.target.checked)}
                    />{" "}
                    Send resume and job text to Google Gemini for extra AI
                    coaching
                  </label>
                )}
                {error && (
                  <p role="alert">
                    <TriangleAlert /> {error}
                  </p>
                )}
                <div className="row actions">
                  <button
                    type="button"
                    onClick={() => {
                      P(true);
                      R(sample);
                      J(example);
                      E("");
                      F(null);
                      C(false);
                    }}
                  >
                    <Sparkles /> Try a sample
                  </button>
                  <button className="primary">
                    {busy ? "Analyzing…" : "Analyze resume"} <ArrowRight />
                  </button>
                </div>
              </fieldset>
            </form>
            <footer>
              <ShieldCheck />{" "}
              {ai
                ? "Gemini sharing enabled for this analysis."
                : "Analyzed on this server. No resume files saved."}
            </footer>
          </>
        )}
        {db && <History result={result} />}
      </main>
    </>
  );
}
function Report({ d, edit }) {
  return (
    <>
      <div className="row tools">
        <button onClick={edit}>
          <ArrowLeft /> Edit inputs
        </button>
        <button onClick={() => window.print()}>
          <Printer /> Print / Save PDF
        </button>
      </div>
      <div className="grid">
        <article>
          <b>RESUME MATCH</b>
          <h1>
            {d.total}
            <small> / 100</small>
          </h1>
          {d.breakdown.map(([name, v, m]) => (
            <div key={name}>
              <div className="row">
                {name}
                <strong>
                  {v} / {m}
                </strong>
              </div>
              <progress value={v} max={m} />
            </div>
          ))}
        </article>
        <article>
          <h2>Job terms found ({d.matched.length})</h2>
          <p>
            {d.matched.map((t) => (
              <span className="tag" key={t}>
                {t}
              </span>
            ))}
            {!d.matched.length && "No matches yet."}
          </p>
          <h2>Terms to review ({d.missing.length})</h2>
          <p>
            {d.missing.map((t) => (
              <span key={t} className="tag miss">
                {t}
              </span>
            ))}
            {!d.missing.length && "All selected terms found."}
          </p>
        </article>
      </div>
      {d.saved === false && <p role="alert">Score could not be saved.</p>}
      <article className="tips">
        <h2>
          <Sparkles /> Suggested edits
        </h2>
        {d.tips.map((t) => (
          <p key={t}>{t}</p>
        ))}
        {d.warning && <p>{d.warning}</p>}
        {d.coach && (
          <>
            <h2>Gemini coaching</h2>
            <p style={{ whiteSpace: "pre-wrap" }}>{d.coach}</p>
          </>
        )}
      </article>
      <footer>Practice score only. Review all suggestions for accuracy.</footer>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
