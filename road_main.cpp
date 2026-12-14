#include <algorithm>
#include <cctype>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <limits>
#include <map>
#include <set>
#include <string>
#include <utility>
#include <vector>

using namespace std;

struct Edge
{
    string to;
    double distance;
    int fare;
    string vehicle;
};

struct Step
{
    string from;
    string to;
    double distance;
    int fare;
    string vehicle;
};

struct RouteOption
{
    vector<string> path;
    vector<Step> steps;
    double totalDist = 0.0;
    int totalFare = 0;
    int changes = 0;
    int priority = 2;
    bool isShortest = false;
    bool isLowest = false;
    string benefitText;
};

struct StoredRoute
{
    string from;
    string to;
    double distance;
    int fare;
    string vehicle;
};

class TransportGraph
{
private:
    map<string, vector<Edge>> adjList;
    map<string, pair<double, double>> coords;
    vector<StoredRoute> routesList;

    static string trim(const string &s)
    {
        size_t start = 0;
        while (start < s.size() && isspace(static_cast<unsigned char>(s[start])))
        {
            ++start;
        }
        size_t end = s.size();
        while (end > start && isspace(static_cast<unsigned char>(s[end - 1])))
        {
            --end;
        }
        return s.substr(start, end - start);
    }

    static string toLower(const string &s)
    {
        string out = s;
        for (char &c : out)
        {
            c = static_cast<char>(tolower(static_cast<unsigned char>(c)));
        }
        return out;
    }

    static double round1(double val)
    {
        return round(val * 10.0) / 10.0;
    }

public:
    TransportGraph()
    {
        loadDefaultData();
        rebuildGraph();
    }

    void loadDefaultData()
    {
        coords.clear();
        routesList.clear();

        coords["Ambarkhana"] = {24.9048, 91.8687};
        coords["Zindabazar"] = {24.8949, 91.8687};
        coords["Chouhatta"] = {24.8993, 91.8684};
        coords["Rikabibazar"] = {24.8975, 91.8615};
        coords["Modina Market"] = {24.9114, 91.8492};
        coords["SUST Gate"] = {24.9182, 91.8329};
        coords["Bondorbazar"] = {24.8898, 91.8715};
        coords["Surma Bridge"] = {24.8845, 91.8685};
        coords["Tilagor"] = {24.8980, 91.9035};

        routesList = {
            {"Ambarkhana", "Zindabazar", 2.5, 30, "CNG"},
            {"Ambarkhana", "Chouhatta", 1.2, 15, "Rickshaw"},
            {"Chouhatta", "Zindabazar", 1.0, 10, "Leguna"},
            {"Ambarkhana", "Rikabibazar", 2.0, 10, "City Bus"},
            {"Rikabibazar", "Zindabazar", 1.8, 10, "City Bus"},
            {"Ambarkhana", "Modina Market", 3.5, 15, "City Bus"},
            {"Modina Market", "SUST Gate", 2.5, 10, "Leguna"},
            {"Zindabazar", "Bondorbazar", 1.0, 10, "Rickshaw"},
            {"Bondorbazar", "Surma Bridge", 1.5, 15, "CNG"},
            {"Zindabazar", "Tilagor", 4.5, 20, "City Bus"},
            {"Chouhatta", "Rikabibazar", 1.1, 15, "Rickshaw"}};
    }

    void rebuildGraph()
    {
        adjList.clear();
        for (const auto &kv : coords)
        {
            addLocation(kv.first);
        }
        for (const auto &r : routesList)
        {
            connectNodes(r.from, r.to, r.distance, r.fare, r.vehicle);
        }
    }

    void addLocation(const string &loc, bool hasCoord = false, double lat = 0.0, double lng = 0.0)
    {
        string cleanLoc = trim(loc);
        if (cleanLoc.empty())
            return;

        if (adjList.find(cleanLoc) == adjList.end())
        {
            adjList[cleanLoc] = {};
        }
        if (hasCoord && coords.find(cleanLoc) == coords.end())
        {
            coords[cleanLoc] = {lat, lng};
        }
    }

    void connectNodes(const string &from, const string &to, double dist, int fare, const string &vehicle)
    {
        if (from.empty() || to.empty() || isnan(dist) || dist <= 0.0 || fare < 0)
            return;

        addLocation(from);
        addLocation(to);

        adjList[from].push_back({to, dist, fare, vehicle});
        adjList[to].push_back({from, dist, fare, vehicle});
    }

    bool hasLocation(const string &loc) const
    {
        return adjList.find(loc) != adjList.end();
    }

