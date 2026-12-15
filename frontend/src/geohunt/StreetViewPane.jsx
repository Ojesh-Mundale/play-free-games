import React, { useEffect, useRef, useState } from "react";
import {
  GOOGLE_MAPS_API_KEY,
  ENABLE_MAPS_JS_API,
  buildStreetViewEmbedUrl,
  loadGoogleMapsJs,
} from "./config";

function OfflinePanoramaFallback({ location, viewNonce }) {
  const [yaw, setYaw] = useState(location?.heading || 0);
  const dragging = useRef(false);
  const lastX = useRef(0);

  useEffect(() => {
    setYaw(location?.heading || 0);
  }, [location?.id, viewNonce]);

  return (
    <div
      className="gh-pano-fallback"
      onPointerDown={(e) => {
        dragging.current = true;
        lastX.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!dragging.current) return;
        const dx = e.clientX - lastX.current;
        lastX.current = e.clientX;
        setYaw((y) => (y - dx * 0.4 + 360) % 360);
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
      onPointerLeave={() => {
        dragging.current = false;
      }}
    >
      <div
        className="gh-pano-horizon"
        style={{ backgroundPositionX: `${-yaw * 3}px` }}
      />
      <div className="gh-pano-notice">
        <span className="gh-pill">PREVIEW MODE · NO API KEY</span>
        <h3>Google Maps Embed API Key Not Set</h3>
        <p>
          Add <code>VITE_GOOGLE_MAPS_API_KEY</code> to <code>.env</code> and
          rebuild/restart to display live 360° Google Street View here. Drag to
          pan compass ({Math.round(yaw)}°).
        </p>
      </div>
    </div>
  );
}

export default function StreetViewPane({ location, viewNonce = 0 }) {
  const jsContainerRef = useRef(null);
  const [jsFailed, setJsFailed] = useState(false);

  const useJsPano = ENABLE_MAPS_JS_API && GOOGLE_MAPS_API_KEY && !jsFailed;

  useEffect(() => {
    if (!useJsPano || !location || !jsContainerRef.current) return;
    let cancelled = false;

    loadGoogleMapsJs()
      .then((maps) => {
        if (cancelled || !jsContainerRef.current) return;
        new maps.StreetViewPanorama(jsContainerRef.current, {
          position: { lat: location.lat, lng: location.lng },
          pov: { heading: location.heading || 0, pitch: 0 },
          zoom: 1,
          addressControl: false,
          showRoadLabels: false,
          linksControl: true,
          panControl: true,
          zoomControl: true,
          enableCloseButton: false,
        });
      })
      .catch(() => {
        if (!cancelled) setJsFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [useJsPano, location?.id, viewNonce]);

  if (!location) return null;

  if (!GOOGLE_MAPS_API_KEY) {
    return <OfflinePanoramaFallback location={location} viewNonce={viewNonce} />;
  }

  if (useJsPano) {
    return (
      <div className="gh-pano-frame-wrap">
        <div ref={jsContainerRef} className="gh-pano-js" />
      </div>
    );
  }

  const embedUrl = buildStreetViewEmbedUrl(location, GOOGLE_MAPS_API_KEY);
  return (
    <div className="gh-pano-frame-wrap">
      <iframe
        key={`${location.id}-${viewNonce}`}
        title="GeoHunt Street View Panorama"
        className="gh-pano-iframe"
        src={embedUrl}
        allowFullScreen
        loading="eager"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  );
}
