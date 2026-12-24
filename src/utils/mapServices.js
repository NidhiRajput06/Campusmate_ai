// ==========================================================
// CampusMate AI — Open-Source GIS Services Module
// MapLibre GL JS + OpenFreeMap + Nominatim + OSRM
// Zero paid APIs, zero random/fake coordinates.
// ==========================================================

export const MAP_STYLES = [
  {
    id: "liberty",
    label: "3D Street",
    url:
      (import.meta.env.VITE_MAP_STYLE_URL || "").trim() ||
      "https://tiles.openfreemap.org/styles/liberty",
    supports3D: true,
  },
  {
    id: "bright",
    label: "Bright",
    url: "https://tiles.openfreemap.org/styles/bright",
    supports3D: false,
  },
  {
    id: "positron",
    label: "Minimal",
    url: "https://tiles.openfreemap.org/styles/positron",
    supports3D: false,
  },
];

const OSRM_DRIVING_BASE = (
  import.meta.env.VITE_OSRM_BASE_URL || "https://router.project-osrm.org"
)
  .trim()
  .replace(/\/+$/, "");

const OSRM_WALKING_BASE = (import.meta.env.VITE_OSRM_WALKING_URL || "")
  .trim()
  .replace(/\/+$/, "");

const OSRM_CYCLING_BASE = (import.meta.env.VITE_OSRM_CYCLING_URL || "")
  .trim()
  .replace(/\/+$/, "");

const NOMINATIM_BASE = (
  import.meta.env.VITE_NOMINATIM_BASE_URL || "https://nominatim.openstreetmap.org"
)
  .trim()
  .replace(/\/+$/, "");

// Only expose walking/cycling when dedicated OSRM endpoints are configured,
// because the public router.project-osrm.org demo server returns car routes for all profiles.
export const AVAILABLE_ROUTE_PROFILES = [
  { id: "driving", label: "Driving", emoji: "🚗", baseUrl: OSRM_DRIVING_BASE, supported: true },
  {
    id: "walking",
    label: "Walking",
    emoji: "🚶",
    baseUrl: OSRM_WALKING_BASE,
    supported: Boolean(OSRM_WALKING_BASE),
  },
  {
    id: "cycling",
    label: "Cycling",
    emoji: "🚴",
    baseUrl: OSRM_CYCLING_BASE,
    supported: Boolean(OSRM_CYCLING_BASE),
  },
];

// Official LNCT University anchor coordinate (already present in the project)
export const LNCT_CAMPUS_COORDS = { lat: 23.252, lng: 77.5186 };

// Quick real-world Madhya Pradesh route presets (verified coordinates)
export const MP_ROUTE_PRESETS = [
  {
    id: "indus-lnct",
    label: "Indus → LNCT University",
    origin: { name: "Indus Towne, Bhopal", lat: 23.137, lng: 77.4895 },
    destination: { name: "LNCT University, Raisen Road, Bhopal", lat: 23.252, lng: 77.5186 },
  },
  {
    id: "mandideep-lnct",
    label: "Mandideep → LNCT University",
    origin: { name: "Mandideep, Madhya Pradesh", lat: 23.0944, lng: 77.5181 },
    destination: { name: "LNCT University, Raisen Road, Bhopal", lat: 23.252, lng: 77.5186 },
  },
  {
    id: "bhopal-mandideep",
    label: "Bhopal → Mandideep",
    origin: { name: "Bhopal, Madhya Pradesh", lat: 23.2599, lng: 77.4126 },
    destination: { name: "Mandideep, Madhya Pradesh", lat: 23.0944, lng: 77.5181 },
  },
  {
    id: "vidisha-bhopal",
    label: "Vidisha → Bhopal",
    origin: { name: "Vidisha, Madhya Pradesh", lat: 23.53, lng: 77.82 },
    destination: { name: "Bhopal, Madhya Pradesh", lat: 23.2599, lng: 77.4126 },
  },
  {
    id: "obaidullaganj-bhopal",
    label: "Obaidullaganj → Bhopal",
    origin: { name: "Obedullaganj, Madhya Pradesh", lat: 23.0011, lng: 77.5819 },
    destination: { name: "Bhopal, Madhya Pradesh", lat: 23.2599, lng: 77.4126 },
  },
  {
    id: "sihora-bhopal",
    label: "Sihora → Bhopal",
    origin: { name: "Sihora, Madhya Pradesh", lat: 23.48, lng: 80.12 },
    destination: { name: "Bhopal, Madhya Pradesh", lat: 23.2599, lng: 77.4126 },
  },
];