    string resolveLocation(const string &input, const vector<string> &locs) const
    {
        string clean = trim(input);
        if (clean.empty())
            return "";

        bool allDigits = all_of(clean.begin(), clean.end(), [](unsigned char c)
                                { return isdigit(c) != 0; });

        if (allDigits)
        {
            int idx = stoi(clean);
            if (idx >= 1 && static_cast<size_t>(idx) <= locs.size())
            {
                return locs[static_cast<size_t>(idx - 1)];
            }
            return "";
        }

        string lowerInput = toLower(clean);
        for (const auto &loc : locs)
        {
            if (toLower(loc) == lowerInput)
            {
                return loc;
            }
        }
        return "";
    }

    vector<string> getLocations() const
    {
        vector<string> locs;
        locs.reserve(adjList.size());
        for (const auto &kv : adjList)
        {
            locs.push_back(kv.first);
        }
        return locs;
    }

    void dfsAllRoutes(const string &current, const string &end,
                      set<string> &visited, vector<string> &path,
                      vector<Edge> &edges, vector<RouteOption> &allPaths) const
    {
        visited.insert(current);
        path.push_back(current);

        if (current == end)
        {
            double totalDist = 0.0;
            int totalFare = 0;
            vector<Step> steps;
            steps.reserve(edges.size());

            for (size_t i = 0; i < edges.size(); ++i)
            {
                totalDist += edges[i].distance;
                totalFare += edges[i].fare;
                steps.push_back({path[i], path[i + 1], edges[i].distance, edges[i].fare, edges[i].vehicle});
            }

            RouteOption opt;
            opt.path = path;
            opt.steps = steps;
            opt.totalDist = round1(totalDist);
            opt.totalFare = totalFare;
            opt.changes = countVehicleChanges(steps);
            allPaths.push_back(opt);
        }
        else
        {
            auto it = adjList.find(current);
            if (it != adjList.end())
            {
                for (const auto &edge : it->second)
                {
                    if (visited.find(edge.to) == visited.end())
                    {
                        edges.push_back(edge);
                        dfsAllRoutes(edge.to, end, visited, path, edges, allPaths);
                        edges.pop_back();
                    }
                }
            }
        }

        path.pop_back();
        visited.erase(current);
    }

    vector<RouteOption> findAllRoutes(const string &start, const string &end) const
    {
        vector<RouteOption> allPaths;
        if (!hasLocation(start) || !hasLocation(end))
            return allPaths;

        set<string> visited;
        vector<string> path;
        vector<Edge> edges;
        dfsAllRoutes(start, end, visited, path, edges, allPaths);
        return allPaths;
    }

    static int countVehicleChanges(const vector<Step> &steps)
    {
        int changes = 0;
        for (size_t i = 1; i < steps.size(); ++i)
        {
            if (steps[i].vehicle != steps[i - 1].vehicle)
            {
                ++changes;
            }
        }
        return changes;
    }

    static vector<RouteOption> rankRoutes(vector<RouteOption> routes)
    {
        if (routes.empty())
            return routes;

        double minDist = routes[0].totalDist;
        int minFare = routes[0].totalFare;

        for (const auto &r : routes)
        {
            if (r.totalDist < minDist)
                minDist = r.totalDist;
            if (r.totalFare < minFare)
                minFare = r.totalFare;
        }

        for (auto &route : routes)
        {
            route.isShortest = (fabs(route.totalDist - minDist) < 1e-9);
            route.isLowest = (route.totalFare == minFare);
            route.changes = countVehicleChanges(route.steps);

            vector<string> benefits;
            if (route.isShortest)
                benefits.push_back("Shortest distance");
            if (route.isLowest)
                benefits.push_back("Lowest fare");
            if (!route.isShortest && !route.isLowest)
            {
                if (route.totalFare <= minFare + 10)
                {
                    benefits.push_back("Budget-friendly alternative");
                }
                else if (route.totalDist <= minDist + 1.0)
                {
                    benefits.push_back("Nearly shortest alternative");
                }
                else
                {
                    benefits.push_back("Alternative road option");
                }
            }
            if (route.changes == 0)
            {
                benefits.push_back("No vehicle change");
            }

            string joined;
            for (size_t i = 0; i < benefits.size(); ++i)
            {
                if (i > 0)
                    joined += " | ";
                joined += benefits[i];
            }
            route.benefitText = joined;

            if (route.isShortest)
                route.priority = 0;
            else if (route.isLowest)
                route.priority = 1;
            else
                route.priority = 2;
        }

        sort(routes.begin(), routes.end(), [](const RouteOption &a, const RouteOption &b)
             {
            if (a.priority != b.priority) return a.priority < b.priority;
            if (fabs(a.totalDist - b.totalDist) > 1e-9) return a.totalDist < b.totalDist;
            return a.totalFare < b.totalFare; });

        return routes;
    }
};

void clearInputBuffer()
{
    cin.clear();
    cin.ignore(numeric_limits<streamsize>::max(), '\n');
}

