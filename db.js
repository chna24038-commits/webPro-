const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "data.json");

function load() {
  if (!fs.existsSync(DB_PATH)) {
    const init = {
      spots: [],
      reports: [],
      nextSpotId: 1,
      nextReportId: 1
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(init, null, 2), "utf-8");
  }
  return JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
}

function save(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

function initDb() {
  const data = load();
  if (data.spots.length === 0) {
    data.spots.push(
      {
        id: data.nextSpotId++,
        name: "海老名駅付近：橋梁A",
        lat: 35.4532,
        lng: 139.3907,
        damage_type: "塩害",
        priority: 4,
        created_at: new Date().toISOString()
      },
      {
        id: data.nextSpotId++,
        name: "国分寺：高架下B",
        lat: 35.7019,
        lng: 139.4806,
        damage_type: "中性化",
        priority: 3,
        created_at: new Date().toISOString()
      }
    );
    save(data);
  }
}

function listSpots({ q = "", damage = "" }) {
  const data = load();
  return data.spots.filter(s =>
    (!q || s.name.includes(q)) &&
    (!damage || s.damage_type === damage)
  );
}

function getSpot(id) {
  const data = load();
  return data.spots.find(s => s.id === id) || null;
}

function addSpot({ name, lat, lng, damage_type = "", priority = 3 }) {
  const data = load();
  const spot = {
    id: data.nextSpotId++,
    name,
    lat,
    lng,
    damage_type,
    priority,
    created_at: new Date().toISOString()
  };
  data.spots.push(spot);
  save(data);
  return spot;
}

function listReports(spotId) {
  const data = load();
  return data.reports.filter(r => r.spot_id === spotId);
}

function addReport({ spot_id, note, condition_score = 3 }) {
  const data = load();
  const report = {
    id: data.nextReportId++,
    spot_id,
    note,
    condition_score,
    created_at: new Date().toISOString()
  };
  data.reports.push(report);
  save(data);
  return report;
}

module.exports = {
  initDb,
  listSpots,
  getSpot,
  addSpot,
  listReports,
  addReport
};
