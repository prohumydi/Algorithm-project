// ==========================================
// 1. DEFAULT SYLHET DATA
// ==========================================
const STORAGE_KEYS = {
    coords: "sylhet_coords",
    routes: "sylhet_routes"
};

const DEFAULT_CENTER = [24.8990, 91.8700];
const DEFAULT_ZOOM = 14;
const ROUTE_LINE_COLOR = "#ef4444";

const defaultCoordinates = {
    "Ambarkhana": [24.9048, 91.8687],
    "Zindabazar": [24.8949, 91.8687],
    "Chouhatta": [24.8993, 91.8684],
    "Rikabibazar": [24.8975, 91.8615],
    "Modina Market": [24.9114, 91.8492],
    "SUST Gate": [24.9182, 91.8329],
    "Bondorbazar": [24.8898, 91.8715],
    "Surma Bridge": [24.8845, 91.8685],
    "Tilagor": [24.8980, 91.9035]
};

const defaultRoutes = [
    { from: "Ambarkhana", to: "Zindabazar", distance: 2.5, fare: 30, vehicle: "CNG" },
    { from: "Ambarkhana", to: "Chouhatta", distance: 1.2, fare: 15, vehicle: "Rickshaw" },
    { from: "Chouhatta", to: "Zindabazar", distance: 1.0, fare: 10, vehicle: "Leguna" },
    { from: "Ambarkhana", to: "Rikabibazar", distance: 2.0, fare: 10, vehicle: "City Bus" },
    { from: "Rikabibazar", to: "Zindabazar", distance: 1.8, fare: 10, vehicle: "City Bus" },
    { from: "Ambarkhana", to: "Modina Market", distance: 3.5, fare: 15, vehicle: "City Bus" },
    { from: "Modina Market", to: "SUST Gate", distance: 2.5, fare: 10, vehicle: "Leguna" },
    { from: "Zindabazar", to: "Bondorbazar", distance: 1.0, fare: 10, vehicle: "Rickshaw" },
    { from: "Bondorbazar", to: "Surma Bridge", distance: 1.5, fare: 15, vehicle: "CNG" },
    { from: "Zindabazar", to: "Tilagor", distance: 4.5, fare: 20, vehicle: "City Bus" },
    { from: "Chouhatta", to: "Rikabibazar", distance: 1.1, fare: 15, vehicle: "Rickshaw" }
];

function safeParseStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
        console.warn(`Failed to parse localStorage key "${key}", using default.`, err);
        return fallback;
    }
}

// ==========================================
// 2. GRAPH DATA STRUCTURE & STORAGE
// ==========================================
class TransportGraph {
    constructor() {
        this.adjList = new Map();
        this.coords = {};
        this.routesList = [];
    }

    loadFromStorage() {
        const savedCoords = safeParseStorage(STORAGE_KEYS.coords, null);
        const savedRoutes = safeParseStorage(STORAGE_KEYS.routes, null);

        this.coords = savedCoords && typeof savedCoords === "object"
            ? { ...savedCoords }
            : { ...defaultCoordinates };

        this.routesList = Array.isArray(savedRoutes)
            ? [...savedRoutes]
            : [...defaultRoutes];

        this.rebuildGraph();
    }

    rebuildGraph() {
        this.adjList.clear();
        Object.keys(this.coords).forEach(loc => this.addLocation(loc));
        this.routesList.forEach(r => {
            this.connectNodes(r.from, r.to, r.distance, r.fare, r.vehicle);
        });
    }

    saveToStorage() {
        localStorage.setItem(STORAGE_KEYS.coords, JSON.stringify(this.coords));
        localStorage.setItem(STORAGE_KEYS.routes, JSON.stringify(this.routesList));
    }

    addLocation(location, latLng = null) {
        if (!location) return;
        if (!this.adjList.has(location)) {
            this.adjList.set(location, []);
        }
        if (Array.isArray(latLng) && latLng.length === 2 && !this.coords[location]) {
            this.coords[location] = latLng;
        }
    }

    connectNodes(from, to, distance, fare, vehicle) {
        const dist = parseFloat(distance);
        const cost = parseInt(fare, 10);
        if (!from || !to || Number.isNaN(dist) || Number.isNaN(cost)) return;

        this.addLocation(from);
        this.addLocation(to);

        this.adjList.get(from).push({ to, distance: dist, fare: cost, vehicle });
        this.adjList.get(to).push({ to: from, distance: dist, fare: cost, vehicle });
    }

