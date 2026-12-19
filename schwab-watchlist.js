// Session-only Schwab export reconciliation. No broker APIs, storage, or uploads.
export const IMPORT_LIMIT = 1000;
export const SCAN_BATCH_LIMIT = 20;
export const MAX_FILE_BYTES = 2 * 1024 * 1024;
const scanTypes = new Map([
  ["Equity / listed security", "Stock"], ["REIT", "Stock"],
  ["ETF / ETP", "ETF"], ["Crypto-linked ETP", "ETF"]
]);
const str = (value, max) => typeof value === "string" && value.length <= max ? value : "";
const allowedSymbol = /^[A-Z0-9][A-Z0-9.^_-]{0,19}$/;

export function reconcileSchwabExport(data, library) {
  if (data?.schema_version !== 1 || !Array.isArray(data.symbols) ||
      !data.symbols.length || data.symbols.length > IMPORT_LIMIT ||
      !Array.isArray(data.watchlists) || data.watchlists.length > 100) {
    throw new Error("Choose a RO’Lyfe consolidated watchlist JSON (schema v1, up to 1,000 symbols).");
  }
  const libraryBySymbol = new Map(library.map(item => [item.symbol, item]));
  const seen = new Set(), groups = new Set(), rows = [];
  for (const group of data.watchlists) {
    const name = str(group?.name, 160);
    if (!name) throw new Error("An original watchlist name is missing or too long.");
    groups.add(name);
  }
  for (const row of data.symbols) {
    const symbol = str(row?.symbol, 40);
    if (!symbol || symbol !== symbol.trim() || symbol !== symbol.toUpperCase() ||
        !/^[A-Z0-9$^/._-]+$/.test(symbol) || seen.has(symbol)) {
      throw new Error("Invalid or duplicate symbol in consolidated export. No symbols were imported.");
    }
    if (!Array.isArray(row.watchlists) || !row.watchlists.length ||
        row.watchlists.some(name => !groups.has(name))) {
      throw new Error("A symbol has missing or unknown original watchlist membership.");
    }
    seen.add(symbol);
    const sourceStatus = str(row.source_status, 100);
    const reviewStatus = str(row.review_status, 100);
    const category = str(row.asset_category_inferred, 100);
    const type = scanTypes.get(category);
    const match = libraryBySymbol.get(symbol);
    const validCandidate = sourceStatus === "Not marked invalid" &&
      reviewStatus === "Unverified candidate";
    let state, reason;
    if (!validCandidate) {
      state = "review"; reason = "Export flagged; excluded from scan";
    } else if (!type || !allowedSymbol.test(symbol)) {
      state = "unsupported"; reason = "Unsupported asset or identifier for equity/ETF scanner";
    } else if (match && match.type !== type) {
      state = "review"; reason = "Library asset type conflicts with export; review identity";
    } else if (match) {
      state = "matched"; reason = "Exact symbol and inferred asset type match; not live-verified";
    } else {
      state = "new"; reason = "Not in library; candidate only, identity/provider support unverified";
    }
    rows.push({
      symbol, type: type || null, category,
      description: str(row.reported_description, 300),
      sourceStatus, reviewStatus, notes: str(row.review_notes, 2000),
      groups: [...new Set(row.watchlists)], state, reason, exactMatch: Boolean(match)
    });
  }
  const counts = Object.fromEntries(["matched","new","review","unsupported"].map(k =>
    [k, rows.filter(row => row.state === k).length]));
  return {
    date: /^\d{4}-\d{2}-\d{2}$/.test(data.summary?.source_date || "") ? data.summary.source_date : null,
    rows, groups: [...groups],
    counts: { ...counts, total: rows.length, exactOverlap: rows.filter(row => row.exactMatch).length,
      libraryOnly: [...libraryBySymbol.keys()].filter(symbol => !seen.has(symbol)).length,
      libraryTotal: libraryBySymbol.size }
  };
}

export function scanBatch(rows, { group = "", mode = "matched", page = 0 } = {}) {
  // New symbols require an explicit opt-in mode. No flagged or unsupported rows can be sent.
  if (!["matched", "new"].includes(mode)) return { rows: [], total: 0, pages: 0, page: 0 };
  const eligible = rows.filter(row => row.state === mode && (!group || row.groups.includes(group)));
  const pages = Math.ceil(eligible.length / SCAN_BATCH_LIMIT);
  const current = Math.max(0, Math.min(pages - 1, Number.isInteger(page) ? page : 0));
  return { rows: eligible.slice(current * SCAN_BATCH_LIMIT, (current + 1) * SCAN_BATCH_LIMIT), 
    total: eligible.length, pages, page: current };
}

