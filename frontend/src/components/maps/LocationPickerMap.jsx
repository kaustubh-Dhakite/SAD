import React, { useState, useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import { MapPin, Navigation, Crosshair, Check, AlertCircle, RefreshCw } from "lucide-react";
import axios from "axios";

// Fix Leaflet marker icons with clean SVG or standard data URI
const customMarkerIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Component to programmatically re-center map
const ChangeView = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, zoom || 16);
    }
  }, [center, zoom, map]);
  return null;
};

// Component to handle map clicks
const MapEventsHandler = ({ onLocationSelect }) => {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

const LocationPickerMap = ({ 
  initialLat = 12.9716, 
  initialLng = 77.5946, 
  onLocationChange,
  isConfirmed,
  onConfirmLocation
}) => {
  const [position, setPosition] = useState({ lat: initialLat, lng: initialLng });
  const [address, setAddress] = useState("");
  const [isDetecting, setIsDetecting] = useState(false);
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);
  const [geoError, setGeoError] = useState(null);
  const markerRef = useRef(null);

  // Reverse geocode lat/lng to readable address
  const fetchAddress = async (lat, lng) => {
    setIsResolvingAddress(true);
    try {
      const res = await axios.get("https://nominatim.openstreetmap.org/reverse", {
        params: {
          format: "jsonv2",
          lat,
          lon: lng,
          zoom: 18,
          addressdetails: 1,
        },
        headers: {
          "Accept-Language": "en",
        },
        timeout: 4000,
      });

      if (res.data && res.data.display_name) {
        setAddress(res.data.display_name);
        if (onLocationChange) {
          onLocationChange({ lat, lng, address: res.data.display_name });
        }
      } else {
        const fallback = `Coordinates: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        setAddress(fallback);
        if (onLocationChange) {
          onLocationChange({ lat, lng, address: fallback });
        }
      }
    } catch (err) {
      const fallback = `Coordinates: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      setAddress(fallback);
      if (onLocationChange) {
        onLocationChange({ lat, lng, address: fallback });
      }
    } finally {
      setIsResolvingAddress(false);
    }
  };

  // Browser Geolocation API execution
  const detectCurrentLocation = () => {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError("Geolocation is not supported by your browser. Please select location manually on the map.");
      return;
    }

    setIsDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setPosition({ lat, lng });
        fetchAddress(lat, lng);
        setIsDetecting(false);
      },
      (err) => {
        setIsDetecting(false);
        let msg = "Could not detect location. Please click on the map to place the issue pin.";
        if (err.code === 1) {
          msg = "Location permission was denied. You can manually click or drag the pin on the map to pinpoint the exact issue location.";
        } else if (err.code === 2) {
          msg = "Position unavailable. Please use the interactive map to select the location.";
        } else if (err.code === 3) {
          msg = "Location request timed out. Please retry or click on the map.";
        }
        setGeoError(msg);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  // Update on marker drag
  const handleMarkerDragEnd = () => {
    const marker = markerRef.current;
    if (marker != null) {
      const latLng = marker.getLatLng();
      setPosition({ lat: latLng.lat, lng: latLng.lng });
      fetchAddress(latLng.lat, latLng.lng);
    }
  };

  // Update on map click
  const handleMapClick = (lat, lng) => {
    setPosition({ lat, lng });
    fetchAddress(lat, lng);
  };

  useEffect(() => {
    // Initial fetch if address is empty
    if (!address) {
      fetchAddress(position.lat, position.lng);
    }
  }, []);

  return (
    <div className="space-y-3">
      {/* Location Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
        <div className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-blue-600 shrink-0" />
          <div>
            <span className="text-xs font-bold text-slate-800">Compulsory Issue Location</span>
            <p className="text-[11px] text-slate-500">
              Pinpoint the exact location of the infrastructure problem.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={detectCurrentLocation}
          disabled={isDetecting}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-xs transition-colors disabled:opacity-50"
        >
          {isDetecting ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Detecting GPS...</span>
            </>
          ) : (
            <>
              <Navigation className="w-3.5 h-3.5" />
              <span>Detect My Current Location</span>
            </>
          )}
        </button>
      </div>

      {/* Geolocation Alert / Warning */}
      {geoError && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-800">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold">GPS Note:</span> {geoError}
          </div>
          <button
            type="button"
            onClick={detectCurrentLocation}
            className="text-[11px] font-bold text-blue-600 hover:underline shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Interactive Map */}
      <div className="h-72 w-full rounded-xl overflow-hidden border border-slate-200 shadow-inner relative">
        <MapContainer
          center={[position.lat, position.lng]}
          zoom={16}
          scrollWheelZoom={true}
          style={{ height: "100%", width: "100%" }}
        >
          <ChangeView center={[position.lat, position.lng]} zoom={16} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker
            draggable={true}
            eventHandlers={{
              dragend: handleMarkerDragEnd,
            }}
            position={[position.lat, position.lng]}
            ref={markerRef}
            icon={customMarkerIcon}
          />
          <MapEventsHandler onLocationSelect={handleMapClick} />
        </MapContainer>

        <div className="absolute bottom-2 left-2 z-[400] bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-md text-[10px] text-slate-700 shadow-sm border border-slate-200 pointer-events-none">
          Click or drag pin to adjust issue location
        </div>
      </div>

      {/* Location Details Readout & Confirmation */}
      <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              GPS Coordinates
            </span>
            <p className="font-mono text-slate-800 font-semibold mt-0.5">
              Lat: {position.lat.toFixed(6)}, Lng: {position.lng.toFixed(6)}
            </p>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Resolved Street Address
            </span>
            <p className="text-slate-800 font-medium text-xs truncate mt-0.5">
              {isResolvingAddress ? "Resolving address..." : address || "Detecting address..."}
            </p>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            {isConfirmed ? (
              <span className="text-emerald-600 font-semibold flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> Location Confirmed
              </span>
            ) : (
              "Please confirm this is the issue location."
            )}
          </span>

          <button
            type="button"
            onClick={() => {
              if (onConfirmLocation) {
                onConfirmLocation({
                  lat: position.lat,
                  lng: position.lng,
                  address,
                });
              }
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              isConfirmed
                ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                : "bg-slate-900 hover:bg-slate-800 text-white"
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            {isConfirmed ? "Location Confirmed" : "Confirm Location"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LocationPickerMap;
