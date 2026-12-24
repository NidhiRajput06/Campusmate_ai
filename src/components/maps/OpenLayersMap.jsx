import React, { useEffect, useRef, useState, useCallback } from "react";
import OLMap from "ol/Map";
import View from "ol/View";
import TileLayer from "ol/layer/Tile";
import VectorLayer from "ol/layer/Vector";
import OSM from "ol/source/OSM";
import VectorSource from "ol/source/Vector";
import Feature from "ol/Feature";
import LineString from "ol/geom/LineString";
import Point from "ol/geom/Point";
import Overlay from "ol/Overlay";
import { fromLonLat } from "ol/proj";
import { defaults as defaultControls } from "ol/control";
import { Style, Stroke, Circle as CircleStyle, Fill, Text } from "ol/style";
import "ol/ol.css";

const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const LNCT_CAMPUS_LONLAT = [77.5186, 23.252];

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

export default function OpenLayersMap({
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
  const popupRef = useRef(null);
  const mapRef = useRef(null);
  const routeSourceRef = useRef(null);
  const markerSourceRef = useRef(null);
  const busSourceRef = useRef(null);
  const overlayRef = useRef(null);
  const lastFittedKeyRef = useRef("");
  const [tilesLoading, setTilesLoading] = useState(true);
  const [popupContent, setPopupContent] = useState(null);
  const onBusMarkerClickRef = useRef(onBusMarkerClick);
  const onManualDragRef = useRef(onManualDrag);

  useEffect(() => {
    onBusMarkerClickRef.current = onBusMarkerClick;
    onManualDragRef.current = onManualDrag;
  }, [onBusMarkerClick, onManualDrag]);

  const fitToRouteExtent = useCallback(() => {
    const map = mapRef.current;
    const src = routeSourceRef.current;
    if (!map || !src) return;
    const extent = src.getExtent();
    if (!extent || !extent.every(Number.isFinite)) return;
    map.getView().fit(extent, {
      padding: [55, 55, 55, 55],
      maxZoom: 15,
      duration: 600,
    });
  }, []);

  // Initialize OpenLayers map with standard OpenStreetMap raster tiles
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    try {
      const osmSource = new OSM({
        url: OSM_TILE_URL,
        crossOrigin: "anonymous",
        attributions: "© OpenStreetMap contributors",
      });

      let pendingTiles = 0;
      osmSource.on("tileloadstart", () => {
        pendingTiles += 1;
        setTilesLoading(true);
      });
      const finishTile = () => {
        pendingTiles = Math.max(0, pendingTiles - 1);
        if (pendingTiles === 0) setTilesLoading(false);
      };
      osmSource.on("tileloadend", finishTile);
      osmSource.on("tileloaderror", finishTile);

      const tileLayer = new TileLayer({
        source: osmSource,
      });

      const routeSource = new VectorSource();
      const routeLayer = new VectorLayer({
        source: routeSource,
        zIndex: 10,
      });

      const markerSource = new VectorSource();
      const markerLayer = new VectorLayer({
        source: markerSource,
        zIndex: 20,
      });

      const busSource = new VectorSource();
      const busLayer = new VectorLayer({
        source: busSource,
        zIndex: 30,
      });

      const overlay = new Overlay({
        element: popupRef.current,
        autoPan: { animation: { duration: 250 } },
        offset: [0, -14],
        positioning: "bottom-center",
      });

      const map = new OLMap({
        target: containerRef.current,
        layers: [tileLayer, routeLayer, markerLayer, busLayer],
        overlays: [overlay],
        view: new View({
          center: fromLonLat([77.4126, 23.2599]),
          zoom: 11,
          minZoom: 3,
          maxZoom: 19,
        }),
        controls: defaultControls({
          zoom: true,
          attribution: true,
          rotate: true,
        }),
      });

      map.on("pointerdrag", () => {
        onManualDragRef.current?.();
      });

      map.on("singleclick", (evt) => {
        const feature = map.forEachFeatureAtPixel(evt.pixel, (f) => f, {
          hitTolerance: 8,
        });
        if (feature && feature.get("popupHtml")) {
          const coord = evt.coordinate;
          setPopupContent(feature.get("popupHtml"));
          overlay.setPosition(coord);
          if (feature.get("isBus")) {
            onBusMarkerClickRef.current?.();
          }
        } else {
          overlay.setPosition(undefined);
          setPopupContent(null);
        }
      });

      map.on("pointermove", (evt) => {
        const hit = map.hasFeatureAtPixel(evt.pixel, { hitTolerance: 6 });
        map.getTargetElement().style.cursor = hit ? "pointer" : "";
      });

      routeSourceRef.current = routeSource;
      markerSourceRef.current = markerSource;
      busSourceRef.current = busSource;
      overlayRef.current = overlay;
      mapRef.current = map;

      setTimeout(() => map.updateSize(), 150);
    } catch (err) {
      console.error("OpenLayers initialization error:", err);
      onMapError?.(true);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.setTarget(undefined);
        mapRef.current = null;
        routeSourceRef.current = null;
        markerSourceRef.current = null;
        busSourceRef.current = null;
        overlayRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update continuous road route line + stops + campus + student markers
  useEffect(() => {
    const routeSrc = routeSourceRef.current;
    const markerSrc = markerSourceRef.current;
    if (!routeSrc || !markerSrc || !activeRoute) return;

    routeSrc.clear();
    markerSrc.clear();

    if (routeCoordsLngLat.length >= 2) {
      const projected = routeCoordsLngLat.map(([lng, lat]) => fromLonLat([lng, lat]));
      const lineGeom = new LineString(projected);

      // White casing under solid orange continuous road line (never dotted!)
      const casingFeature = new Feature({ geometry: lineGeom });
      casingFeature.setStyle(
        new Style({
          stroke: new Stroke({
            color: "rgba(255, 255, 255, 0.92)",
            width: 8.5,
            lineCap: "round",
            lineJoin: "round",
          }),
        })
      );

      const routeFeature = new Feature({ geometry: lineGeom });
      routeFeature.setStyle(
        new Style({
          stroke: new Stroke({
            color: "#ea580c",
            width: 5,
            lineCap: "round",
            lineJoin: "round",
          }),
        })
      );

      routeSrc.addFeatures([casingFeature, routeFeature]);

      if (lastFittedKeyRef.current !== routeFitKey) {
        fitToRouteExtent();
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

      const f = new Feature({
        geometry: new Point(fromLonLat([vStop.latLng[1], vStop.latLng[0]])),
        popupHtml: `
          📍 <strong>${escapeHtml(vStop.stopName)}</strong><br/>
          <strong>Scheduled Time:</strong> ${escapeHtml(vStop.stopTime || "—")}<br/>
          <strong>Route:</strong> Route ${escapeHtml(activeRoute.routeNumber)}<br/>
          <strong>Status:</strong> ${escapeHtml(statusText)}
          ${osrmInfo ? `<br/><strong>Road Route:</strong> ${escapeHtml(osrmInfo.distanceText)} • ${escapeHtml(osrmInfo.durationText)}` : ""}
        `,
      });
      f.setStyle(
        new Style({
          image: new CircleStyle({
            radius: isPickup ? 8.5 : 6,
            fill: new Fill({ color: isPickup ? "rgba(124,58,237,0.8)" : "#ffffff" }),
            stroke: new Stroke({ color: isPickup ? "#7c3aed" : "#ea580c", width: 2.5 }),
          }),
          text: isPickup
            ? new Text({
                text: vStop.stopName,
                offsetY: -18,
                font: "bold 11px system-ui, sans-serif",
                fill: new Fill({ color: "#1e293b" }),
                stroke: new Stroke({ color: "#ffffff", width: 3 }),
              })
            : undefined,
        })
      );
      markerSrc.addFeature(f);
    });

    // LNCT University Campus target pin
    const campusFeature = new Feature({
      geometry: new Point(fromLonLat(LNCT_CAMPUS_LONLAT)),
      popupHtml: `🏫 <strong>LNCT University Campus</strong><br/>Kalchuri Nagar, Raisen Road, Bhopal`,
    });
    campusFeature.setStyle(
      new Style({
        image: new CircleStyle({
          radius: 11,
          fill: new Fill({ color: "#1e293b" }),
          stroke: new Stroke({ color: "#ffffff", width: 2.5 }),
        }),
        text: new Text({
          text: "LNCT",
          offsetY: -20,
          font: "bold 11px system-ui, sans-serif",
          fill: new Fill({ color: "#0f172a" }),
          stroke: new Stroke({ color: "#ffffff", width: 3 }),
        }),
      })
    );
    markerSrc.addFeature(campusFeature);

    // Current device location or selected boarding stop marker
    if (deviceLocation) {
      const gpsFeature = new Feature({
        geometry: new Point(fromLonLat([deviceLocation[1], deviceLocation[0]])),
        popupHtml: `📍 <strong>My Current Location</strong>`,
      });
      gpsFeature.setStyle(
        new Style({
          image: new CircleStyle({
            radius: 8,
            fill: new Fill({ color: "#2563eb" }),
            stroke: new Stroke({ color: "#ffffff", width: 3 }),
          }),
        })
      );
      markerSrc.addFeature(gpsFeature);
    } else if (selectedPickupStop) {
      const pickupStop = verifiedStops.find(
        (s) => s.stopName.toUpperCase() === selectedPickupStop.toUpperCase()
      );
      if (pickupStop) {
        const boarding = new Feature({
          geometry: new Point(fromLonLat([pickupStop.latLng[1], pickupStop.latLng[0]])),
          popupHtml: `📍 <strong>You are boarding here</strong><br/>${escapeHtml(pickupStop.stopName)}`,
        });
        boarding.setStyle(
          new Style({
            image: new CircleStyle({
              radius: 13,
              fill: new Fill({ color: "rgba(124,58,237,0.22)" }),
              stroke: new Stroke({ color: "#7c3aed", width: 2 }),
            }),
          })
        );
        markerSrc.addFeature(boarding);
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
    fitToRouteExtent,
  ]);

  // Traveling bus marker
  useEffect(() => {
    const busSrc = busSourceRef.current;
    const map = mapRef.current;
    if (!busSrc || !map || !busPos || !activeRoute) return;

    busSrc.clear();
    const coord = fromLonLat([busPos.lng, busPos.lat]);
    const busFeature = new Feature({
      geometry: new Point(coord),
      isBus: true,
      popupHtml: `
        🚌 <strong>Route ${escapeHtml(activeRoute.routeNumber)}</strong><br/>
        <strong>Current Location:</strong> ${escapeHtml(busPos.currentStop)}<br/>
        <strong>Next Stop:</strong> ${escapeHtml(busPos.nextStop)}<br/>
        <strong>Progress:</strong> ${progressPercent}%<br/>
        <strong>Status:</strong> 🟢 Demo Live
      `,
    });
    busFeature.setStyle(
      new Style({
        image: new CircleStyle({
          radius: 12,
          fill: new Fill({ color: "#ea580c" }),
          stroke: new Stroke({ color: "#ffffff", width: 3 }),
        }),
        text: new Text({
          text: "🚌",
          font: "12px sans-serif",
          offsetY: 1,
        }),
      })
    );
    busSrc.addFeature(busFeature);

    if (isFollowingBus) {
      const isInsideBhopal =
        busPos.lat >= 23.15 &&
        busPos.lat <= 23.32 &&
        busPos.lng >= 77.28 &&
        busPos.lng <= 77.55;
      map.getView().animate({
        center: coord,
        zoom: isInsideBhopal ? 13 : 10,
        duration: 450,
      });
    }
  }, [busPos, activeRoute, progressPercent, isFollowingBus]);

  // Execute floating control commands
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !zoomCmd) return;
    const view = map.getView();
    if (zoomCmd.type === "zoomIn") {
      view.animate({ zoom: (view.getZoom() || 11) + 1, duration: 200 });
    }
    if (zoomCmd.type === "zoomOut") {
      view.animate({ zoom: (view.getZoom() || 11) - 1, duration: 200 });
    }
    if (zoomCmd.type === "fitRoute") {
      fitToRouteExtent();
    }
    if (zoomCmd.type === "centerBus" && busPos) {
      view.animate({ center: fromLonLat([busPos.lng, busPos.lat]), zoom: 14, duration: 450 });
    }
    if (zoomCmd.type === "centerCoords" && zoomCmd.coords) {
      view.animate({
        center: fromLonLat([zoomCmd.coords[1], zoomCmd.coords[0]]),
        zoom: zoomCmd.zoom || 14,
        duration: 450,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomCmd?.seq]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />

      {/* Popup overlay element */}
      <div
        ref={popupRef}
        style={{
          display: popupContent ? "block" : "none",
          background: "#ffffff",
          color: "#0f172a",
          borderRadius: "10px",
          padding: "10px 14px",
          fontSize: "0.76rem",
          fontFamily: "system-ui, sans-serif",
          lineHeight: 1.45,
          minWidth: "180px",
          boxShadow: "0 6px 20px rgba(15, 23, 42, 0.25)",
          border: "1px solid #e2e8f0",
          position: "relative",
        }}
      >
        <button
          type="button"
          onClick={() => {
            overlayRef.current?.setPosition(undefined);
            setPopupContent(null);
          }}
          style={{
            position: "absolute",
            top: "4px",
            right: "6px",
            background: "none",
            border: "none",
            color: "#64748b",
            fontWeight: 700,
            cursor: "pointer",
            fontSize: "0.95rem",
          }}
          aria-label="Close popup"
        >
          ×
        </button>
        <div
          style={{ paddingRight: "14px" }}
          dangerouslySetInnerHTML={{ __html: popupContent || "" }}
        />
      </div>

      {tilesLoading && (
        <div
          style={{
            position: "absolute",
            top: "12px",
            left: "48px",
            zIndex: 10,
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