    addNewRoute(from, to, distance, fare, vehicle, toLatLng) {
        const dist = parseFloat(distance);
        const cost = parseInt(fare, 10);

        if (Array.isArray(toLatLng) && toLatLng.length === 2) {
            this.coords[to] = toLatLng;
        }
        if (!this.coords[from]) {
            this.coords[from] = [...DEFAULT_CENTER];
        }
        if (!this.coords[to]) {
            this.coords[to] = [24.9020, 91.8750];
        }

        const newRoute = { from, to, distance: dist, fare: cost, vehicle };
        this.connectNodes(from, to, dist, cost, vehicle);
        this.routesList.push(newRoute);
        this.saveToStorage();
    }

    getLocations() {
        return Array.from(this.adjList.keys());
    }

    findAllRoutes(start, end) {
        if (!this.adjList.has(start) || !this.adjList.has(end)) return [];

        const allPaths = [];
        const visited = new Set();

        const dfs = (current, path, edges) => {
            visited.add(current);
            path.push(current);

            if (current === end) {
                const totalDist = edges.reduce((sum, e) => sum + e.distance, 0);
                const totalFare = edges.reduce((sum, e) => sum + e.fare, 0);
                const vehicles = edges.map(e => e.vehicle).join(" ➔ ");
                const steps = edges.map((e, i) => ({
                    from: path[i],
                    to: path[i + 1],
                    distance: e.distance,
                    fare: e.fare,
                    vehicle: e.vehicle
                }));

                allPaths.push({
                    path: [...path],
                    steps,
                    totalDist: Number(totalDist.toFixed(1)),
                    totalFare,
                    vehicles
                });
            } else {
                const neighbors = this.adjList.get(current) || [];
                for (const edge of neighbors) {
                    if (!visited.has(edge.to)) {
                        edges.push(edge);
                        dfs(edge.to, path, edges);
                        edges.pop();
                    }
                }
            }

            path.pop();
            visited.delete(current);
        };

        dfs(start, [], []);
        return allPaths;
    }
}

// ==========================================
// 3. MAP INITIALIZATION & RENDERING
// ==========================================
const map = L.map("map").setView(DEFAULT_CENTER, DEFAULT_ZOOM);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors"
}).addTo(map);

const markersLayer = L.layerGroup().addTo(map);
const routeLineLayer = L.layerGroup().addTo(map);
const sylhetMap = new TransportGraph();

let currentRoutesCache = [];

map.on("click", function(e) {
    const lat = e.latlng.lat.toFixed(5);
    const lng = e.latlng.lng.toFixed(5);

    const coordEl = document.getElementById("clickedCoords");
    const latInput = document.getElementById("toLat");
    const lngInput = document.getElementById("toLng");

    if (coordEl) coordEl.innerText = `Selected: ${lat}, ${lng}`;
    if (latInput) latInput.value = lat;
    if (lngInput) lngInput.value = lng;
});

function renderMapMarkers() {
    markersLayer.clearLayers();

    const startEl = document.getElementById("startLocation");
    const endEl = document.getElementById("endLocation");
    const startLoc = startEl ? startEl.value : "";
    const endLoc = endEl ? endEl.value : "";

    Object.entries(sylhetMap.coords).forEach(([name, coord]) => {
        const marker = L.marker(coord)
            .bindPopup(`<b>${name}</b><br>Sylhet Transport Hub`)
            .addTo(markersLayer);

        if (marker._icon) {
            marker._icon.classList.remove("marker-green", "marker-purple");
            if (name === startLoc) {
                marker._icon.classList.add("marker-green");
            } else if (name === endLoc) {
                marker._icon.classList.add("marker-purple");
            }
        }
    });
}

async function drawRouteOnMap(path) {
    routeLineLayer.clearLayers();
    const latLngs = path.map(loc => sylhetMap.coords[loc]).filter(Boolean);
    if (latLngs.length < 2) return;

    const waypoints = latLngs.map(coord => `${coord[1]},${coord[0]}`).join(";");
    const url = `https://router.project-osrm.org/route/v1/driving/${waypoints}?overview=full&geometries=geojson`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.routes && data.routes.length > 0) {
            const roadCoordinates = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
            const polyline = L.polyline(roadCoordinates, {
                color: ROUTE_LINE_COLOR,
                weight: 6,
                opacity: 0.92
            }).addTo(routeLineLayer);

            map.fitBounds(polyline.getBounds(), { padding: [40, 40] });
            return;
        }
    } catch (error) {
        console.warn("OSRM routing unavailable, using fallback line:", error);
    }

    const fallbackLine = L.polyline(latLngs, {
        color: ROUTE_LINE_COLOR,
        weight: 6,
        opacity: 0.85,
        dashArray: "10, 10"
    }).addTo(routeLineLayer);

    map.fitBounds(fallbackLine.getBounds(), { padding: [40, 40] });
}