function number(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
export function indicatorPosition(row, field) {
  // Use actual price and actual average when provided. No invented or estimated data.
  const price = number(row?.price);
  const average = number(row?.[field]);
  if (price !== null && average !== null && price > 0 && average > 0) {
    return price > average ? "Above" : price < average ? "Below" : "At";
  }
  const flag = row?.["above_" + field];
  if (flag === true || flag === 1 || flag === "true") return "Above";
  if (flag === false || flag === 0 || flag === "false") return "Not above";
  return "—";
}

export function mountSchwabImport({ root, library, isSignedIn, onBatch, onClear }) {
  const $ = id => root.querySelector("#" + id);
  let model = null, page = 0, generation = 0;
  const modes = { matched: "Library matches", new: "Other equity/ETF candidates", review: "Review required", unsupported: "Unsupported instruments", all: "All imported symbols" };
  const input = $("schwabFile"), group = $("schwabGroup"), mode = $("schwabMode");
  const status = $("schwabImportStatus"), preview = $("schwabImportRows");
  const setup = $("schwabImportControls"), activate = $("schwabUseBatch");
  function clear() {
    generation++; model = null; page = 0; input.value = ""; preview.replaceChildren();
    group.replaceChildren(new Option("All original lists", "")); mode.value = "matched";
    setup.hidden = true; activate.disabled = true; status.textContent = "No watchlist imported.";
    onClear();
  }
  function render() {
    if (!model) return;
    const filtered = model.rows.filter(r => (!group.value || r.groups.includes(group.value)) &&
      (mode.value === "all" || r.state === mode.value));
    const batch = scanBatch(model.rows, { group: group.value, mode: mode.value, page });
    const scanning = ["matched", "new"].includes(mode.value);
    const pages = Math.ceil(filtered.length / SCAN_BATCH_LIMIT);
    page = scanning ? batch.page : Math.max(0, Math.min(pages - 1, page));
    const shown = scanning ? batch.rows : filtered.slice(page * SCAN_BATCH_LIMIT, (page + 1) * SCAN_BATCH_LIMIT);
    preview.replaceChildren();
    for (const row of shown) {
      const tr = document.createElement("tr");
      for (const value of [row.symbol, row.description, row.groups.join(", "), row.reason, row.notes || "—"]) {
        const td = document.createElement("td");
        td.textContent = value; tr.append(td);
      }
      preview.append(tr);
    }
    $("schwabBatchStatus").textContent = filtered.length
      ? modes[mode.value] + " · " + filtered.length + " symbols · page " + (page+1) + " of " + pages
      : "No matching rows in this view.";
    $("schwabPrevBatch").disabled = page <= 0;
    $("schwabNextBatch").disabled = page + 1 >= pages;
    activate.disabled = !scanning || !batch.rows.length;
    activate.textContent = "Use " + batch.rows.length + " symbols in scanner";
    $("schwabNewWarning").hidden = mode.value !== "new";
  }
  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) return;
    const token = ++generation;
    model = null; page = 0; setup.hidden = true; preview.replaceChildren(); onClear();
    try {
      if (!isSignedIn()) throw new Error("Sign in before importing.");
      if (file.size > MAX_FILE_BYTES) throw new Error("Choose a JSON file smaller than 2 MB.");
      const data = JSON.parse(await file.text());
      if (token !== generation || !isSignedIn()) return;
      const next = reconcileSchwabExport(data, library);
      model = next;
      group.replaceChildren(new Option("All original lists", ""), ...next.groups.map((name, i) => new Option(name, name)));
      // The select uses an empty value only for the all-lists option.
      mode.value = "matched"; setup.hidden = false;
      const c = next.counts;
      status.textContent = (next.date ? "Export " + next.date + " · " : "") + next.groups.length + " original lists · " +
        c.total + " symbols · " + c.matched + " library matches · " + c.new + " other equity/ETF candidates · " +
        c.review + " review required · " + c.unsupported + " unsupported · " + c.libraryOnly + " library-only";
      render();
    } catch (err) {
      if (token !== generation) return;
      status.textContent = err?.message || "Could not read this export.";
      input.value = "";
    }
  });
  [group,mode].forEach(control => control.addEventListener("change", () => { page=0; render(); }));
  $("schwabPrevBatch").addEventListener("click", () => { page--; render(); });
  $("schwabNextBatch").addEventListener("click", () => { page++; render(); });
  $("schwabClear").addEventListener("click", clear);
  activate.addEventListener("click", () => {
    if (!model || !isSignedIn()) return;
    const batch = scanBatch(model.rows,{group:group.value,mode:mode.value,page});
    if (batch.rows.length) onBatch(batch.rows.map(row=>({symbol:row.symbol,type:row.type})));
  });
  return { clear };
}