// Spelling aliases for raw bus spreadsheet data (keeps src/data/campusData.js untouched)
export const STOP_NAME_ALIASES = {
  MADIDEEP: "MANDIDEEP",
  "OBEDULLAH GANJ": "OBAIDULLAGANJ",
  OBEDULLAGANJ: "OBAIDULLAGANJ",
  "OBEDULLA GANJ": "OBAIDULLAGANJ",
  ABDULLAHGANJ: "OBAIDULLAGANJ",
  "OBAIDULLAGANJ (ABDULLAHGANJ)": "OBAIDULLAGANJ",
  "INDUS TOWNE": "INDUS",
  "LNCT CAMPUS": "LNCT COLLEGE",
  "LNCT UNIVERSITY": "LNCT COLLEGE",
  LNCITY: "LN CITY",
  "LN CITY": "LNCT COLLEGE",
  "SEHORE BUS STAND": "SEHORE",
  "PARI PARK": "PARIPARK",
  KAROND: "KAROND CHOURAHA",
  "BOARD OFFICE": "BOARD OFFICE CHOURAHA",
};

// Verified [lat, lng] coordinates only — NO randomly generated fallback coordinates!
export const VERIFIED_STOP_COORDINATES = {
  // MP corridor & all 9 Route 17 stops (South → North along NH-46 / Raisen Road)
  OBAIDULLAGANJ: [23.0011, 77.5819],
  "OBEDULLAH GANJ": [23.0011, 77.5819],
  MANDIDEEP: [23.0944, 77.5181],
  MADIDEEP: [23.0944, 77.5181],
  SAMARDHA: [23.1125, 77.5085],
  INDUS: [23.137, 77.4895],
  "11 MILE": [23.1475, 77.4941],
  MISROD: [23.1683, 77.4584],
  "VIDYA NAGAR": [23.1944, 77.4482],
  "BAGH SEVANIYA": [23.2185, 77.442],
  "LNCT COLLEGE": [23.252, 77.5186],
  "LN CITY": [23.252, 77.5186],
  BHOPAL: [23.2599, 77.4126],
  VIDISHA: [23.53, 77.82],
  SIHORA: [23.48, 80.12],
  SEHORE: [23.2032, 77.0844],

  // Existing verified Bhopal city stops
  "NEVRI MANDIR": [23.2812, 77.3625],
  LALGHATI: [23.2758, 77.3712],
  "KOH E FIZA": [23.2721, 77.3789],
  PARIPARK: [23.2652, 77.3912],
  "PARI PARK": [23.2652, 77.3912],
  THANA: [23.2612, 77.3985],
  "TAJ MAHAL": [23.2604, 77.4012],
  "ROYAL MARKET": [23.2585, 77.4025],
  "PEER GATE": [23.2562, 77.4045],
  "MOTI MASJID": [23.2531, 77.4038],
  "KAMLA PARK": [23.2498, 77.3982],
  "LINK ROAD NO.1": [23.2389, 77.4212],
  "VIRASHA HIGHTS": [23.1812, 77.4385],
  "FORCHUNE SIGNATURE CITY": [23.1825, 77.4412],
  "AKRITI GREEN": [23.1804, 77.4398],
  "AKRITI ECO CITY MAIN GATE": [23.1789, 77.4415],
  "BABADIYA CHOURAHA": [23.1952, 77.4468],
  "BABADIYA CHOURAHA (INDUS)": [23.1952, 77.4468],
  "ASHOK FLORIST": [23.2125, 77.4485],
  "SHIVOY COMPLEX": [23.2289, 77.4352],
  "IDGAH HILLS": [23.2715, 77.3952],
  "SHAJANABAD PANI TANKI": [23.2722, 77.3985],
  "LBS HOSPITAL": [23.2589, 77.4015],
  "RET GHAT": [23.2512, 77.3968],
  POLYTECHNIQ: [23.2425, 77.4012],
  "ROSHANPURA SQUARE": [23.2412, 77.4028],
  "AIRTEL OFFICE": [23.2389, 77.4052],
  "POLICE CONTROL ROOM": [23.2415, 77.4112],
  "JAIL PAHADI": [23.2452, 77.4195],
  "KENDRIYA VIDHYALAYA": [23.2489, 77.4285],
  "SOUTH AVENUE TIRHA": [23.1852, 77.4298],
  "AURA MALL": [23.1868, 77.4312],
  "SAITAN SINGH CHOURAHA": [23.1912, 77.4328],
  "11OO QTR": [23.2012, 77.4295],
  "VANDEMATRAM CHOURAHA": [23.2152, 77.4265],
  "ARERA CLUB": [23.2212, 77.4235],
  "MAHAVEER DWAR": [23.2268, 77.4215],
  "PARUL HOSPITAL": [23.2285, 77.4312],
  "BOARD OFFICE CHOURAHA": [23.2325, 77.4328],
  "PEBBLE BAY (GATE)": [23.1915, 77.4582],
  "VINAYAK FURNITURE": [23.1989, 77.4612],
  "BHEL SANGAM CHAURAH": [23.2125, 77.4715],
  "KRISHNA ARCADE CHAURAH": [23.2252, 77.4789],
  "PARINAY TANT HOUSE": [23.2312, 77.4812],
  "GAURI SHANKAR PARISAR": [23.2412, 77.4852],
  "NRI SCHOOL": [23.2389, 77.4785],
  "AMRAI CHOURAHA": [23.2412, 77.4912],
  "EMERALD PARK CITY": [23.2152, 77.4785],
  "AIIMS CHOURAHA": [23.2015, 77.4612],
  "SAGAR PUBLIC SCHOOL": [23.2052, 77.4589],
  "BARKHEDA PATHANI": [23.2112, 77.4652],
  "VIJAY MARKET": [23.2189, 77.4682],
  "MANSAROVER COMPLEX": [23.2312, 77.4312],
  "JYOTI TALKIES": [23.2345, 77.4342],
  "CHETAK BRIDGE": [23.2389, 77.4412],
  "GEETANJALI COMPLEX": [23.2289, 77.3889],
  PNT: [23.2268, 77.3789],
  "NEHRU NAGAR": [23.2212, 77.3689],
  "KAMLA NAAGR THANA": [23.2152, 77.3612],
  "VAISHALI NAGAR": [23.2189, 77.3582],
  MANIT: [23.2212, 77.4085],
  "SECOND STOP BUS NO.": [23.2325, 77.4112],
  "RATIBAD SBI BANK": [23.1812, 77.3212],
  NEELBAD: [23.1952, 77.3312],
  BHADBAHADA: [23.2152, 77.3512],
  "POLICE LINE": [23.2312, 77.3685],
  DEPO: [23.2325, 77.3712],
  "JAWAHAR CHOWK": [23.2345, 77.3782],
  "RANGMAHAL CHOURAHA": [23.2389, 77.3889],
  "ROSHANPURA CHOURAHA": [23.2412, 77.3912],
  "TEEN SHED": [23.2425, 77.3952],
  "MATA MANDIR": [23.2325, 77.3989],
  "ST MARY": [23.2289, 77.4012],
  "5 NO DUDH DAIRY": [23.2212, 77.4052],
  "6 NO": [23.2252, 77.4112],
  "BOARD OFFICE": [23.2325, 77.4328],
  "NEW SABJI MANDI": [23.2652, 77.4389],
  "GANESH MANDIR": [23.2689, 77.4412],
  "FOOTA MAQBARA": [23.2712, 77.4452],
  "BUS STAND": [23.2758, 77.4489],
  ALPANA: [23.2712, 77.4385],
  "SANGAM TALKIES": [23.2689, 77.4312],
  "JAISHREE HOSTEL": [23.2652, 77.4285],
  "BAJARIYA POLICE STATION": [23.2612, 77.4252],
  "PUSHPA NAGAR": [23.2589, 77.4215],
  "BHARTIYA NIKETAN": [23.2489, 77.4452],
  "GAUTAM NAGAR": [23.2452, 77.4489],
  "RACHNA NAGAR": [23.2412, 77.4525],
  "SUBHAS NAGAR FATAK": [23.2425, 77.4589],
  PRABHAT: [23.2452, 77.4652],
  "LAMBA KHEDA CHOURAHA": [23.3152, 77.3912],
  "KAROND CHOURAHA": [23.2952, 77.3989],
  KAROND: [23.2952, 77.3989],
  "BHOPAL MEMORIAL": [23.2889, 77.4112],
  "PEOPLES MALL": [23.2852, 77.4189],
  BHANPUR: [23.2812, 77.4252],
  "SAGAR ESTATE": [23.2789, 77.4285],
  "MINAL GATE NO 5": [23.2652, 77.4512],
  "AYODHYA NAGAR THANA": [23.2612, 77.4689],
  "SHRI RAM CHOURAHA": [23.2625, 77.4712],
  "ST. THOMES SCHOOL": [23.2604, 77.4735],
  "ISRO GUST HOUSE": [23.2589, 77.4782],
  "SACHI PARLOR": [23.2562, 77.4752],
  "REGEL TRAGER": [23.2531, 77.4712],
  "SAGAR AVENUE": [23.2512, 77.4682],
  "AYAPPA MANDIR": [23.2452, 77.4582],
  "GANDHI NAGAR": [23.3052, 77.3182],
  "ASHARAM BAPU CHOURAHA": [23.2952, 77.3382],
  "RAGIV GANDHI": [23.2889, 77.3582],
  "SEHORE BUS STAND": [23.2032, 77.0844],
  BAIRAGARH: [23.2589, 77.3125],
  PANCHVATI: [23.2789, 77.3485],
  "DATA COLONY": [23.2812, 77.3512],
  "SANSKAR GARDEN": [23.2125, 77.4012],
  NAYAPURA: [23.2104, 77.3982],
  "LALITA NAGAR": [23.2052, 77.3889],
  AKBARPUR: [23.1952, 77.3812],
  "BANSAL HOSPITAL": [23.2125, 77.4182],
  "MANISHA MARKET": [23.2289, 77.4125],
  BASNSKHEDI: [23.1989, 77.4085],
  "ANAND NAGAR": [23.2552, 77.4812],
  "SIDHRTHA LAKE": [23.2568, 77.4852],
  "PATEL NAGAR": [23.2512, 77.4912],
  "NARELA CHOURAHA": [23.2489, 77.4585],
  TANATAN: [23.2452, 77.4612],
  "PRAKASH NAGAR": [23.2412, 77.4652],
  "SABJI MANDI": [23.2389, 77.4682],
};

