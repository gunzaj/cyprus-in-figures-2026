# Cyprus in Figures 2026: Interactive Dashboard

**Live site: https://gunzaj.github.io/cyprus-in-figures-2026/**

An interactive dashboard built from *Cyprus in Figures, 2026 Edition*, published by the Statistical Service of Cyprus (CYSTAT). It turns the 48-page report into seven chapters you can click through: highlights, people and districts, economy and prices, tourism and trade, climate, energy and sectors, Cyprus in the EU, and all the source tables.

What's in it:

- KPI cards with sparklines for population, GDP, unemployment and tourist arrivals
- A district explorer, climate charts by weather station, and EU-27 rankings with Cyprus highlighted
- Searchable trade partners and a searchable index of all 31 tables
- The 18 charts from the report that have no printed numbers, shown as the original crops instead of guessed values
- A light/dark toggle that follows your system setting by default

All figures come from the report. Data refers to the Government-controlled area unless stated otherwise, and "p" marks provisional figures.

## Source

Statistical Service of Cyprus, *Cyprus in Figures, 2026 Edition*. The data belongs to CYSTAT; this project only presents it. Official site: https://www.cystat.gov.cy

## Run locally

```bash
npm install
npm run dev
```

`npm run build` writes the static site to `dist/`. Pushes to `main` are deployed to GitHub Pages by the workflow in `.github/workflows/deploy.yml`.

## License

Code is under the [MIT License](LICENSE). The underlying statistics and report charts are published by the Statistical Service of Cyprus.

## CYSTAT-DB Enrichments

Long-term and district-level series are snapshotted from the Statistical Service of Cyprus PX-Web API (`https://cystatdb.cystat.gov.cy/api/v1/en/8.CYSTAT-DB/`) into `src/data/cystat-db.json` so the site remains 100% static for GitHub Pages. CYSTAT-DB vintages are cited separately from the 2026 Pocket-Book PDF tables.

To refresh the CYSTAT-DB snapshot:

```bash
npm run fetch:cystat
```
