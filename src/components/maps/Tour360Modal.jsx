import React, { useState } from "react";
import { Compass, ExternalLink, X, ArrowLeft } from "lucide-react";

export default function Tour360Modal({
  isOpen,
  onClose,
  locationName = "LNCT University Campus",
  tourUrl = "https://tour.lnct.ac.in/LNCT/",
  note = "",
}) {
  const [iframeLoaded, setIframeLoaded] = useState(false);

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1300,
        background: "rgba(15, 23, 42, 0.82)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={onClose}
    >
      <div
        className="glass-panel"
        style={{
          width: "100%",
          maxWidth: "1040px",
          height: "85vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          background: "var(--bg-secondary)",
          borderRadius: "14px",
          border: "1px solid var(--border-color)",
          boxShadow: "0 20px 50px rgba(0,0,0,0.45)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div
          style={{
            padding: "14px 18px",
            borderBottom: "1px solid var(--border-color)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: "6px 10px", fontSize: "0.75rem", gap: "4px" }}
              onClick={onClose}
            >
              <ArrowLeft size={14} />
              <span>Back to Map</span>
            </button>
            <div>
              <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 800, display: "flex", alignItems: "center", gap: "6px" }}>
                <Compass size={16} style={{ color: "var(--primary-color)" }} />
                <span>360° Tour — {locationName}</span>
              </h3>
              {note && (
                <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "2px" }}>
                  {note}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <a
              href={tourUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
              style={{ padding: "6px 12px", fontSize: "0.75rem", gap: "5px", textDecoration: "none" }}
            >
              <ExternalLink size={14} />
              <span>Open Official Tour</span>
            </a>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: "6px 8px" }}
              onClick={onClose}
              aria-label="Close 360 tour"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Helpful frame notice */}
        <div
          style={{
            padding: "8px 16px",
            background: "var(--bg-primary)",
            fontSize: "0.74rem",
            color: "var(--text-secondary)",
            borderBottom: "1px solid var(--border-color)",
          }}
        >
          Official LNCT University virtual tour preview. If your browser blocks embedded frames, click{" "}
          <strong>Open Official Tour</strong> above to launch it directly in a new tab.
        </div>

        {/* Responsive lazy iframe container */}
        <div style={{ position: "relative", flex: 1, background: "#0f172a" }}>
          {!iframeLoaded && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                color: "#e2e8f0",
                fontSize: "0.85rem",
                gap: "10px",
                pointerEvents: "none",
              }}
            >
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "50%",
                  border: "3px solid rgba(255,255,255,0.2)",
                  borderTopColor: "#ea580c",
                  animation: "spin 0.9s linear infinite",
                }}
              />
              <span>Loading official LNCT 360° virtual tour...</span>
            </div>
          )}
          <iframe
            src={tourUrl}
            title={`LNCT 360 Virtual Tour — ${locationName}`}
            width="100%"
            height="100%"
            loading="lazy"
            onLoad={() => setIframeLoaded(true)}
            style={{ border: "none", display: "block" }}
            sandbox="allow-scripts allow-same-origin allow-popups allow-fullscreen"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
}
