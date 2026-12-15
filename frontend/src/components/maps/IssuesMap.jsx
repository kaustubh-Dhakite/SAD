import React, { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { Link } from "react-router-dom";
import StatusBadge from "../common/StatusBadge";
import CategoryBadge from "../common/CategoryBadge";
import { Filter, MapPin, Eye, ThumbsUp, Navigation } from "lucide-react";

// Generate custom colored status markers using Leaflet divIcon
const createStatusIcon = (status) => {
  let bgColor = "#2563eb"; // Blue (Reported)
  if (status === "RESOLVED") bgColor = "#16a34a"; // Green
  else if (status === "IN_PROGRESS") bgColor = "#9333ea"; // Purple
  else if (status === "ESCALATED" || status === "VERIFIED") bgColor = "#f59e0b"; // Orange/Amber
  else if (status === "REJECTED") bgColor = "#e11d48"; // Rose/Red

  const svgHtml = `
    <div style="position: relative; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;">
      <div style="
        background-color: ${bgColor}; 
        width: 24px; 
        height: 24px; 
        border-radius: 50% 50% 50% 0; 
        transform: rotate(-45deg); 
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
        border: 2px solid white;
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <div style="width: 8px; height: 8px; background: white; border-radius: 50%;"></div>
      </div>
    </div>
  `;

  return L.divIcon({
    html: svgHtml,
    className: "custom-status-marker",
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
  });
};

const UserLocationMarker = ({ position }) => {
  if (!position) return null;
  const userIcon = L.divIcon({
    html: `
      <div style="position: relative; width: 24px; height: 24px;">
        <div style="position: absolute; width: 24px; height: 24px; background: #3b82f6; border-radius: 50%; opacity: 0.3; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
        <div style="position: absolute; top: 4px; left: 4px; width: 16px; height: 16px; background: #1d4ed8; border: 2px solid white; border-radius: 50%; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>
      </div>
    `,
    className: "user-loc-marker",
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

  return (
    <Marker position={[position.lat, position.lng]} icon={userIcon}>
      <Popup>
        <div className="text-xs font-semibold p-1">Your Current Location</div>
      </Popup>
    </Marker>
  );
};

const ChangeMapCenter = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, zoom || 14);
    }
  }, [center, zoom, map]);
  return null;
};

const IssuesMap = ({ issues = [], center = [12.9716, 77.5946], zoom = 13, height = "550px" }) => {
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [userLocation, setUserLocation] = useState(null);
  const [mapCenter, setMapCenter] = useState(center);

  // Auto-detect current user location for map orientation
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        () => {},
        { timeout: 5000 }
      );
    }
  }, []);

  const handlePanToUser = () => {
    if (userLocation) {
      setMapCenter([userLocation.lat, userLocation.lng]);
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserLocation(loc);
          setMapCenter([loc.lat, loc.lng]);
        },
        (err) => alert("Could not fetch device location: " + err.message)
      );
    }
  };

  // Filter issues based on category and status
  const filteredIssues = issues.filter((issue) => {
    const matchesCat = selectedCategory === "ALL" || issue.category === selectedCategory;
    const matchesStatus = selectedStatus === "ALL" || issue.status === selectedStatus;
    return matchesCat && matchesStatus;
  });

  return (
    <div className="flex flex-col rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
      {/* Map Control Bar */}
      <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-700 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-blue-600" /> Filter:
          </span>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-medium focus:ring-1 focus:ring-blue-500"
          >
            <option value="ALL">All Categories</option>
            <option value="POTHOLE">Potholes & Roads</option>
            <option value="BROKEN_STREETLIGHT">Streetlights</option>
            <option value="OPEN_MANHOLE">Open Manholes</option>
            <option value="WATER_LEAKAGE">Water Leakages</option>
            <option value="DAMAGED_FOOTPATH">Footpaths</option>
            <option value="GARBAGE_ACCUMULATION">Garbage</option>
            <option value="DRAINAGE_PROBLEM">Drainage</option>
            <option value="OTHER">Other Issues</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-medium focus:ring-1 focus:ring-blue-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="REPORTED">Reported</option>
            <option value="VERIFIED">Verified</option>
            <option value="ESCALATED">Escalated</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
          </select>

          <span className="text-[11px] text-slate-500 font-medium ml-2">
            Showing <strong className="text-slate-800">{filteredIssues.length}</strong> of {issues.length} issues
          </span>
        </div>

        <button
          type="button"
          onClick={handlePanToUser}
          className="flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg text-slate-700 font-medium transition"
        >
          <Navigation className="w-3.5 h-3.5 text-blue-600" />
          <span>Pan to My GPS</span>
        </button>
      </div>

      {/* Map Canvas */}
      <div style={{ height }} className="w-full relative z-10">
        <MapContainer
          center={mapCenter}
          zoom={zoom}
          scrollWheelZoom={true}
          style={{ height: "100%", width: "100%" }}
        >
          <ChangeMapCenter center={mapCenter} zoom={zoom} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {userLocation && <UserLocationMarker position={userLocation} />}

          {filteredIssues.map((issue) => {
            const coords = issue.location?.coordinates;
            if (!coords || coords.length < 2) return null;
            const lng = coords[0];
            const lat = coords[1];

            return (
              <Marker
                key={issue.id || issue._id || issue.issue_id}
                position={[lat, lng]}
                icon={createStatusIcon(issue.status)}
              >
                <Popup className="custom-popup" maxWidth={280}>
                  <div className="p-1 space-y-2 text-xs">
                    {issue.images && issue.images.length > 0 && (
                      <img
                        src={issue.images[0]}
                        alt={issue.title}
                        className="w-full h-28 object-cover rounded-lg border border-slate-200"
                      />
                    )}
                    <div className="flex items-center justify-between gap-1">
                      <CategoryBadge category={issue.category} />
                      <StatusBadge status={issue.status} size="sm" />
                    </div>

                    <h4 className="font-bold text-slate-900 line-clamp-1">{issue.title}</h4>
                    <p className="text-slate-500 text-[11px] line-clamp-2">
                      {issue.location?.address || "Location on map"}
                    </p>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px]">
                      <span className="flex items-center gap-1 text-slate-600 font-medium">
                        <ThumbsUp className="w-3 h-3 text-blue-600" />
                        {issue.confirmation_count || 0} confirms
                      </span>

                      <Link
                        to={`/issues/${issue.issue_id || issue.id || issue._id}`}
                        className="text-blue-600 font-bold hover:underline inline-flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" /> View
                      </Link>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Map Legend */}
      <div className="p-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-600">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
          <span>Reported</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
          <span>Verified / Escalated</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-600"></span>
          <span>In Progress</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
          <span>Resolved</span>
        </div>
      </div>
    </div>
  );
};

export default IssuesMap;
