import React, { useEffect, useState } from "react";
export function historyHeaders() {
  let key = localStorage.getItem("aligncv-key");
  if (!key) {
    key = Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    localStorage.setItem("aligncv-key", key);
  }
  return { "X-History-Key": key };
}
export default function History({ result }) {
  const [rows, setRows] = useState([]),
    [error, setError] = useState(false);
  useEffect(() => {
    const ctl = new AbortController();
    async function load() {
      try {
        const r = await fetch("/api/history", {
          headers: historyHeaders(),
          signal: ctl.signal,
        });
        if (!r.ok) throw Error();
        setRows(await r.json());
        setError(false);
      } catch {
        if (!ctl.signal.aborted) setError(true);
      }
    }
    load();
    return () => ctl.abort();
  }, [result]);
  async function clear() {
    if (!confirm("Delete all scores saved from this browser?")) return;
    try {
      const r = await fetch("/api/history", {
        method: "DELETE",
        headers: historyHeaders(),
      });
      if (!r.ok) throw Error();
      setRows([]);
      setError(false);
    } catch {
      setError(true);
    }
  }
  return (
    <article className="history">
      <div className="row">
        <h2>Score history</h2>
        {rows.length > 0 && <button onClick={clear}>Clear all</button>}
      </div>
      {error ? (
        <p>History unavailable. Check your connection or browser storage.</p>
      ) : rows.length === 0 ? (
        <p>No saved scores yet. Select the save option before analyzing.</p>
      ) : (
        <>
          <p>Latest scores from this browser · 30-day retention</p>
          {rows.map((r) => (
            <div className="row entry" key={r._id}>
              <small>{new Date(r.createdAt).toLocaleString()}</small>
              <span>
                {r.found}/{r.terms} terms
              </span>
              <strong>{r.total}/100</strong>
            </div>
          ))}
        </>
      )}
    </article>
  );
}
