import math
import requests
import logging

logger = logging.getLogger("streetfix.gps")

# In-memory geocode cache to reduce repetitive external requests
_GEOCODE_CACHE = {}

def calculate_haversine_distance(lat1, lon1, lat2, lon2):
    """
    Calculate the great circle distance between two points 
    on the earth in meters using Haversine formula.
    """
    R = 6371000.0 # Earth radius in meters
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = math.sin(delta_phi / 2.0) ** 2 + \
        math.cos(phi1) * math.cos(phi2) * \
        math.sin(delta_lambda / 2.0) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(R * c, 2)

def reverse_geocode(lat, lng):
    """
    Converts latitude and longitude coordinates into a human-readable address.
    Uses OpenStreetMap Nominatim API with caching and graceful fallback.
    """
    cache_key = f"{round(lat, 4)},{round(lng, 4)}"
    if cache_key in _GEOCODE_CACHE:
        return _GEOCODE_CACHE[cache_key]

    try:
        url = "https://nominatim.openstreetmap.org/reverse"
        headers = {
            "User-Agent": "StreetFix-CivicApp/1.0 (contact@streetfix.gov)"
        }
        params = {
            "format": "jsonv2",
            "lat": lat,
            "lon": lng,
            "zoom": 18,
            "addressdetails": 1
        }
        resp = requests.get(url, params=params, headers=headers, timeout=3)
        if resp.status_code == 200:
            data = resp.json()
            display_name = data.get("display_name")
            if display_name:
                _GEOCODE_CACHE[cache_key] = display_name
                return display_name
    except Exception as e:
        logger.warning(f"Reverse geocode lookup exception: {e}")

    # Fallback to readable coordinate string
    fallback = f"Coordinates: {lat:.6f}, {lng:.6f}"
    _GEOCODE_CACHE[cache_key] = fallback
    return fallback

def create_geojson_point(lng, lat, address=None):
    """
    Standard GeoJSON Point object for MongoDB 2dsphere indexing.
    Note: GeoJSON format specifies coordinates as [longitude, latitude].
    """
    if not address:
        address = reverse_geocode(lat, lng)
    
    return {
        "type": "Point",
        "coordinates": [float(lng), float(lat)],
        "address": address
    }
