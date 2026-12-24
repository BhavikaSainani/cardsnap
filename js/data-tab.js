window.CardSnap = window.CardSnap || {};

window.CardSnap.DataTab = (() => {
  const DUCKDB_ESM = "https://cdn.jsdelivr.net/npm/@duckdb/duckdb-wasm@1.29.0/+esm";

  let db = null;
  let conn = null;
  let loadingPromise = null;
  let onDataChangedCb = null;

  const statTotal = () => document.getElementById("stat-total");
  const statDupes = () => document.getElementById("stat-dupes");
  const statMissing = () => document.getElementById("stat-missing");
  const statCorrected = () => document.getElementById("stat-corrected");
  const dupesList = () => document.getElementById("dupes-list");
  const validationList = () => document.getElementById("validation-list");
  const duckdbStatus = () => document.getElementById("duckdb-status");
  const sqlInput = () => document.getElementById("sql-input");
  const sqlError = () => document.getElementById("sql-error");
  const sqlErrorText = () => document.getElementById("sql-error-text");
  const btnRetryDuckdb = () => document.getElementById("btn-retry-duckdb");
  const sqlResults = () => document.getElementById("sql-results");

  function init(onDataChanged) {
    onDataChangedCb = onDataChanged;
    const { Storage } = window.CardSnap;

    document.getElementById("btn-export-csv").addEventListener("click", () => Storage.downloadCSV());
    document.getElementById("btn-export-json").addEventListener("click", () => Storage.downloadJSON());

    document.querySelectorAll(".sql-example-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        sqlInput().value = btn.dataset.sql;
        runSQL();
      });
    });

    document.getElementById("btn-run-sql").addEventListener("click", runSQL);
    btnRetryDuckdb().addEventListener("click", async () => {
      db = null;
      conn = null;
      loadingPromise = null;
      showSqlError("", false);
      await onTabOpen();
    });
  }

  function render() {
    const { Storage } = window.CardSnap;
    const stats = Storage.getStats();

    statTotal().textContent = String(stats.total);
    statDupes().textContent = String(stats.duplicates);
    statMissing().textContent = String(stats.missingFields);
    statCorrected().textContent = String(stats.correctedFields);

    renderDuplicates();
    renderValidation();
  }

  function renderDuplicates() {
    const { Storage } = window.CardSnap;
    const pairs = Storage.findDuplicates();
    const el = dupesList();
    el.innerHTML = "";

    if (!pairs.length) {
      el.innerHTML = '<p class="empty-muted">No duplicate cards found.</p>';
      return;
    }

    for (const pair of pairs) {
      const item = document.createElement("div");
      item.className = "dupe-item";

      const title = document.createElement("div");
      title.innerHTML = `<strong>${escapeHtml(pair.keep.name || pair.keep.company || "Unnamed")}</strong> &amp; <strong>${escapeHtml(pair.drop.name || pair.drop.company || "Unnamed")}</strong>`;

      const reason = document.createElement("div");
      reason.className = "dupe-reason";
      reason.textContent = pair.reason;

      const mergeBtn = document.createElement("button");
      mergeBtn.type = "button";
      mergeBtn.className = "btn btn-sm btn-saffron";
      mergeBtn.textContent = "Merge duplicates";
      mergeBtn.addEventListener("click", async () => {
        Storage.mergeCards(pair.keep.id, pair.drop.id);
        render();
        if (onDataChangedCb) onDataChangedCb();
        await syncDuckDBTable();
      });

      item.appendChild(title);
      item.appendChild(reason);
      item.appendChild(mergeBtn);
      el.appendChild(item);
    }
  }

  function renderValidation() {
    const { Storage } = window.CardSnap;
    const cards = Storage.getAll();
    const el = validationList();
    el.innerHTML = "";

    if (!cards.length) {
      el.innerHTML = '<p class="empty-muted">Scan or save a card to inspect field status.</p>';
      return;
    }

    const labelMap = {
      valid: "valid",
      missing: "missing",
      needs_review: "needs review",
    };

    for (const card of cards) {
      const item = document.createElement("div");
      item.className = "val-item";

      const header = document.createElement("div");
      header.innerHTML = `<strong>${escapeHtml(card.name || card.company || "Unnamed")}</strong>`;
      item.appendChild(header);

      const pills = document.createElement("div");
      pills.className = "val-pills";

      for (const key of ["name", "phones", "email", "company", "address"]) {
        const status = card.validation[key] || "missing";
        const pill = document.createElement("span");
        pill.className = `val-pill ${status}`;
        pill.textContent = `${key}: ${labelMap[status] || status}`;
        pills.appendChild(pill);
      }

      item.appendChild(pills);
      el.appendChild(item);
    }
  }

  async function ensureDuckDB() {
    if (conn) return conn;
    if (loadingPromise) return loadingPromise;

    loadingPromise = (async () => {
      duckdbStatus().textContent = "Loading DuckDB…";
      try {
        const duckdb = await import(DUCKDB_ESM);
        const bundles = duckdb.getJsDelivrBundles();
        const bundle = await duckdb.selectBundle(bundles);

        const workerUrl = URL.createObjectURL(
          new Blob([`importScripts("${bundle.mainWorker}");`], { type: "text/javascript" })
        );
        const worker = new Worker(workerUrl);
        const logger = new duckdb.ConsoleLogger();
        db = new duckdb.AsyncDuckDB(logger, worker);
        await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
        URL.revokeObjectURL(workerUrl);

        conn = await db.connect();
        duckdbStatus().textContent = "Ready";
        return conn;
      } catch (err) {
        loadingPromise = null;
        duckdbStatus().textContent = "Offline / failed";
        const loadErr = new Error(
          "Could not load the SQL engine. Check your internet connection and tap Retry. Your wallet and CSV/JSON exports still work."
        );
        loadErr.isLoadError = true;
        throw loadErr;
      }
    })();

    return loadingPromise;
  }

  async function syncDuckDBTable() {
    if (!db || !conn) return;
    const { Storage } = window.CardSnap;
    const cards = Storage.getAll();

    await conn.query("DROP TABLE IF EXISTS cards;");
    if (!cards.length) {
      await conn.query(`
        CREATE TABLE cards (
          id VARCHAR, name VARCHAR, title VARCHAR, company VARCHAR,
          phones VARCHAR, email VARCHAR, website VARCHAR, address VARCHAR,
          scanned_at VARCHAR, schema_version INTEGER,
          phone_status VARCHAR, email_status VARCHAR,
          missing_count INTEGER, corrected_count INTEGER
        );
      `);
      return;
    }

    const rows = cards.map((c) => {
      const missingCount = Storage.CLEANED_KEYS.filter((k) => c.validation[k] === "missing").length;
      return {
        id: c.id,
        name: c.name,
        title: c.title,
        company: c.company,
        phones: c.phones,
        email: c.email,
        website: c.website,
        address: c.address,
        scanned_at: c.scannedAt,
        schema_version: c.schemaVersion,
        phone_status: c.validation.phones,
        email_status: c.validation.email,
        missing_count: missingCount,
        corrected_count: (c.correctedFields || []).length,
      };
    });

    try {
      await db.dropFile("cards.json");
    } catch {
      // ignore if file does not exist yet
    }
    await db.registerFileText("cards.json", JSON.stringify(rows));
    await conn.query("CREATE TABLE cards AS SELECT * FROM read_json_auto('cards.json');");
  }

  async function onTabOpen() {
    render();
    showSqlError("", false);
    try {
      await ensureDuckDB();
      await syncDuckDBTable();
    } catch (err) {
      showSqlError(err.message, Boolean(err && err.isLoadError));
    }
  }

  function showSqlError(msg, showRetry = false) {
    const el = sqlError();
    const txt = sqlErrorText();
    const retry = btnRetryDuckdb();
    if (!msg) {
      el.classList.add("hidden");
      txt.textContent = "";
      retry.classList.add("hidden");
    } else {
      txt.textContent = msg;
      retry.classList.toggle("hidden", !showRetry);
      el.classList.remove("hidden");
    }
  }

  async function runSQL() {
    showSqlError("", false);
    const query = sqlInput().value.trim();
    if (!query) return;

    try {
      await ensureDuckDB();
      await syncDuckDBTable();
      const result = await conn.query(query);
      renderSqlTable(result);
    } catch (err) {
      showSqlError(err && err.message ? err.message : "SQL query failed.", Boolean(err && err.isLoadError));
    }
  }

  function renderSqlTable(arrowTable) {
    const container = sqlResults();
    container.innerHTML = "";

    const cols = arrowTable.schema.fields.map((f) => f.name);
    const rows = arrowTable.toArray().map((r) => r.toJSON());

    if (!rows.length) {
      container.innerHTML = '<p class="empty-muted">Query returned 0 rows.</p>';
      return;
    }

    const table = document.createElement("table");
    table.className = "sql-table";

    const thead = document.createElement("thead");
    const hr = document.createElement("tr");
    for (const c of cols) {
      const th = document.createElement("th");
      th.textContent = c;
      hr.appendChild(th);
    }
    thead.appendChild(hr);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    for (const row of rows) {
      const tr = document.createElement("tr");
      for (const c of cols) {
        const td = document.createElement("td");
        td.textContent = row[c] == null ? "" : String(row[c]);
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    container.appendChild(table);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  return {
    init,
    render,
    onTabOpen,
  };
})();