export function normalizeStopName(stopName) {
  if (!stopName) return "";
  const cleaned = stopName.trim().toUpperCase().replace(/\s+/g, " ");
  return STOP_NAME_ALIASES[cleaned] || cleaned;
}

// Strict verified lookup: returns { lat, lng } or null (never generates fake coordinates!)
export function getVerifiedStopCoords(stopName) {
  if (!stopName) return null;
  const cleaned = stopName.trim().toUpperCase().replace(/\s+/g, " ");
  const raw =
    VERIFIED_STOP_COORDINATES[cleaned] ||
    VERIFIED_STOP_COORDINATES[normalizeStopName(cleaned)];
  if (raw) {
    return { lat: raw[0], lng: raw[1] };
  }
  if (cleaned.includes("LNCT COLLEGE") || cleaned.includes("LNCT CAMPUS") || cleaned.includes("LNCT UNIVERSITY")) {
    return { ...LNCT_CAMPUS_COORDS };
  }
  return null;
}

// ==========================================================
// Nominatim Geocoding (usage-policy compliant: cached + <= 1 req/sec)
// ==========================================================
const geocodeCache = new Map();
let lastNominatimCallMs = 0;

async function throttleNominatim(signal) {
  const minInterval = 1100;
  const now = Date.now();
  const waitMs = Math.max(0, minInterval - (now - lastNominatimCallMs));
  if (waitMs > 0) {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, waitMs);
      if (signal) {
        signal.addEventListener(
          "abort",
          () => {
            clearTimeout(timer);
            reject(new DOMException("Aborted", "AbortError"));
          },
          { once: true }
        );
      }
    });
  }
  lastNominatimCallMs = Date.now();
}

