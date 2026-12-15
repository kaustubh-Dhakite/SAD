import React, { useState, useEffect } from "react";
import { issueService } from "../../services/api";
import IssueCard from "../../components/issues/IssueCard";
import IssuesMap from "../../components/maps/IssuesMap";
import { MapPin, Navigation, Sliders, RefreshCw, LayoutGrid, Map } from "lucide-react";

const NearbyIssuesPage = () => {
  const [radius, setRadius] = useState(5000); // 5000 meters default
  const [issues, setIssues] = useState([]);
  const [coords, setCoords] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("grid"); // 'grid' or 'map'
  const [error, setError] = useState(null);

  const fetchNearby = async (lat, lng, rad) => {
    setLoading(true);
    setError(null);
    try {
      const res = await issueService.getNearbyIssues(lat, lng, rad);
      setIssues(res.data.issues || []);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to discover nearby issues.");
    } finally {
      setLoading(false);
    }
  };

  const getPositionAndFetch = (targetRadius = radius) => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(c);
        fetchNearby(c.lat, c.lng, targetRadius);
      },
      (err) => {
        // Fallback to central Bengaluru coordinates if GPS denied for demonstration
        const fallback = { lat: 12.9716, lng: 77.5946 };
        setCoords(fallback);
        fetchNearby(fallback.lat, fallback.lng, targetRadius);
        setError("Device GPS permission not granted. Showing city center nearby issues.");
      },
      { timeout: 8000 }
    );
  };

  useEffect(() => {
    getPositionAndFetch();
  }, []);

  const handleRadiusChange = (newRadius) => {
    setRadius(newRadius);
    if (coords) {
      fetchNearby(coords.lat, coords.lng, newRadius);
    } else {
      getPositionAndFetch(newRadius);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-cyan-600 uppercase tracking-wider">
            Geospatial Discovery
          </span>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Nearby Infrastructure Problems
          </h1>
          <p className="text-xs text-slate-500">
            Discover and crowd-confirm issues in your immediate neighborhood.
          </p>
        </div>

        {/* View switcher */}
        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
          <button
            onClick={() => setViewMode("grid")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              viewMode === "grid" ? "bg-white text-blue-600 shadow-xs" : "text-slate-600"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Cards</span>
          </button>
          <button
            onClick={() => setViewMode("map")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              viewMode === "map" ? "bg-white text-blue-600 shadow-xs" : "text-slate-600"
            }`}
          >
            <Map className="w-3.5 h-3.5" />
            <span>Map View</span>
          </button>
        </div>
      </div>

      {/* Radius Controls Bar */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-900">
              Discovery Radius: <span className="text-blue-600">{radius >= 1000 ? `${(radius/1000).toFixed(1)} km` : `${radius} m`}</span>
            </span>
            <p className="text-[11px] text-slate-400">
              Filter issues within walking distance or your broader municipal ward.
            </p>
          </div>
        </div>

        {/* Radius quick buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {[500, 1000, 2500, 5000].map((r) => (
            <button
              key={r}
              onClick={() => handleRadiusChange(r)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                radius === r
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              {r >= 1000 ? `${r / 1000} km` : `${r} m`}
            </button>
          ))}

          <button
            onClick={() => getPositionAndFetch(radius)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
            title="Refresh GPS"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-800 flex items-center gap-2">
          <Navigation className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Content */}
      {viewMode === "map" ? (
        <IssuesMap issues={issues} height="600px" />
      ) : (
        <>
          {issues.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3">
              <MapPin className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">
                No active complaints found within {radius >= 1000 ? `${radius/1000}km` : `${radius}m`}
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Expand your discovery radius above to search across neighboring municipal wards.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {issues.map((issue) => (
                <IssueCard key={issue.issue_id} issue={issue} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default NearbyIssuesPage;
