import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet marker icon resolution bug in Vite bundling
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const LNCT_CAMPUS_LATLNG = [23.252, 77.5186];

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

export default function LeafletMap({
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
  const casingLineRef = useRef(null);
  const routeLineRef = useRef(null);
  const stopMarkersRef = useRef([]);
  const campusMarkerRef = useRef(null);
  const studentMarkerRef = useRef(null);
  const busMarkerRef = useRef(null);
  const lastFittedKeyRef = useRef("");
  const [tilesLoading, setTilesLoading] = useState(true);

  // Initialize Leaflet map with OpenStreetMap standard raster tiles
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    try {
      const map = L.map(containerRef.current, {
        zoomControl: true,
        scrollWheelZoom: true,
      }).setView([23.2599, 77.4126], 11);

      const tileLayer = L.tileLayer(OSM_TILE_URL, {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      tileLayer.on("loading", () => setTilesLoading(true));
      tileLayer.on("load", () => setTilesLoading(false));
      tileLayer.on("tileerror", () => setTilesLoading(false));

      map.on("dragstart", () => {
        onManualDrag?.();
      });

      mapRef.current = map;
      // Ensure container dimensions settle cleanly inside tabs/flex grids
      setTimeout(() => map.invalidateSize(), 150);
    } catch (err) {
      console.error("Leaflet initialization error:", err);
      onMapError?.(true);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        casingLineRef.current = null;
        routeLineRef.current = null;
        stopMarkersRef.current = [];
        campusMarkerRef.current = null;
        studentMarkerRef.current = null;
        busMarkerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Draw continuous route line + stops + campus + student markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activeRoute) return;

    if (casingLineRef.current) {
      casingLineRef.current.remove();
      casingLineRef.current = null;
    }
    if (routeLineRef.current) {
      routeLineRef.current.remove();
      routeLineRef.current = null;
    }
    stopMarkersRef.current.forEach((m) => m.remove());
    stopMarkersRef.current = [];

    const latLngs = routeCoordsLngLat.map(([lng, lat]) => [lat, lng]);
    if (latLngs.length >= 2) {
      casingLineRef.current = L.polyline(latLngs, {
        color: "#ffffff",
        weight: 8,
        opacity: 0.9,
        lineJoin: "round",
        lineCap: "round",
      }).addTo(map);

      routeLineRef.current = L.polyline(latLngs, {
        color: "#ea580c",
        weight: 5,
        opacity: 0.95,
        lineJoin: "round",
        lineCap: "round",
      }).addTo(map);

      if (lastFittedKeyRef.current !== routeFitKey) {
        map.fitBounds(routeLineRef.current.getBounds(), { padding: [50, 50], maxZoom: 15 });
        lastFittedKeyRef.current = routeFitKey;
      }
    }

    const currentStopIdx = Math.floor(busProgress);
    verifiedStops.forEach((vStop, index) => {
      const isPickup = index === 0;
      const stopMins = timeToMinutes(vStop.stopTime);
      const isPassed = simulatedMinutes > stopMins;
      const isCurrent = currentStopIdx === vStop.originalIndex;
      const statusText = isPassed ? "✓ Passed" : isCurrent ? "🚌 Current" : "⏳ Upcoming";

      const marker = L.circleMarker(vStop.latLng, {
        radius: isPickup ? 8.5 : 5.5,
        color: isPickup ? "#7c3aed" : "#ea580c",
        fillColor: isPickup ? "#7c3aed" : "#ffffff",
        fillOpacity: isPickup ? 0.65 : 1,
        weight: 2.5,
      })
        .bindPopup(
          `<div style="color:#0f172a;font-family:system-ui,sans-serif;line-height:1.45;">
            📍 <strong>${escapeHtml(vStop.stopName)}</strong><br/>
            <strong>Scheduled Time:</strong> ${escapeHtml(vStop.stopTime || "—")}<br/>
            <strong>Route:</strong> Route ${escapeHtml(activeRoute.routeNumber)}<br/>
            <strong>Status:</strong> ${escapeHtml(statusText)}
            ${osrmInfo ? `<br/><strong>Road Route:</strong> ${escapeHtml(osrmInfo.distanceText)} • ${escapeHtml(osrmInfo.durationText)}` : ""}
          </div>`
        )
        .addTo(map);

      stopMarkersRef.current.push(marker);
    });

    if (campusMarkerRef.current) campusMarkerRef.current.remove();
    campusMarkerRef.current = L.marker(LNCT_CAMPUS_LATLNG)
      .bindPopup(
        '<div style="color:#0f172a;font-family:system-ui,sans-serif;">🏫 <strong>LNCT University Campus</strong></div>'
      )
      .addTo(map);

    if (studentMarkerRef.current) {
      studentMarkerRef.current.remove();
      studentMarkerRef.current = null;
    }

    if (deviceLocation) {
      studentMarkerRef.current = L.circleMarker(deviceLocation, {
        radius: 8,
        color: "#ffffff",
        fillColor: "#2563eb",
        fillOpacity: 1,
        weight: 3,
      })
        .bindPopup(
          '<div style="color:#0f172a;font-family:system-ui,sans-serif;">📍 <strong>My Current Location</strong></div>'
        )
        .addTo(map);
    } else {
      const studentStop = verifiedStops.find(
        (s) => s.stopName.toUpperCase() === selectedPickupStop.toUpperCase()
      );
      if (studentStop) {
        studentMarkerRef.current = L.circleMarker(studentStop.latLng, {
          radius: 9,
          color: "#7c3aed",
          fillColor: "#7c3aed",
          fillOpacity: 0.35,
          weight: 2,
        })
          .bindPopup(
            '<div style="color:#0f172a;font-family:system-ui,sans-serif;">📍 <strong>You are boarding here</strong></div>'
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
      busMarkerRef.current = L.marker([busPos.lat, busPos.lng], {
        icon: L.divIcon({
          html: busHtml,
          className: "",
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        }),
      })
        .bindPopup(popupHtml)
        .addTo(map);
      busMarkerRef.current.on("click", () => onBusMarkerClick?.());
    } else {
      busMarkerRef.current.setLatLng([busPos.lat, busPos.lng]);
      busMarkerRef.current.setIcon(
        L.divIcon({
          html: busHtml,
          className: "",
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        })
      );
      busMarkerRef.current.setPopupContent(popupHtml);
    }

    if (isFollowingBus) {
      const isInsideBhopal =
        busPos.lat >= 23.15 &&
        busPos.lat <= 23.32 &&
        busPos.lng >= 77.28 &&
        busPos.lng <= 77.55;
      const targetZoom = isInsideBhopal ? 13 : 10;
      if (map.getZoom() !== targetZoom) {
        map.setView([busPos.lat, busPos.lng], targetZoom);
      } else {
        map.panTo([busPos.lat, busPos.lng]);
      }
    }
  }, [busPos, activeRoute, progressPercent, isFollowingBus, onBusMarkerClick]);

  // Execute floating control commands from parent
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !zoomCmd) return;
    if (zoomCmd.type === "zoomIn") map.zoomIn();
    if (zoomCmd.type === "zoomOut") map.zoomOut();
    if (zoomCmd.type === "fitRoute" && routeLineRef.current) {
      map.fitBounds(routeLineRef.current.getBounds(), { padding: [50, 50], maxZoom: 15 });
    }
    if (zoomCmd.type === "centerBus" && busPos) {
      map.setView([busPos.lat, busPos.lng], 14);
    }
    if (zoomCmd.type === "centerCoords" && zoomCmd.coords) {
      map.setView([zoomCmd.coords[0], zoomCmd.coords[1]], zoomCmd.zoom || 14);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomCmd?.seq]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <div ref={containerRef} style={{ width: "100%", height: "100%", zIndex: 1 }} />
      {tilesLoading && (
        <div
          style={{
            position: "absolute",
            top: "12px",
            left: "52px",
            zIndex: 500,
            background: "rgba(15,23,42,0.78)",
            color: "#ffffff",
            fontSize: "0.7rem",
            fontWeight: 600,
            padding: "4px 10px",
            borderRadius: "12px",
            pointerEvents: "none",
          }}
        >
          Loading OpenStreetMap tiles...
        </div>
      )}
    </div>
  );
}
