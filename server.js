const express = require("express");
const cors = require("cors");
const {
  initDb,
  listSpots,
  getSpot,
  addSpot,
  listReports,
  addReport
} = require("./db");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

initDb();

/* ヘルスチェック */
app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

/* スポット一覧 */
app.get("/api/spots", (req, res) => {
  const { q = "", damage = "" } = req.query;
  res.json(listSpots({ q, damage }));
});

/* スポット取得 */
app.get("/api/spots/:id", (req, res) => {
  const spot = getSpot(Number(req.params.id));
  if (!spot) return res.status(404).json({ error: "not found" });
  res.json(spot);
});

/* スポット追加 */
app.post("/api/spots", (req, res) => {
  const spot = addSpot(req.body);
  res.status(201).json(spot);
});

/* レポート一覧 */
app.get("/api/spots/:id/reports", (req, res) => {
  res.json(listReports(Number(req.params.id)));
});

/* レポート追加 */
app.post("/api/spots/:id/reports", (req, res) => {
  const report = addReport({
    spot_id: Number(req.params.id),
    ...req.body
  });
  res.status(201).json(report);
});

app.listen(PORT, () => {
  console.log(`API: http://localhost:${PORT}`);
});