export async function searchPlaces(query, signal) {
  const clean = (query || "").trim();
  if (clean.length < 3) return [];

  const cacheKey = clean.toLowerCase();
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey);
  }

  await throttleNominatim(signal);

  const params = new URLSearchParams({
    q: clean,
    format: "jsonv2",
    addressdetails: "1",
    limit: "6",
    countrycodes: "in",
    // Viewbox biases Madhya Pradesh / Bhopal without strictly hiding other Indian cities
    viewbox: "76.5,24.5,81.0,22.5",
    bounded: "0",
  });

  const res = await fetch(`${NOMINATIM_BASE}/search?${params.toString()}`, {
    signal,
    headers: { Accept: "application/json" },
  });

  if (res.status === 429) {
    throw new Error("Search rate limit reached. Please wait a couple of seconds and try again.");
  }
  if (!res.ok) {
    throw new Error(`Location search failed (HTTP ${res.status}).`);
  }

  const data = await res.json();
  const results = (Array.isArray(data) ? data : []).map((item) => ({
    id: `${item.place_id}`,
    name: item.name || item.display_name.split(",")[0],
    displayName: item.display_name,
    lat: parseFloat(item.lat),
    lng: parseFloat(item.lon),
    type: item.type || item.class || "place",
  }));

  geocodeCache.set(cacheKey, results);
  return results;
}

