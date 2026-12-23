// TextRank on a weighted, undirected four-token co-occurrence graph.
const stop = new Set(
  "the and or a to for of with as in at on by is are be our your you we will work working role experience ability candidate must required knowledge strong team using looking skills have years plus an this that from who can build good including job should about us across need join such into also all new highly preferred proven use used familiarity helpful develop manage implement monitor able demonstrated familiar passion excellent solid minimum related relevant proficiency proficient ideal desired opportunity tasks day duties teams responsible company position successful apply understanding seeking responsibilities qualifications requirements".split(
    " ",
  ),
);
function tokens(s) {
  return (
    s
      .toLowerCase()
      .replace(/node\.js/g, "nodejs")
      .replace(/react\.js/g, "react")
      .replace(/amazon web services/g, "aws")
      .replace(/java ?script/g, "javascript")
      .replace(/ci\/cd/g, "cicd")
      .match(/[a-z0-9][a-z0-9+#]*/g) || []
  ).filter((w) => w.length > 1 && !stop.has(w) && !/^\d+$/.test(w));
}
export function keywords(s) {
  const words = tokens(s),
    graph = new Map();
  words.forEach((w, i) => {
    if (!graph.has(w)) graph.set(w, new Map());
    for (const v of words.slice(Math.max(0, i - 3), i)) {
      if (w === v) continue;
      for (const [a, b] of [
        [w, v],
        [v, w],
      ])
        graph.get(a).set(b, (graph.get(a).get(b) || 0) + 1);
    }
  });
  const total = new Map(
    [...graph].map(([w, e]) => [w, [...e.values()].reduce((a, b) => a + b, 0)]),
  );
  let rank = new Map([...graph.keys()].map((w) => [w, 1]));
  for (let i = 0; i < 20; i++) {
    const next = new Map();
    for (const [w, edges] of graph) {
      let r = 0.15;
      for (const [v, n] of edges) r += (0.85 * n * rank.get(v)) / total.get(v);
      next.set(w, r);
    }
    rank = next;
  }
  return [...rank.keys()]
    .sort((a, b) => rank.get(b) - rank.get(a))
    .slice(0, 16);
}
export function score(resume, job) {
  const terms = keywords(job);
  if (terms.length < 4)
    throw Error(
      "Include at least four distinct job skills or responsibilities in English.",
    );
  const have = new Set(tokens(resume)),
    matched = terms.filter((w) => have.has(w)),
    missing = terms.filter((w) => !have.has(w));
  const lines = resume
    .split(/[\n•]+|\.\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const actions = lines.filter((s) =>
    /\b(built|designed|developed|led|implemented|created|reduced|improved|increased|managed|launched|delivered|deployed|optimized|automated|analyzed|maintained|processed|trained|supported|coordinated|resolved|achieved|scaled)\b/i.test(
      s,
    ),
  );
  const impact = actions.filter((s) =>
    /\b\d+(?:[.,]\d+)?(?:%|x\b|\+|\s+(?:users|hours|records|customers|requests|seconds|minutes|clients|teams|files|ms|reports|projects|students|people|days)\b)/i.test(
      s,
    ),
  );
  const absent = ["Skills", "Education", "Experience or projects"].filter(
    (_, i) =>
      ![
        /\b(skills|technologies|tools|competencies)\b/i,
        /\b(education|qualifications|degree)\b/i,
        /\b(experience|projects?|employment|internships?)\b/i,
      ][i].test(resume),
  );
  const breakdown = [
    ["Job terms", Math.round((60 * matched.length) / terms.length), 60],
    ["Action statements", Math.min(3, actions.length) * 5, 15],
    ["Measurable results", Math.min(2, impact.length) * 8, 16],
    ["Section cues", (3 - absent.length) * 3, 9],
  ];
  const tips = [];
  if (missing.length)
    tips.push(
      "If accurate, add a project example related to " +
        missing.slice(0, 3).join(", ") +
        ". Describe a real task instead of listing keywords.",
    );
  if (actions.length < 3)
    tips.push(
      "Aim for three clear examples of your contribution. Start with a verb such as “Built”, “Led” or “Improved”.",
    );
  if (impact.length < 2)
    tips.push(
      "Quantify two achievements with verified numbers. For example, “Reduced processing time from [before] to [after] by [change].”",
    );
  if (absent.length)
    tips.push(
      "Check your section headings. We couldn’t identify " +
        absent.join(", ") +
        ".",
    );
  if (!tips.length)
    tips.push(
      "Lead with the achievement most relevant to this role. Check that every figure is accurate and easy to explain.",
    );
  return {
    matched,
    missing,
    breakdown,
    total: breakdown.reduce((a, b) => a + b[1], 0),
    tips,
  };
}
