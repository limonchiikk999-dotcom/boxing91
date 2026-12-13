import { readFile, writeFile } from "node:fs/promises";

const apiKey = process.env.BOXERBOOK_API_KEY;
if (!apiKey) {
  throw new Error("Missing BOXERBOOK_API_KEY. Add it in GitHub repository Settings → Secrets and variables → Actions.");
}

const API = "https://boxerbook.com/v1";

async function getJson(path) {
  const response = await fetch(API + path, {
    headers: {
      "Accept": "application/json",
      "Authorization": "Bearer " + apiKey,
      "User-Agent": "BOXING91-Site/1.0"
    }
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Boxerbook API returned HTTP ${response.status}: ${body.slice(0, 500)}`);
  }

  return response.json();
}

const [schedule, results] = await Promise.all([
  getJson("/schedule?when=30d&limit=50"),
  getJson("/results?days=14&limit=50")
]);

if (!Array.isArray(schedule.events) || !Array.isArray(results.bouts)) {
  throw new Error("Unexpected Boxerbook API response. No files were changed.");
}

const upcoming = schedule.events.flatMap(event =>
  (Array.isArray(event.bouts) ? event.bouts : []).map(bout => {
    if (!bout.a?.name || !bout.b?.name || !bout.url) return null;
    const state = String(bout.status || "").toLowerCase();
    if (["cancelled", "canceled", "postponed"].includes(state)) return null;

    return {
      id: bout.id ? String(bout.id) : undefined,
      date: bout.date || event.date || null,
      fighter1: bout.a.name,
      fighter2: bout.b.name,
      record1: bout.a.record || null,
      record2: bout.b.record || null,
      rounds: bout.scheduled_rounds || null,
      status: state === "live" ? "live" : "upcoming",
      weight: bout.division || null,
      event: event.promoter || "Профессиональный бокс",
      venue: [event.venue, event.city, event.country].filter(Boolean).join(", ") || null,
      source_url: bout.url,
      source_name: "Boxerbook"
    };
  }).filter(Boolean)
);

const completed = results.bouts.map(bout => {
  if (!bout.a?.name || !bout.b?.name || !bout.url) return null;
  let winner = null;
  if (bout.winner === "a") winner = bout.a.name;
  else if (bout.winner === "b") winner = bout.b.name;
  else if (bout.winner === "draw") winner = "Ничья";
  else if (bout.winner === "nc") winner = "Без результата";

  return {
    id: bout.id ? String(bout.id) : undefined,
    date: bout.date || null,
    fighter1: bout.a.name,
    fighter2: bout.b.name,
    record1: bout.a.record || null,
    record2: bout.b.record || null,
    rounds: bout.scheduled_rounds || null,
    status: "done",
    weight: bout.division || null,
    event: bout.title_text || "Завершённый поединок",
    venue: null,
    winner,
    method: bout.method || null,
    round: bout.round || null,
    source_url: bout.url,
    source_name: "Boxerbook"
  };
}).filter(Boolean);

const unique = new Map();
for (const fight of [...completed, ...upcoming]) {
  const key = fight.id || [fight.date, fight.fighter1, fight.fighter2].join("|");
  if (!unique.has(key)) unique.set(key, fight);
}

const fights = [...unique.values()].sort((a, b) => {
  if (a.status !== b.status) return a.status === "done" ? 1 : -1;
  return a.status === "done"
    ? String(b.date || "").localeCompare(String(a.date || ""))
    : String(a.date || "").localeCompare(String(b.date || ""));
});

const output = {
  updated_at: new Date().toISOString(),
  source: "Boxerbook",
  source_url: "https://boxerbook.com/ru/usloviya#data",
  notice: "Данные автоматически обновляются из Boxerbook. Проверяйте источник конкретного поединка.",
  fights
};

const target = new URL("../../data/fights.json", import.meta.url);
await writeFile(target, JSON.stringify(output, null, 2) + "\n", "utf8");
console.log(`Prepared ${fights.length} sourced fight records.`);