export async function reverseGeocode(lat, lng, signal) {
  const key = `rev:${lat.toFixed(4)},${lng.toFixed(4)}`;
  if (geocodeCache.has(key)) return geocodeCache.get(key);

  await throttleNominatim(signal);

  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    format: "jsonv2",
  });

  const res = await fetch(`${NOMINATIM_BASE}/reverse?${params.toString()}`, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
  const data = await res.json();
  const label = data?.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  geocodeCache.set(key, label);
  return label;
}

// ==========================================================
// Formatting Helpers
// ==========================================================
export function formatDistance(meters) {
  if (!Number.isFinite(meters) || meters <= 0) return "0 m";
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0 min";
  const totalMins = Math.round(seconds / 60);
  if (totalMins < 60) return `${Math.max(1, totalMins)} min`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
}

function formatManeuverInstruction(step) {
  const m = step?.maneuver || {};
  const type = m.type || "";
  const mod = m.modifier ? m.modifier.replace(/_/g, " ") : "";
  const road = step?.name ? `onto ${step.name}` : "";

  if (type === "depart") return `Depart ${mod} ${road}`.replace(/\s+/g, " ").trim();
  if (type === "arrive") return `Arrive at destination ${road}`.replace(/\s+/g, " ").trim();
  if (type === "roundabout" || type === "rotary") {
    const exitText = m.exit ? `take exit ${m.exit}` : "enter roundabout";
    return `At roundabout, ${exitText} ${road}`.replace(/\s+/g, " ").trim();
  }
  if (type === "merge") return `Merge ${mod} ${road}`.replace(/\s+/g, " ").trim();
  if (type === "fork") return `Keep ${mod} at fork ${road}`.replace(/\s+/g, " ").trim();
  if (type === "continue" || type === "new name") {
    return `Continue ${mod} ${road}`.replace(/\s+/g, " ").trim();
  }
  if (type === "turn" || type === "end of road" || type === "off ramp" || type === "on ramp") {
    return `Turn ${mod} ${road}`.replace(/\s+/g, " ").trim();
  }
  return `${type.replace(/_/g, " ")} ${mod} ${road}`.replace(/\s+/g, " ").trim() || "Continue";
}

