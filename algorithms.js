// ==========================================
// MEMBER 4: GRAPH, DIJKSTRA, DFS & RANKING
// ==========================================
class TransportGraph {
    constructor() {
        this.adjList = new Map();
        this.coords = {};
        this.routesList = [];
    }

    syncFromStore() {
        mapDataStore.load();
        this.coords = mapDataStore.coords;
        this.routesList = mapDataStore.routesList;
        this.rebuildGraph();
    }

    rebuildGraph() {
        this.adjList.clear();
        Object.keys(this.coords).forEach(loc => this.addLocation(loc));
        this.routesList.forEach(r => {
            this.connectNodes(r.from, r.to, r.distance, r.fare, r.vehicle);
        });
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
        mapDataStore.save();
    }

    resetToDefault() {
        mapDataStore.reset();
        this.syncFromStore();
    }

    getLocations() {
        return Array.from(this.adjList.keys());
    }

    // Dijkstra's Algorithm for optimal distance or fare
    findOptimalRoute(start, end, mode = "distance") {
        if (!this.adjList.has(start) || !this.adjList.has(end)) return null;

        const distMap = new Map();
        const prevMap = new Map();
        const edgeMap = new Map();
        const visited = new Set();

        for (const loc of this.adjList.keys()) {
            distMap.set(loc, Infinity);
            prevMap.set(loc, null);
        }
        distMap.set(start, 0);

        while (visited.size < this.adjList.size) {
            let current = null;
            let bestVal = Infinity;

            for (const [node, val] of distMap.entries()) {
                if (!visited.has(node) && val < bestVal) {
                    bestVal = val;
                    current = node;
                }
            }

            if (current === null || current === end) break;
            visited.add(current);

            for (const edge of this.adjList.get(current) || []) {
                if (visited.has(edge.to)) continue;
                const weight = mode === "fare" ? edge.fare : edge.distance;
                const candidate = distMap.get(current) + weight;

                if (candidate < distMap.get(edge.to)) {
                    distMap.set(edge.to, candidate);
                    prevMap.set(edge.to, current);
                    edgeMap.set(edge.to, edge);
                }
            }
        }

        if (distMap.get(end) === Infinity) return null;

        const path = [];
        const steps = [];
        let curr = end;
        while (curr !== null) {
            path.unshift(curr);
            const prev = prevMap.get(curr);
            if (prev !== null) {
                steps.unshift({
                    from: prev,
                    to: curr,
                    ...edgeMap.get(curr)
                });
            }
            curr = prev;
        }

        return { path, steps };
    }

    // DFS Algorithm to find all simple paths between start and end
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

const sylhetMap = new TransportGraph();