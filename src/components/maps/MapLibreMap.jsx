import React, { useEffect, useRef, useState, useCallback } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

// Reliable OpenStreetMap raster style guarantees real roads, buildings, parks & labels
// even when WebGL vector tile workers are restricted.
const OSM_RASTER_STYLE = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
      maxzoom: 19,
    },
  },
  layers: [
    {
      id: "osm-raster-tiles",
      type: "raster",
      source: "osm",
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

const OPENFREEMAP_VECTOR_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const LNCT_CAMPUS_LNGLAT = [77.5186, 23.252];

const timeToMinutes = (timeStr) => {
  if (!timeStr) return 0;
  const isPM = timeStr.toLowerCase().includes("pm");
  const clean = timeStr.toLowerCase().replace("am", "").replace("pm", "").trim();
  const parts = clean.split(":");
  let hrs = parseInt(parts[0], 10);
  const mins = parseInt(parts[1], 10) || 0;
  if (isPM && hrs < 12) hrs += 12;
  if (!isPM && hrs === 12) hrs = 0;
  return hrs * 60 + mins;
};

const escapeHtml = (str) =>
  String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export default function MapLibreMap({
  activeRoute,
  verifiedStops = [],
  routeCoordsLngLat = [],
  osrmInfo = null,
  busPos = null,
  progressPercent = 0,
  selectedPickupStop = "",
  deviceLocation = null,
  simulatedMinutes = 0,
  busProgress = 0,
  isFollowingBus = false,
  onManualDrag,
  onBusMarkerClick,
  routeFitKey = "",
  zoomCmd = null,
  onMapError,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const styleLoadedRef = useRef(false);
  const stopMarkersRef = useRef([]);
  const campusMarkerRef = useRef(null);
  const studentMarkerRef = useRef(null);
  const busMarkerRef = useRef(null);
  const latestCoordsRef = useRef([]);
  const lastFittedKeyRef = useRef("");
  const [tilesLoading, setTilesLoading] = useState(true);
  const [useVector3D, setUseVector3D] = useState(false);

  const syncRouteLayer = useCallback((map, coords) => {
    if (!map || !styleLoadedRef.current) return;
    const fc = {
      type: "FeatureCollection",
      features:
        coords && coords.length >= 2
          ? [
              {
                type: "Feature",
                properties: {},
                geometry: { type: "LineString", coordinates: coords },
              },
            ]
          : [],
    };
    const existing = map.getSource("ml-bus-route");
    if (existing) {
      existing.setData(fc);
    } else {
      map.addSource("ml-bus-route", { type: "geojson", data: fc });
      map.addLayer({
        id: "ml-bus-route-casing",
        type: "line",
        source: "ml-bus-route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#ffffff", "line-width": 8, "line-opacity": 0.9 },
      });
      map.addLayer({
        id: "ml-bus-route-line",
        type: "line",
        source: "ml-bus-route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#ea580c", "line-width": 5, "line-opacity": 0.95 },
      });
    }
  }, []);

  const fitBoundsToCoords = useCallback((coords) => {
    const map = mapRef.current;
    if (!map || !coords || coords.length === 0) return;
    if (coords.length === 1) {
      map.flyTo({ center: coords[0], zoom: 13, duration: 600 });
      return;
    }
    const bounds = new maplibregl.LngLatBounds();
    coords.forEach((c) => bounds.extend(c));
    map.fitBounds(bounds, { padding: 55, maxZoom: 15, duration: 650 });
  }, []);

  // Initialize MapLibre GL JS (defaults to reliable OSM raster tiles so streets & buildings always show)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    try {
      styleLoadedRef.current = false;
      const map = new maplibregl.Map({
        container: containerRef.current,
        style: useVector3D ? OPENFREEMAP_VECTOR_STYLE : OSM_RASTER_STYLE,
        center: [77.4126, 23.2599],
        zoom: 11,
        attributionControl: true,
      });

      map.on("load", () => {
        styleLoadedRef.current = true;
        setTilesLoading(false);
        syncRouteLayer(map, latestCoordsRef.current);
        if (latestCoordsRef.current.length >= 2) {
          fitBoundsToCoords(latestCoordsRef.current);
        }
      });

      map.on("style.load", () => {
        styleLoadedRef.current = true;
        syncRouteLayer(map, latestCoordsRef.current);
      });

      map.on("idle", () => setTilesLoading(false));

      map.on("dragstart", () => {
        onManualDrag?.();
      });

      map.on("error", (e) => {
        const msg = e?.error?.message || "";
        if (msg.toLowerCase().includes("webgl")) {
          console.error("MapLibre WebGL error:", e.error);
          onMapError?.(true);
        }
        setTilesLoading(false);
      });

      mapRef.current = map;
      setTimeout(() => map.resize(), 150);
    } catch (err) {
      console.error("MapLibre initialization error:", err);
      onMapError?.(true);
    }

    return () => {
      stopMarkersRef.current.forEach((m) => m.remove());
      stopMarkersRef.current = [];
      if (campusMarkerRef.current) {
        campusMarkerRef.current.remove();
        campusMarkerRef.current = null;
      }
      if (studentMarkerRef.current) {
        studentMarkerRef.current.remove();
        studentMarkerRef.current = null;
      }
      if (busMarkerRef.current) {
        busMarkerRef.current.remove();
        busMarkerRef.current = null;
      }
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        styleLoadedRef.current = false;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch between OSM Raster (guaranteed tiles) and OpenFreeMap 3D Vector style
  const toggleStyle = () => {
    const next = !useVector3D;
    setUseVector3D(next);
    const map = mapRef.current;
    if (!map) return;
    setTilesLoading(true);
    styleLoadedRef.current = false;
    map.setStyle(next ? OPENFREEMAP_VECTOR_STYLE : OSM_RASTER_STYLE);
    map.easeTo({ pitch: next ? 45 : 0, duration: 500 });
  };

  // Sync continuous route line + stops + campus + student markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activeRoute) return;

    latestCoordsRef.current = routeCoordsLngLat;
    syncRouteLayer(map, routeCoordsLngLat);

    if (routeCoordsLngLat.length >= 2 && lastFittedKeyRef.current !== routeFitKey) {
      fitBoundsToCoords(routeCoordsLngLat);
      lastFittedKeyRef.current = routeFitKey;
    }

    stopMarkersRef.current.forEach((m) => m.remove());
    stopMarkersRef.current = [];

    const currentStopIdx = Math.floor(busProgress);
    verifiedStops.forEach((vStop, index) => {
      const isPickup = index === 0;
      const stopMins = timeToMinutes(vStop.stopTime);
      const isPassed = simulatedMinutes > stopMins;
      const isCurrent = currentStopIdx === vStop.originalIndex;
      const statusText = isPassed ? "✓ Passed" : isCurrent ? "🚌 Current" : "⏳ Upcoming";

      const dot = document.createElement("div");
      const sz = isPickup ? 16 : 11;
      dot.style.cssText = `
        width: ${sz}px; height: ${sz}px; border-radius: 50%;
        border: 2.5px solid ${isPickup ? "#7c3aed" : "#ea580c"};
        background: ${isPickup ? "rgba(124,58,237,0.7)" : "#ffffff"};
        cursor: pointer; box-shadow: 0 1px 4px rgba(0,0,0,0.35);
      `;

      const marker = new maplibregl.Marker({ element: dot })
        .setLngLat([vStop.latLng[1], vStop.latLng[0]])
        .setPopup(
          new maplibregl.Popup({ offset: 12 }).setHTML(
            `<div style="color:#0f172a;font-family:system-ui,sans-serif;line-height:1.45;">
              📍 <strong>${escapeHtml(vStop.stopName)}</strong><br/>
              <strong>Scheduled Time:</strong> ${escapeHtml(vStop.stopTime || "—")}<br/>
              <strong>Route:</strong> Route ${escapeHtml(activeRoute.routeNumber)}<br/>
              <strong>Status:</strong> ${escapeHtml(statusText)}
              ${osrmInfo ? `<br/><strong>Road Route:</strong> ${escapeHtml(osrmInfo.distanceText)} • ${escapeHtml(osrmInfo.durationText)}` : ""}
            </div>`
          )
        )
        .addTo(map);
      stopMarkersRef.current.push(marker);
    });

    if (campusMarkerRef.current) campusMarkerRef.current.remove();
    campusMarkerRef.current = new maplibregl.Marker({ color: "#1e293b" })
      .setLngLat(LNCT_CAMPUS_LNGLAT)
      .setPopup(
        new maplibregl.Popup({ offset: 24 }).setHTML(
          '<div style="color:#0f172a;font-family:system-ui,sans-serif;">🏫 <strong>LNCT University Campus</strong></div>'
        )
      )
      .addTo(map);

    if (studentMarkerRef.current) {
      studentMarkerRef.current.remove();
      studentMarkerRef.current = null;
    }

    if (deviceLocation) {
      const gpsEl = document.createElement("div");
      gpsEl.style.cssText =
        "width:16px;height:16px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 5px rgba(37,99,235,0.28);";
      studentMarkerRef.current = new maplibregl.Marker({ element: gpsEl })
        .setLngLat([deviceLocation[1], deviceLocation[0]])
        .setPopup(
          new maplibregl.Popup({ offset: 14 }).setHTML(
            '<div style="color:#0f172a;font-family:system-ui,sans-serif;">📍 <strong>My Current Location</strong></div>'
          )
        )
        .addTo(map);
    } else {
      const studentStop = verifiedStops.find(
        (s) => s.stopName.toUpperCase() === selectedPickupStop.toUpperCase()
      );
      if (studentStop) {
        const el = document.createElement("div");
        el.style.cssText =
          "width:18px;height:18px;border-radius:50%;border:2px solid #7c3aed;background:rgba(124,58,237,0.35);cursor:pointer;";
        studentMarkerRef.current = new maplibregl.Marker({ element: el })
          .setLngLat([studentStop.latLng[1], studentStop.latLng[0]])
          .setPopup(
            new maplibregl.Popup({ offset: 14 }).setHTML(
              '<div style="color:#0f172a;font-family:system-ui,sans-serif;">📍 <strong>You are boarding here</strong></div>'
            )
          )
          .addTo(map);
      }
    }
  }, [
    activeRoute,
    verifiedStops,
    routeCoordsLngLat,
    osrmInfo,
    selectedPickupStop,
    deviceLocation,
    simulatedMinutes,
    busProgress,
    routeFitKey,
    syncRouteLayer,
    fitBoundsToCoords,
  ]);

  // Traveling bus marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !busPos || !activeRoute) return;

    const busHtml = `
      <div style="transform: rotate(${busPos.heading || 0}deg); display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; cursor: pointer;">
        <div style="position: absolute; width: 28px; height: 28px; border-radius: 50%; border: 1.5px dashed #ea580c; animation: spin 4s linear infinite;"></div>
        <div style="width: 22px; height: 22px; border-radius: 50%; background: #ea580c; border: 2px solid white; display: flex; align-items: center; justify-content: center; font-size: 11px; box-shadow: 0 2px 5px rgba(0,0,0,0.35);">🚌</div>
        <div style="position: absolute; top: -11px; left: 13px; width: 0; height: 0; border-left: 5px solid transparent; border-right: 5px solid transparent; border-bottom: 7px solid #7c3aed;"></div>
      </div>
    `;
    const popupHtml = `
      <div style="color:#0f172a;font-family:system-ui,sans-serif;line-height:1.45;">
        🚌 <strong>Route ${escapeHtml(activeRoute.routeNumber)}</strong><br/>
        <strong>Current Location:</strong> ${escapeHtml(busPos.currentStop)}<br/>
        <strong>Next Stop:</strong> ${escapeHtml(busPos.nextStop)}<br/>
        <strong>Progress:</strong> ${progressPercent}%<br/>
        <strong>Status:</strong> 🟢 Demo Live
      </div>
    `;

    if (!busMarkerRef.current) {
      const el = document.createElement("div");
      el.innerHTML = busHtml;
      el.addEventListener("click", () => onBusMarkerClick?.());
      busMarkerRef.current = new maplibregl.Marker({ element: el })
        .setLngLat([busPos.lng, busPos.lat])
        .setPopup(new maplibregl.Popup({ offset: 18 }).setHTML(popupHtml))
        .addTo(map);
    } else {
      busMarkerRef.current.getElement().innerHTML = busHtml;
      busMarkerRef.current.setLngLat([busPos.lng, busPos.lat]);
      const p = busMarkerRef.current.getPopup();
      if (p) p.setHTML(popupHtml);
    }

    if (isFollowingBus) {
      const isInsideBhopal =
        busPos.lat >= 23.15 &&
        busPos.lat <= 23.32 &&
        busPos.lng >= 77.28 &&
        busPos.lng <= 77.55;
      const targetZoom = isInsideBhopal ? 13 : 10;
      if (Math.round(map.getZoom()) !== targetZoom) {
        map.easeTo({ center: [busPos.lng, busPos.lat], zoom: targetZoom, duration: 500 });
      } else {
        map.panTo([busPos.lng, busPos.lat]);
      }
    }
  }, [busPos, activeRoute, progressPercent, isFollowingBus, onBusMarkerClick]);

  // Execute floating control commands
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !zoomCmd) return;
    if (zoomCmd.type === "zoomIn") map.zoomIn();
    if (zoomCmd.type === "zoomOut") map.zoomOut();
    if (zoomCmd.type === "fitRoute") fitBoundsToCoords(latestCoordsRef.current);
    if (zoomCmd.type === "centerBus" && busPos) {
      map.flyTo({ center: [busPos.lng, busPos.lat], zoom: 14, duration: 600 });
    }
    if (zoomCmd.type === "centerCoords" && zoomCmd.coords) {
      map.flyTo({ center: [zoomCmd.coords[1], zoomCmd.coords[0]], zoom: zoomCmd.zoom || 14, duration: 600 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomCmd?.seq]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />

      {/* Raster / 3D Vector style toggle */}
      <button
        type="button"
        onClick={toggleStyle}
        style={{
          position: "absolute",
          top: "12px",
          left: "12px",
          zIndex: 10,
          background: "rgba(15,23,42,0.85)",
          color: "#ffffff",
          border: "1px solid rgba(255,255,255,0.2)",
          borderRadius: "8px",
          padding: "5px 10px",
          fontSize: "0.7rem",
          fontWeight: 700,
          cursor: "pointer",
        }}
        title="Switch between OSM Raster tiles and OpenFreeMap 3D vector style"
      >
        {useVector3D ? "🗺️ OSM Raster" : "🏙️ 3D Vector"}
      </button>

      {tilesLoading && (
        <div
          style={{
            position: "absolute",
            top: "12px",
            left: "124px",
            zIndex: 10,
            background: "rgba(15,23,42,0.78)",
            color: "#ffffff",
            fontSize: "0.7rem",
            fontWeight: 600,
            padding: "5px 10px",
            borderRadius: "12px",
            pointerEvents: "none",
          }}
        >
          Loading map tiles...
        </div>
      )}
    </div>
  );
}
