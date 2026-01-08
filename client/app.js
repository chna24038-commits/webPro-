const API_BASE = "http://localhost:3000/api";

let map;
let markers = new Map();
let selectedSpot = null;

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[m]));
}

function initMap() {
  map = L.map("map").setView([35.6812, 139.7671], 11);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors",
  }).addTo(map);

  // 地図クリックで「スポット追加」フォームの緯度経度を自動入力
  map.on("click", (e) => {
    const lat = e.latlng.lat;
    const lng = e.latlng.lng;
    document.querySelector('#spotForm [name="lat"]').value = lat.toFixed(6);
    document.querySelector('#spotForm [name="lng"]').value = lng.toFixed(6);
  });
}

async function apiGet(path) {
  const res = await fetch(API_BASE + path);
  if (!res.ok) throw new Error(`GET ${path} failed`);
  return res.json();
}

async function apiPost(path, body) {
  const res = await fetch(API_BASE + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw new Error(msg.message || `POST ${path} failed`);
  }
  return res.json();
}

function clearMarkers() {
  for (const m of markers.values()) map.removeLayer(m);
  markers.clear();
}

function renderSpotList(spots) {
  const ul = document.querySelector("#spots");
  ul.innerHTML = "";

  clearMarkers();

  for (const s of spots) {
    // list item
    const li = document.createElement("li");
    li.className = "cardItem";
    li.innerHTML = `
      <div class="row">
        <strong>${escapeHtml(s.name)}</strong>
        <span class="tag">優先度 ${s.priority ?? 3}</span>
      </div>
      <div class="sub">劣化: ${escapeHtml(s.damage_type || "-")}</div>
      <button class="btnSmall" type="button">詳細を見る</button>
    `;
    li.querySelector("button").addEventListener("click", () => selectSpot(s));
    ul.appendChild(li);

    // marker
    const marker = L.marker([s.lat, s.lng]).addTo(map);
    marker.on("click", () => selectSpot(s));
    markers.set(s.id, marker);
  }
}

async function selectSpot(spot) {
  selectedSpot = spot;

  document.querySelector("#detailTitle").textContent = `スポット詳細：${spot.name}`;
  document.querySelector('#reportForm [name="spot_id"]').value = spot.id;

  map.setView([spot.lat, spot.lng], 15);

  await refreshReports();
}

function renderReports(reports) {
  const ul = document.querySelector("#reports");
  ul.innerHTML = "";

  if (reports.length === 0) {
    const li = document.createElement("li");
    li.className = "cardItem";
    li.innerHTML = `<div class="sub">まだレポートがありません。</div>`;
    ul.appendChild(li);
    return;
  }

  for (const r of reports) {
    const li = document.createElement("li");
    li.className = "cardItem";
    li.innerHTML = `
      <div class="row">
        <strong>状態 ${r.condition_score}</strong>
        <span class="tag">${escapeHtml(r.created_at)}</span>
      </div>
      <div class="sub">${escapeHtml(r.note)}</div>
    `;
    ul.appendChild(li);
  }
}

async function refreshSpots() {
  const q = document.querySelector("#q").value.trim();
  const damage = document.querySelector("#damage").value.trim();
  const url = new URL(API_BASE + "/spots");
  if (q) url.searchParams.set("q", q);
  if (damage) url.searchParams.set("damage", damage);

  const res = await fetch(url);
  const spots = await res.json();
  renderSpotList(spots);

  // 選択中スポットがあるなら、再取得した配列から同じidを探して維持
  if (selectedSpot) {
    const found = spots.find((s) => s.id === selectedSpot.id);
    if (found) selectedSpot = found;
  }
}

async function refreshReports() {
  if (!selectedSpot) {
    document.querySelector("#reports").innerHTML = "";
    return;
  }
  const reports = await apiGet(`/reports?spotId=${selectedSpot.id}`);
  renderReports(reports);
}

function useGeolocation() {
  if (!navigator.geolocation) {
    alert("このブラウザは位置情報に対応していません");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      map.setView([latitude, longitude], 15);
      L.circle([latitude, longitude], { radius: 30 }).addTo(map);
    },
    () => alert("位置情報の取得に失敗しました（許可を確認）")
  );
}

async function onSearch(e) {
  e.preventDefault();
  await refreshSpots();
}

async function onAddSpot(e) {
  e.preventDefault();
  const fd = new FormData(e.target);

  const body = {
    name: fd.get("name"),
    lat: Number(fd.get("lat")),
    lng: Number(fd.get("lng")),
    damage_type: fd.get("damage_type") || "",
    priority: Number(fd.get("priority") || 3),
  };

  try {
    const spot = await apiPost("/spots", body);
    e.target.reset();
    await refreshSpots();
    await selectSpot(spot);
  } catch (err) {
    alert(err.message);
  }
}

async function onAddReport(e) {
  e.preventDefault();
  if (!selectedSpot) {
    alert("先にスポットを選択してください");
    return;
  }

  const fd = new FormData(e.target);
  const body = {
    spot_id: Number(fd.get("spot_id")),
    note: fd.get("note"),
    condition_score: Number(fd.get("condition_score")),
  };

  try {
    await apiPost("/reports", body);
    e.target.reset();
    await refreshReports();
  } catch (err) {
    alert(err.message);
  }
}

document.querySelector("#searchForm").addEventListener("submit", onSearch);
document.querySelector("#btnGeo").addEventListener("click", useGeolocation);
document.querySelector("#spotForm").addEventListener("submit", onAddSpot);
document.querySelector("#reportForm").addEventListener("submit", onAddReport);

initMap();
refreshSpots().catch(() => {
  alert("APIに接続できません。server を起動しているか確認してください。");
});
