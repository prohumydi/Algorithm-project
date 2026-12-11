// ==========================================
// MEMBER 5: LEAFLET MAP, OSRM & UI INTERACTION
// ==========================================
const DEFAULT_ZOOM = 14;
const ROUTE_LINE_COLOR = "#ef4444";

const map = L.map("map").setView(DEFAULT_CENTER, DEFAULT_ZOOM);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors"
}).addTo(map);

const markersLayer = L.layerGroup().addTo(map);
const routeLineLayer = L.layerGroup().addTo(map);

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

function clearMapRoute() {
    routeLineLayer.clearLayers();
}

async function drawRouteOnMap(path) {
    clearMapRoute();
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

function clearRouteDetails() {
    clearMapRoute();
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

    clearRouteDetails();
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

    sylhetMap.resetToDefault();
    populateDropdowns();
    onSelectionChange();
    alert("Map reset to default!");
}

sylhetMap.syncFromStore();
populateDropdowns();
onSelectionChange();