void printLocations(const vector<string> &locs)
{
    cout << "\n--- Project Places (Sylhet) ---\n";
    for (size_t i = 0; i < locs.size(); ++i)
    {
        cout << "  " << (i + 1) << ". " << locs[i] << "\n";
    }
}

void printRouteGuide(const RouteOption &route)
{
    cout << "\n============================================================\n";
    cout << "                    YOUR STEP-BY-STEP GUIDE                \n";
    cout << "============================================================\n";
    cout << "Full Path      : ";
    for (size_t i = 0; i < route.path.size(); ++i)
    {
        if (i > 0)
            cout << " -> ";
        cout << route.path[i];
    }
    cout << "\n";
    cout << "Highlight      : " << route.benefitText << "\n";
    cout << fixed << setprecision(1);
    cout << "Total Distance : " << route.totalDist << " km\n";
    cout << "Total Fare     : " << route.totalFare << " BDT\n";
    cout << "Vehicle Switch : " << route.changes << " time(s)\n";
    cout << "------------------------------------------------------------\n";

    for (size_t i = 0; i < route.steps.size(); ++i)
    {
        if (i > 0 && route.steps[i].vehicle != route.steps[i - 1].vehicle)
        {
            cout << "  (!) Transfer at " << route.steps[i].from << ": Change from "
                 << route.steps[i - 1].vehicle << " to " << route.steps[i].vehicle << "\n";
        }
        cout << "  " << (i + 1) << ". " << route.steps[i].from << " -> " << route.steps[i].to
             << " | Vehicle: " << route.steps[i].vehicle
             << " | Fare: " << route.steps[i].fare << " BDT"
             << " | Distance: " << route.steps[i].distance << " km\n";
    }
    cout << "============================================================\n";
}

int main()
{
    TransportGraph sylhetMap;
    vector<string> locs = sylhetMap.getLocations();

    cout << "============================================================\n";
    cout << "           SMART SYLHET CITY TRANSPORT            \n";
    cout << "============================================================\n";

    while (true)
    {
        printLocations(locs);

        string rawStart, rawEnd;
        cout << "\nEnter Starting Location (number or name): ";
        getline(cin, rawStart);

        cout << "Enter Destination (number or name): ";
        getline(cin, rawEnd);

        string start = sylhetMap.resolveLocation(rawStart, locs);
        string end = sylhetMap.resolveLocation(rawEnd, locs);

        if (start.empty() || end.empty())
        {
            cout << "\n[!] Invalid place! Please enter a valid number (1-" << locs.size()
                 << ") or exact place name from the list.\n";
            continue;
        }

        if (start == end)
        {
            cout << "\n[!] Starting location and destination are the same (" << start
                 << "). Please choose two different places.\n";
            continue;
        }

        vector<RouteOption> ranked = TransportGraph::rankRoutes(sylhetMap.findAllRoutes(start, end));

        if (ranked.empty())
        {
            cout << "\n[x] No route found between " << start << " and " << end << ".\n";
        }
        else
        {
            cout << "\n--- Available Routes: " << start << " -> " << end << " ---\n";
            for (size_t i = 0; i < ranked.size(); ++i)
            {
                cout << "\nOption " << (i + 1) << ": ";
                for (size_t j = 0; j < ranked[i].path.size(); ++j)
                {
                    if (j > 0)
                        cout << " -> ";
                    cout << ranked[i].path[j];
                }

                if (ranked[i].isShortest && ranked[i].isLowest)
                {
                    cout << "  [SHORTEST & LOWEST FARE]";
                }
                else if (ranked[i].isShortest)
                {
                    cout << "  [SHORTEST]";
                }
                else if (ranked[i].isLowest)
                {
                    cout << "  [LOWEST FARE]";
                }

                cout << fixed << setprecision(1)
                     << "\n   Distance: " << ranked[i].totalDist << " km"
                     << " | Total Fare: " << ranked[i].totalFare << " BDT"
                     << " | Note: " << ranked[i].benefitText << "\n";
            }

            int optChoice = 0;
            cout << "\nSelect a route option (1-" << ranked.size() << "): ";
            if (cin >> optChoice && optChoice >= 1 && static_cast<size_t>(optChoice) <= ranked.size())
            {
                clearInputBuffer();
                printRouteGuide(ranked[static_cast<size_t>(optChoice - 1)]);
            }
            else
            {
                clearInputBuffer();
                cout << "[!] Invalid option selected.\n";
            }
        }

        char again = 'y';
        cout << "\nSearch another route? (y/n): ";
        cin >> again;
        clearInputBuffer();
        if (again != 'y' && again != 'Y')
        {
            cout << "Thank you for using Smart Sylhet City Transport!\n";
            break;
        }
    }

    return 0;
}