// ==========================================
// 4. ROUTE RANKING & UI RENDERING
// ==========================================
function countVehicleChanges(steps) {
    let changes = 0;
    for (let i = 1; i < steps.length; i++) {
        if (steps[i].vehicle !== steps[i - 1].vehicle) {
            changes++;
        }
    }
    return changes;
}

function rankRoutes(routes) {
    const minDist = Math.min(...routes.map(r => r.totalDist));
    const minFare = Math.min(...routes.map(r => r.totalFare));

    return routes
        .map(route => {
            const isShortest = route.totalDist === minDist;
            const isLowest = route.totalFare === minFare;
            const changes = countVehicleChanges(route.steps);

            const benefits = [];
            if (isShortest) benefits.push("Shortest distance");
            if (isLowest) benefits.push("Lowest fare");
            if (!isShortest && !isLowest) {
                if (route.totalFare <= minFare + 10) benefits.push("Budget-friendly alternative");
                else if (route.totalDist <= minDist + 1.0) benefits.push("Nearly shortest alternative");
                else benefits.push("Alternative road option");
            }
            if (changes === 0) benefits.push("No vehicle change");

            let priority = 2;
            if (isShortest) priority = 0;
            else if (isLowest) priority = 1;

            return {
                ...route,
                isShortest,
                isLowest,
                changes,
                priority,
                benefitText: benefits.join(" • ")
            };
        })
        .sort((a, b) => {
            if (a.priority !== b.priority) return a.priority - b.priority;
            if (a.totalDist !== b.totalDist) return a.totalDist - b.totalDist;
            return a.totalFare - b.totalFare;
        });
}

function populateDropdowns() {
    const locations = sylhetMap.getLocations();
    const startSelect = document.getElementById("startLocation");
    const endSelect = document.getElementById("endLocation");
    if (!startSelect || !endSelect) return;

    startSelect.innerHTML = "";
    endSelect.innerHTML = "";

    locations.forEach((loc, index) => {
        startSelect.innerHTML += `<option value="${loc}">${loc}</option>`;
        endSelect.innerHTML += `<option value="${loc}" ${index === 1 ? "selected" : ""}>${loc}</option>`;
    });

    startSelect.onchange = onSelectionChange;
    endSelect.onchange = onSelectionChange;
}

function clearRouteSelection() {
    routeLineLayer.clearLayers();
    const detailsBox = document.getElementById("selectedRouteDetails");
    if (detailsBox) {
        detailsBox.classList.add("hidden");
        detailsBox.innerHTML = "";
    }
}

function onSelectionChange() {
    renderMapMarkers();
    renderRouteOptionsList();
}

