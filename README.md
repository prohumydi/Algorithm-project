# 🚍 Smart Sylhet City Transport — Live Route & Fare Finder

An interactive web-based public transport route finder and live map for **Sylhet City**, built as an **Algorithm Project**. It models Sylhet's local transport network as an undirected weighted graph to discover, rank, and visualize routes by shortest distance and lowest fare.

---

## ✨ Key Features

- **All-Route Discovery & Smart Ranking:** Uses **Depth-First Search (DFS)** and **Dijkstra's Algorithm** to find all possible paths between two hubs, automatically sorting and highlighting the **1st Shortest Path**, **Lowest Fare**, and alternative routes.
- **Step-by-Step Breakdown & Transfer Alerts:** Displays exact distance (km), fare (BDT), vehicle types (`CNG`, `City Bus`, `Rickshaw`, `Leguna`), and alerts passengers whenever a vehicle transfer is required.
- **Live Interactive Map & Real Road Geometry:** Powered by **Leaflet.js** and **OSRM (Open Source Routing Machine)** to draw routes along actual city roads in red, with color-coded pins (**Green** = Start, **Purple** = Destination, **Blue** = Hubs).
- **Custom Route Management (`localStorage`):** Users can click anywhere on the map to capture coordinates (`Lat/Lng`), add new routes or locations permanently in the browser, or reset to default Sylhet data.

---

## 👥 Team Members & File Architecture

**Algorithm Project — Group Members:**
1. **Mehedi Hasan Humydi**
2. **Kollul Roy**
3. **Apurbo Deb Dipto**
4. **Abdullah Al Murshed**
5. **Shah Abu Nahid**
| File Name | Responsibility & Module Description |
| :--- | :--- |
| `index.html` | Main page layout, route selector dropdowns, map container, and Add Route drawer |
| `style.css` | Responsive grid layout, color theme, custom marker filters, and ranked route cards |
| `mapData.js` | Real Sylhet location coordinates (`Lat/Lng`), default route dataset, and `localStorage` persistence |
| `algorithms.js` | `TransportGraph` (Adjacency List), Dijkstra's Algorithm, DFS all-route search, and route ranking |
| `app.js` | Leaflet live map setup, OSRM road geometry routing, markers, and UI event handlers |

---

## 🛠️ Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+)
- **Mapping & Routing:** [Leaflet.js](https://leafletjs.com/), OpenStreetMap, [OSRM Routing API](http://project-osrm.org/)
- **Data Structures & Algorithms:** Undirected Weighted Graph (Adjacency List), Depth-First Search (DFS), Dijkstra's Shortest Path Algorithm
- **Storage:** Browser `localStorage`

---

## 🚀 How to Run Locally

1. Clone this repository:
   ```bash
   (https://prohumydi.github.io/Algorithm-project/)