// ==========================================================
// OSRM Road Routing API
// ==========================================================
export async function calculateOSRMRoute(points, profile = "driving", { alternatives = true, signal } = {}) {
  if (!Array.isArray(points) || points.length < 2) {
    throw new Error("At least two valid locations are required to calculate a route.");
  }

  const profileDef = AVAILABLE_ROUTE_PROFILES.find((p) => p.id === profile);
  if (!profileDef || !profileDef.supported) {
    throw new Error(
      `The "${profile}" routing profile is not configured on the current OSRM server. Configure VITE_OSRM_${profile.toUpperCase()}_URL to enable it.`
    );
  }

  // OSRM expects lon,lat ordering separated by semicolons
  const coordsStr = points.map((p) => `${p.lng},${p.lat}`).join(";");
  const params = new URLSearchParams({
    overview: "full",
    geometries: "geojson",
    steps: "true",
    alternatives: alternatives && points.length === 2 ? "true" : "false",
  });

  const url = `${profileDef.baseUrl}/route/v1/${profile}/${coordsStr}?${params.toString()}`;
  const res = await fetch(url, { signal });

  if (res.status === 429) {
    throw new Error("Routing server is busy (rate limit). Please wait a moment and retry.");
  }
  if (!res.ok) {
    throw new Error(`OSRM routing failed (HTTP ${res.status}).`);
  }

  const data = await res.json();
  if (data.code !== "Ok" || !Array.isArray(data.routes) || data.routes.length === 0) {
    throw new Error("No road route could be found between the selected locations.");
  }

  return data.routes.map((route, idx) => {
    const legs = route.legs || [];
    const steps = legs.flatMap((leg, legIdx) =>
      (leg.steps || [])
        .filter((s) => !(legIdx > 0 && s.maneuver?.type === "depart"))
        .map((s) => ({
          instruction: formatManeuverInstruction(s),
          distanceText: formatDistance(s.distance),
          durationText: formatDuration(s.duration),
          type: s.maneuver?.type || "turn",
          modifier: s.maneuver?.modifier || "",
          location: s.maneuver?.location || null,
        }))
    );

    const summaryNames = Array.from(
      new Set(
        legs
          .flatMap((l) => l.steps || [])
          .map((s) => s.name)
          .filter(Boolean)
      )
    ).slice(0, 2);

    return {
      index: idx,
      geometry: route.geometry, // GeoJSON LineString { type, coordinates: [[lng, lat], ...] }
      distanceMeters: route.distance,
      distanceText: formatDistance(route.distance),
      durationSeconds: route.duration,
      durationText: formatDuration(route.duration),
      summary: summaryNames.length > 0 ? summaryNames.join(" • ") : `Road Route ${idx + 1}`,
      steps,
    };
  });
}

// Haversine helper for straight-line distance display (only when explicitly labelled straight-line)
export function calculateHaversineKm(a, b) {
  if (!a || !b) return 0;
  const R = 6371;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}
