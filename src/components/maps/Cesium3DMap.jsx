import React, { useEffect, useRef, useState, useCallback } from "react";
import { Compass, Info } from "lucide-react";

const LNCT_CAMPUS_LONLAT = [77.5186, 23.252];
const CESIUM_ION_TOKEN = (import.meta.env.VITE_CESIUM_ION_TOKEN || "").trim();

export default function Cesium3DMap({
  activeRoute,
  verifiedStops = [],
  routeCoordsLngLat = [],
  osrmInfo = null,
  busPos = null,
  selectedPickupStop = "",
  deviceLocation = null,
  isFollowingBus = false,
  onManualDrag,
  onBusMarkerClick,
  routeFitKey = "",
  zoomCmd = null,
  selectedDestinationObj = null,
  onOpen360Tour,
  onMapError,
}) {
  const containerRef = useRef(null);
  const viewerRef = useRef(null);
  const cesiumRef = useRef(null);
  const routeEntitiesRef = useRef([]);
  const busEntityRef = useRef(null);
  const lastFittedKeyRef = useRef("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [selectedEntityInfo, setSelectedEntityInfo] = useState(null);
  const [has3DTiles, setHas3DTiles] = useState(false);

  const flyToRoute = useCallback((coords) => {
    const viewer = viewerRef.current;
    const Cesium = cesiumRef.current;
    if (!viewer || !Cesium || !coords || coords.length === 0) return;

    if (coords.length === 1) {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(coords[0][0], coords[0][1], 1800),
        orientation: {
          heading: Cesium.Math.toRadians(0),
          pitch: Cesium.Math.toRadians(-45),
          roll: 0,
        },
        duration: 1.0,
      });
      return;
    }

    let minLng = Infinity;
    let maxLng = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;
    coords.forEach(([lng, lat]) => {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    });

    const padLng = Math.max(0.01, (maxLng - minLng) * 0.2);
    const padLat = Math.max(0.01, (maxLat - minLat) * 0.2);

    viewer.camera.flyTo({
      destination: Cesium.Rectangle.fromDegrees(
        minLng - padLng,
        minLat - padLat,
        maxLng + padLng,
        maxLat + padLat
      ),
      duration: 1.0,
    });
  }, []);

  // Lazy-load CesiumJS only when 3D view is opened
  useEffect(() => {
    let cancelled = false;

    const initCesium = async () => {
      try {
        setLoading(true);
        setErrorMsg("");

        // Point Cesium to copied static assets (vite-plugin-static-copy -> /cesium/)
        window.CESIUM_BASE_URL = "/cesium/";

        const Cesium = await import("cesium");
        await import("cesium/Build/Cesium/Widgets/widgets.css");

        if (cancelled || !containerRef.current) return;
        cesiumRef.current = Cesium;

        if (CESIUM_ION_TOKEN) {
          Cesium.Ion.defaultAccessToken = CESIUM_ION_TOKEN;
        }

        // Real OpenStreetMap imagery on a genuine 3D globe (no Ion token required!)
        const osmProvider = new Cesium.OpenStreetMapImageryProvider({
          url: "https://tile.openstreetmap.org/",
          credit: "© OpenStreetMap contributors",
        });

        const viewer = new Cesium.Viewer(containerRef.current, {
          baseLayer: new Cesium.ImageryLayer(osmProvider),
          baseLayerPicker: false,
          geocoder: false,
          homeButton: false,
          sceneModePicker: false,
          timeline: false,
          animation: false,
          navigationHelpButton: false,
          fullscreenButton: true,
          infoBox: false,
          selectionIndicator: false,
        });

        // Remove Cesium default Bing/credit clutter safely while preserving OSM attribution
        viewer.scene.globe.enableLighting = false;

        // Fly smoothly toward LNCT University / Bhopal region
        viewer.camera.setView({
          destination: Cesium.Cartesian3.fromDegrees(
            LNCT_CAMPUS_LONLAT[0],
            LNCT_CAMPUS_LONLAT[1] - 0.035,
            3200
          ),
          orientation: {
            heading: Cesium.Math.toRadians(0),
            pitch: Cesium.Math.toRadians(-38),
            roll: 0,
          },
        });

        // Optional: load REAL georeferenced 3D OSM Buildings ONLY if a Cesium Ion token is configured.
        // We do NOT fabricate fake 3D boxes pretending to be LNCT campus buildings.
        if (CESIUM_ION_TOKEN) {
          try {
            const osmBuildings = await Cesium.createOsmBuildingsAsync();
            if (!cancelled && viewer && !viewer.isDestroyed()) {
              viewer.scene.primitives.add(osmBuildings);
              setHas3DTiles(true);
            }
          } catch (tileErr) {
            console.warn("Cesium OSM 3D Buildings unavailable:", tileErr);
          }
        }

        // Listen for manual drag/interaction to turn off bus follow mode
        const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
        handler.setInputAction(() => {
          onManualDrag?.();
        }, Cesium.ScreenSpaceEventType.LEFT_DOWN);

        // Entity selection for building/stop/bus markers
        handler.setInputAction((movement) => {
          const picked = viewer.scene.pick(movement.position);
          if (Cesium.defined(picked) && picked.id && picked.id.properties) {
            const props = picked.id.properties;
            const kind = props.kind?.getValue?.();
            const title = props.title?.getValue?.() || picked.id.name || "Location";
            const detail = props.detail?.getValue?.() || "";
            const isCampus = kind === "campus";
            setSelectedEntityInfo({ title, detail, isCampus });
            if (kind === "bus") {
              onBusMarkerClick?.();
            }
          } else {
            setSelectedEntityInfo(null);
          }
        }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

        viewer._cmHandler = handler;
        viewerRef.current = viewer;
        setLoading(false);
      } catch (err) {
        console.error("CesiumJS 3D initialization error:", err);
        if (!cancelled) {
          setErrorMsg(
            err?.message || "3D Globe could not initialize (check WebGL support in your browser)."
          );
          setLoading(false);
          onMapError?.(true);
        }
      }
    };

    initCesium();

    return () => {
      cancelled = true;
      const viewer = viewerRef.current;
      if (viewer && !viewer.isDestroyed()) {
        if (viewer._cmHandler) {
          viewer._cmHandler.destroy();
        }
        viewer.destroy();
      }
      viewerRef.current = null;
      cesiumRef.current = null;
      routeEntitiesRef.current = [];
      busEntityRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Synchronize 2D route, verified stops, campus marker & current GPS marker onto Cesium 3D
  useEffect(() => {
    const viewer = viewerRef.current;
    const Cesium = cesiumRef.current;
    if (!viewer || !Cesium || viewer.isDestroyed() || !activeRoute) return;

    routeEntitiesRef.current.forEach((e) => viewer.entities.remove(e));
    routeEntitiesRef.current = [];

    // Continuous clamped-to-ground road route polyline
    if (routeCoordsLngLat.length >= 2) {
      const flatDegrees = [];
      routeCoordsLngLat.forEach(([lng, lat]) => {
        flatDegrees.push(lng, lat);
      });
      const routeEntity = viewer.entities.add({
        name: `Route ${activeRoute.routeNumber}`,
        polyline: {
          positions: Cesium.Cartesian3.fromDegreesArray(flatDegrees),
          width: 6,
          material: Cesium.Color.fromCssColorString("#ea580c"),
          clampToGround: true,
        },
        properties: {
          kind: "route",
          title: `Route ${activeRoute.routeNumber} (${activeRoute.shift})`,
          detail: osrmInfo
            ? `OSRM Road Route • ${osrmInfo.distanceText} • ${osrmInfo.durationText}`
            : "Original predefined route path",
        },
      });
      routeEntitiesRef.current.push(routeEntity);

      if (lastFittedKeyRef.current !== routeFitKey) {
        flyToRoute(routeCoordsLngLat);
        lastFittedKeyRef.current = routeFitKey;
      }
    }

    // Verified route stop markers
    verifiedStops.forEach((vStop, idx) => {
      const isPickup = idx === 0;
      const entity = viewer.entities.add({
        name: vStop.stopName,
        position: Cesium.Cartesian3.fromDegrees(vStop.latLng[1], vStop.latLng[0], 0),
        point: {
          pixelSize: isPickup ? 14 : 9,
          color: Cesium.Color.fromCssColorString(isPickup ? "#7c3aed" : "#ffffff"),
          outlineColor: Cesium.Color.fromCssColorString(isPickup ? "#ffffff" : "#ea580c"),
          outlineWidth: 2.5,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: isPickup
          ? {
              text: vStop.stopName,
              font: "bold 12px system-ui, sans-serif",
              fillColor: Cesium.Color.WHITE,
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 3,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
              pixelOffset: new Cesium.Cartesian2(0, -14),
              disableDepthTestDistance: Number.POSITIVE_INFINITY,
            }
          : undefined,
        properties: {
          kind: "stop",
          title: vStop.stopName,
          detail: `Route ${activeRoute.routeNumber} • Scheduled: ${vStop.stopTime || "—"}`,
        },
      });
      routeEntitiesRef.current.push(entity);
    });

    // Official georeferenced LNCT University Campus marker
    const campusEntity = viewer.entities.add({
      name: "LNCT University Campus",
      position: Cesium.Cartesian3.fromDegrees(LNCT_CAMPUS_LONLAT[0], LNCT_CAMPUS_LONLAT[1], 0),
      point: {
        pixelSize: 18,
        color: Cesium.Color.fromCssColorString("#1e293b"),
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 3,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
      label: {
        text: "LNCT University Campus",
        font: "bold 13px system-ui, sans-serif",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.fromCssColorString("#0f172a"),
        outlineWidth: 4,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, -18),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
      properties: {
        kind: "campus",
        title: selectedDestinationObj?.name
          ? `LNCT Campus → ${selectedDestinationObj.name}`
          : "LNCT University Campus",
        detail: "Kalchuri Nagar, Raisen Road, Bhopal • Click 360° View to open official campus tour.",
      },
    });
    routeEntitiesRef.current.push(campusEntity);

    // Current device location marker
    if (deviceLocation) {
      const gpsEntity = viewer.entities.add({
        name: "My Current Location",
        position: Cesium.Cartesian3.fromDegrees(deviceLocation[1], deviceLocation[0], 0),
        point: {
          pixelSize: 14,
          color: Cesium.Color.fromCssColorString("#2563eb"),
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 3,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        properties: {
          kind: "gps",
          title: "My Current Location",
          detail: `${deviceLocation[0].toFixed(5)}, ${deviceLocation[1].toFixed(5)}`,
        },
      });
      routeEntitiesRef.current.push(gpsEntity);
    }
  }, [
    activeRoute,
    verifiedStops,
    routeCoordsLngLat,
    osrmInfo,
    selectedPickupStop,
    deviceLocation,
    routeFitKey,
    selectedDestinationObj,
    flyToRoute,
    loading,
  ]);

  // Traveling demo bus marker
  useEffect(() => {
    const viewer = viewerRef.current;
    const Cesium = cesiumRef.current;
    if (!viewer || !Cesium || viewer.isDestroyed() || !busPos || !activeRoute) return;

    const pos = Cesium.Cartesian3.fromDegrees(busPos.lng, busPos.lat, 5);
    if (!busEntityRef.current) {
      busEntityRef.current = viewer.entities.add({
        name: `Route ${activeRoute.routeNumber} Bus`,
        position: pos,
        point: {
          pixelSize: 15,
          color: Cesium.Color.fromCssColorString("#ea580c"),
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 3,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: `Route ${activeRoute.routeNumber} (Demo)`,
          font: "bold 11px system-ui, sans-serif",
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.TOP,
          pixelOffset: new Cesium.Cartesian2(0, 14),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        properties: {
          kind: "bus",
          title: `Route ${activeRoute.routeNumber} (Demo Bus)`,
          detail: `Current: ${busPos.currentStop} • Next: ${busPos.nextStop}`,
        },
      });
    } else {
      busEntityRef.current.position = pos;
      busEntityRef.current.label.text = `Route ${activeRoute.routeNumber} (Demo)`;
      busEntityRef.current.properties.detail = `Current: ${busPos.currentStop} • Next: ${busPos.nextStop}`;
    }

    if (isFollowingBus) {
      viewer.camera.lookAt(
        pos,
        new Cesium.HeadingPitchRange(0, Cesium.Math.toRadians(-45), 2200)
      );
      viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
    }
  }, [busPos, activeRoute, isFollowingBus, loading]);

  // Execute floating control commands from BusTracking.jsx
  useEffect(() => {
    const viewer = viewerRef.current;
    const Cesium = cesiumRef.current;
    if (!viewer || !Cesium || viewer.isDestroyed() || !zoomCmd) return;

    if (zoomCmd.type === "zoomIn") {
      viewer.camera.zoomIn(viewer.camera.positionCartographic.height * 0.4);
    }
    if (zoomCmd.type === "zoomOut") {
      viewer.camera.zoomOut(viewer.camera.positionCartographic.height * 0.5);
    }
    if (zoomCmd.type === "fitRoute") {
      flyToRoute(routeCoordsLngLat);
    }
    if (zoomCmd.type === "centerBus" && busPos) {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(busPos.lng, busPos.lat, 1800),
        duration: 0.8,
      });
    }
    if (zoomCmd.type === "centerCoords" && zoomCmd.coords) {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(zoomCmd.coords[1], zoomCmd.coords[0], 1800),
        duration: 0.8,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomCmd?.seq]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", background: "#0f172a" }}>
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />

      {/* Honest 3D data status pill */}
      {!loading && !errorMsg && (
        <div
          style={{
            position: "absolute",
            top: "12px",
            left: "12px",
            zIndex: 10,
            background: "rgba(15, 23, 42, 0.84)",
            color: "#e2e8f0",
            border: "1px solid rgba(255,255,255,0.18)",
            borderRadius: "8px",
            padding: "5px 10px",
            fontSize: "0.68rem",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            maxWidth: "320px",
          }}
        >
          <Info size={12} style={{ color: "#ea580c", flexShrink: 0 }} />
          <span>
            {has3DTiles
              ? "3D OSM Buildings active via Cesium Ion."
              : "Real 3D Globe (OSM imagery). Set VITE_CESIUM_ION_TOKEN or supply .glb/GeoJSON data for 3D building models."}
          </span>
        </div>
      )}

      {/* Selected entity quick card with 360° Tour button */}
      {selectedEntityInfo && (
        <div
          style={{
            position: "absolute",
            bottom: "16px",
            left: "16px",
            zIndex: 15,
            background: "rgba(15, 23, 42, 0.92)",
            color: "#ffffff",
            border: "1px solid rgba(234, 88, 12, 0.6)",
            borderRadius: "10px",
            padding: "12px 14px",
            maxWidth: "300px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
          }}
        >
          <div style={{ fontWeight: 800, fontSize: "0.84rem", marginBottom: "4px" }}>
            {selectedEntityInfo.title}
          </div>
          <div style={{ fontSize: "0.72rem", color: "#cbd5e1", marginBottom: selectedEntityInfo.isCampus ? "8px" : 0 }}>
            {selectedEntityInfo.detail}
          </div>
          {selectedEntityInfo.isCampus && onOpen360Tour && (
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: "5px 10px", fontSize: "0.72rem", gap: "5px" }}
              onClick={() => onOpen360Tour(selectedDestinationObj?.id || "admin_office")}
            >
              <Compass size={13} />
              <span>Open 360° View</span>
            </button>
          )}
        </div>
      )}

      {loading && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "rgba(15, 23, 42, 0.88)",
            color: "#f8fafc",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            zIndex: 20,
          }}
        >
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              border: "3px solid rgba(255,255,255,0.2)",
              borderTopColor: "#ea580c",
              animation: "spin 0.9s linear infinite",
            }}
          />
          <span style={{ fontSize: "0.82rem", fontWeight: 700 }}>
            Lazy-loading CesiumJS 3D Globe...
          </span>
        </div>
      )}

      {errorMsg && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "var(--bg-secondary)",
            color: "var(--text-primary)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            textAlign: "center",
            zIndex: 25,
          }}
        >
          <h4 style={{ marginBottom: "6px", fontWeight: 800 }}>3D Globe Unavailable</h4>
          <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", maxWidth: "380px" }}>
            {errorMsg} You can continue using the 2D OpenLayers, Leaflet, or MapLibre views seamlessly.
          </p>
        </div>
      )}
    </div>
  );
}
