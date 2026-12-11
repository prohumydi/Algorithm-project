// ==========================================
// MEMBER 3: SYLHET COORDINATES, ROUTES & STORAGE
// ==========================================
const STORAGE_KEYS = {
    coords: "sylhet_coords",
    routes: "sylhet_routes"
};

const DEFAULT_CENTER = [24.8990, 91.8700];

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
        console.warn(`Failed to parse "${key}", using default data.`, err);
        return fallback;
    }
}

const mapDataStore = {
    coords: {},
    routesList: [],

    load() {
        const savedCoords = safeParseStorage(STORAGE_KEYS.coords, null);
        const savedRoutes = safeParseStorage(STORAGE_KEYS.routes, null);

        this.coords = savedCoords && typeof savedCoords === "object"
            ? { ...savedCoords }
            : { ...defaultCoordinates };

        this.routesList = Array.isArray(savedRoutes)
            ? [...savedRoutes]
            : [...defaultRoutes];
    },

    save() {
        localStorage.setItem(STORAGE_KEYS.coords, JSON.stringify(this.coords));
        localStorage.setItem(STORAGE_KEYS.routes, JSON.stringify(this.routesList));
    },

    reset() {
        localStorage.removeItem(STORAGE_KEYS.coords);
        localStorage.removeItem(STORAGE_KEYS.routes);
        this.load();
    }
};