function renderRouteOptionsList() {
    const startEl = document.getElementById("startLocation");
    const endEl = document.getElementById("endLocation");
    const container = document.getElementById("routeOptionsContainer");
    if (!startEl || !endEl || !container) return;

    const start = startEl.value;
    const end = endEl.value;

    clearRouteSelection();
    currentRoutesCache = [];

    if (!start || !end) return;

    if (start === end) {
        container.innerHTML = `<p class="hint-text">Starting location and destination are the same. Choose two different places.</p>`;
        return;
    }

    const rawRoutes = sylhetMap.findAllRoutes(start, end);
    if (!rawRoutes.length) {
        container.innerHTML = `<p class="hint-text">❌ No route found between <b>${start}</b> and <b>${end}</b>.</p>`;
        return;
    }

    currentRoutesCache = rankRoutes(rawRoutes);

    let html = `<h3 class="routes-heading">🛣️ Routes in Sequence (${currentRoutesCache.length}) — Click a box to view on map</h3>`;

    currentRoutesCache.forEach((opt, idx) => {
        let cardClass = "route-option-card";
        let pillText = `#${idx + 1} Route`;
        let pillClass = "rank-pill";

        if (opt.isShortest) {
            cardClass += " highlight-shortest";
            pillText = "1st Shortest";
            pillClass += " shortest-pill";
        } else if (opt.isLowest) {
            cardClass += " highlight-lowest";
            pillText = "Lowest Fare";
            pillClass += " lowest-pill";
        }

        let badges = "";
        if (opt.isShortest) badges += `<span class="tag-shortest">📏 Shortest Path</span>`;
        if (opt.isLowest) badges += `<span class="tag-lowest">💰 Lowest Fare</span>`;
        badges += `<span class="tag-benefit">✨ ${opt.benefitText}</span>`;

        html += `
            <div class="${cardClass}" id="route-opt-${idx}" onclick="selectRouteOption(${idx})">
                <div class="route-option-header">
                    <span>${opt.path.join(" ➔ ")}</span>
                    <span class="${pillClass}">${pillText}</span>
                </div>
                <div class="tag-row">${badges}</div>
                <div class="route-meta">
                    📏 Distance: <b>${opt.totalDist.toFixed(1)} km</b> | 💰 Fare: <b>${opt.totalFare} BDT</b><br>
                    🚐 Vehicles on road: <b>${opt.vehicles}</b>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

function selectRouteOption(index) {
    const route = currentRoutesCache[index];
    if (!route) return;

    document.querySelectorAll(".route-option-card").forEach(card => card.classList.remove("active"));
    const activeCard = document.getElementById(`route-opt-${index}`);
    if (activeCard) activeCard.classList.add("active");

    drawRouteOnMap(route.path);

    let stepsHTML = "";
    route.steps.forEach((step, idx) => {
        if (idx > 0 && step.vehicle !== route.steps[idx - 1].vehicle) {
            stepsHTML += `
                <div class="transfer-alert">
                    🔄 Transfer at ${step.from}: Switch from <strong>${route.steps[idx - 1].vehicle}</strong> to <strong>${step.vehicle}</strong>
                </div>
            `;
        }

        stepsHTML += `
            <div class="step-item">
                <strong>Step ${idx + 1}:</strong> ${step.from} ➔ ${step.to}<br>
                <span class="badge">${step.vehicle}</span> • Distance: <strong>${step.distance} km</strong> • Fare: <strong>${step.fare} BDT</strong>
            </div>
        `;
    });

    const detailsBox = document.getElementById("selectedRouteDetails");
    if (!detailsBox) return;

    detailsBox.innerHTML = `
        <h2>📌 Selected Route Details (${route.path.join(" ➔ ")})</h2>
        <p class="hint-text"><b>Benefit / Note:</b> ${route.benefitText}</p>
        <div class="summary-box">
            <div class="summary-item"><span>Total Distance</span><strong>${route.totalDist.toFixed(1)} km</strong></div>
            <div class="summary-item"><span>Total Fare</span><strong>${route.totalFare} BDT</strong></div>
            <div class="summary-item"><span>Vehicle Changes</span><strong>${route.changes} time(s)</strong></div>
        </div>
        ${stepsHTML}
    `;
    detailsBox.classList.remove("hidden");
}

// ==========================================
// 5. ADD / RESET MAP DATA
// ==========================================
function toggleAddRouteCard() {
    const card = document.getElementById("addRouteCard");
    if (!card) return;
    card.classList.toggle("hidden");
    setTimeout(() => map.invalidateSize(), 100);
}

function resetAddRouteForm() {
    ["newFrom", "newTo", "toLat", "toLng", "newDist", "newFare"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = "";
    });
}

function handleAddRoute() {
    const from = document.getElementById("newFrom").value.trim();
    const to = document.getElementById("newTo").value.trim();
    const lat = parseFloat(document.getElementById("toLat").value);
    const lng = parseFloat(document.getElementById("toLng").value);
    const dist = parseFloat(document.getElementById("newDist").value);
    const fare = parseInt(document.getElementById("newFare").value, 10);
    const vehicle = document.getElementById("newVehicle").value;

    if (!from || !to || Number.isNaN(dist) || dist <= 0 || Number.isNaN(fare) || fare < 0) {
        alert("Please enter valid From, To, Distance (> 0), and Fare (>= 0).");
        return;
    }

    const toLatLng = !Number.isNaN(lat) && !Number.isNaN(lng) ? [lat, lng] : null;

    sylhetMap.addNewRoute(from, to, dist, fare, vehicle, toLatLng);
    populateDropdowns();
    onSelectionChange();
    resetAddRouteForm();

    alert(`Saved Permanently: ${from} ↔ ${to} (${vehicle})`);
}

function resetDefaultData() {
    if (!confirm("Reset all added routes back to default Sylhet map?")) return;

    localStorage.removeItem(STORAGE_KEYS.coords);
    localStorage.removeItem(STORAGE_KEYS.routes);
    sylhetMap.loadFromStorage();
    populateDropdowns();
    onSelectionChange();
    alert("Map reset to default!");
}

// ==========================================
// 6. APP STARTUP
// ==========================================
sylhetMap.loadFromStorage();
populateDropdowns();
onSelectionChange();