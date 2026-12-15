import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  GOOGLE_MAPS_API_KEY,
  ENABLE_MAPS_JS_API,
  getCityMeta,
  loadGoogleMapsJs,
} from "./config";

function makePinIcon(bg, label = "", size = 28) {
  return L.divIcon({
    className: "gh-leaflet-pin-wrap",
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
    html: `<div class="gh-map-pin" style="background:${bg};width:${size}px;height:${size}px">${label}</div>`,
  });
}

const OPPONENT_COLORS = ["#82bfff", "#d4c0ff", "#ffc5a8", "#ff9ec4", "#ffd166"];

export default function GuessMapPane({
  cityScope,
  phase, // "playing" | "reveal"
  mode,
  guess, // { lat, lng } | null
  actual, // { lat, lng, name, locality } | null
  multiplayerGuesses = [], // [{ playerId, nickname, lat, lng, score, distanceMeters }]
  currentPlayerId = null,
  expanded = false,
  onSelectCoords,
  disabled = false,
}) {
  const containerRef = useRef(null);
  const leafletMapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const googleMapRef = useRef(null);
  const googleOverlaysRef = useRef([]);
  const [useGoogleJs, setUseGoogleJs] = useState(
    Boolean(ENABLE_MAPS_JS_API && GOOGLE_MAPS_API_KEY),
  );
  const [tileError, setTileError] = useState(false);

  const cityMeta = getCityMeta(cityScope);

  // Initialize Leaflet map (default zero-billing interactive map)
  useEffect(() => {
    if (useGoogleJs || !containerRef.current) return;
    if (leafletMapRef.current) return;

    const map = L.map(containerRef.current, {
      center: cityMeta.center,
      zoom: cityMeta.zoom,
      minZoom: 10,
      maxZoom: 18,
      zoomControl: true,
      attributionControl: true,
    });

    const osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    });
    osm.on("tileerror", () => setTileError(true));
    osm.addTo(map);

    const group = L.layerGroup().addTo(map);
    leafletMapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      leafletMapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [useGoogleJs]);

  // Recenter when cityScope changes during playing start
  useEffect(() => {
    if (useGoogleJs) return;
    const map = leafletMapRef.current;
    if (!map || phase !== "playing" || guess) return;
    map.setView(cityMeta.center, cityMeta.zoom, { animate: false });
  }, [cityScope, phase, useGoogleJs]);

  // Handle click to drop pin on Leaflet
  useEffect(() => {
    if (useGoogleJs) return;
    const map = leafletMapRef.current;
    if (!map) return;

    const handleClick = (e) => {
      if (disabled || phase !== "playing") return;
      onSelectCoords?.({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      });
    };
    map.on("click", handleClick);
    return () => {
      map.off("click", handleClick);
    };
  }, [useGoogleJs, disabled, phase, onSelectCoords]);

  // Invalidate Leaflet size on expand/collapse or phase changes
  useEffect(() => {
    if (useGoogleJs) return;
    const map = leafletMapRef.current;
    if (!map) return;
    const t1 = setTimeout(() => map.invalidateSize(), 60);
    const t2 = setTimeout(() => map.invalidateSize(), 280);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [expanded, phase, useGoogleJs]);

  // Render pins & connecting polyline on Leaflet
  useEffect(() => {
    if (useGoogleJs) return;
    const map = leafletMapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;
    group.clearLayers();

    const boundsPoints = [];

    if (phase === "playing" && guess) {
      L.marker([guess.lat, guess.lng], {
        icon: makePinIcon("#ffda57", "📍", 30),
      }).addTo(group);
    }

    if (phase === "reveal" && actual) {
      L.marker([actual.lat, actual.lng], {
        icon: makePinIcon("#65bf88", "★", 34),
      })
        .bindTooltip(`Actual: ${actual.name}`, { permanent: false, direction: "top" })
        .addTo(group);
      boundsPoints.push([actual.lat, actual.lng]);

      if (multiplayerGuesses.length > 0) {
        multiplayerGuesses.forEach((mg, idx) => {
          if (mg.lat == null || mg.lng == null) return;
          const isMe = mg.playerId === currentPlayerId;
          const color = isMe ? "#ffda57" : OPPONENT_COLORS[idx % OPPONENT_COLORS.length];
          L.marker([mg.lat, mg.lng], {
            icon: makePinIcon(color, isMe ? "📍" : mg.nickname.slice(0, 1).toUpperCase(), isMe ? 30 : 26),
          })
            .bindTooltip(`${mg.nickname} (${mg.score} pts)`, { direction: "top" })
            .addTo(group);

          L.polyline(
            [
              [mg.lat, mg.lng],
              [actual.lat, actual.lng],
            ],
            {
              color: isMe ? "#25221f" : color,
              weight: isMe ? 3 : 2,
              dashArray: "7 6",
              opacity: isMe ? 0.95 : 0.75,
            },
          ).addTo(group);
          boundsPoints.push([mg.lat, mg.lng]);
        });
      } else if (guess) {
        L.marker([guess.lat, guess.lng], {
          icon: makePinIcon("#ffda57", "📍", 30),
        })
          .bindTooltip("Your Guess", { direction: "top" })
          .addTo(group);

        L.polyline(
          [
            [guess.lat, guess.lng],
            [actual.lat, actual.lng],
          ],
          {
            color: "#25221f",
            weight: 3.5,
            dashArray: "8 6",
          },
        ).addTo(group);
        boundsPoints.push([guess.lat, guess.lng]);
      }

      if (boundsPoints.length >= 2) {
        setTimeout(() => {
          if (leafletMapRef.current) {
            leafletMapRef.current.fitBounds(boundsPoints, {
              padding: [36, 36],
              maxZoom: 15,
              animate: true,
            });
          }
        }, 80);
      } else if (boundsPoints.length === 1) {
        map.setView(boundsPoints[0], 14, { animate: true });
      }
    }
  }, [useGoogleJs, phase, guess, actual, multiplayerGuesses, currentPlayerId]);

  // Optional Google Maps JavaScript API mode (ONLY when explicitly enabled by user)
  useEffect(() => {
    if (!useGoogleJs || !containerRef.current) return;
    let cancelled = false;
    let clickListener = null;

    loadGoogleMapsJs()
      .then((maps) => {
        if (cancelled || !containerRef.current) return;
        if (!googleMapRef.current) {
          googleMapRef.current = new maps.Map(containerRef.current, {
            center: { lat: cityMeta.center[0], lng: cityMeta.center[1] },
            zoom: cityMeta.zoom,
            clickableIcons: false,
            streetViewControl: false,
            mapTypeControl: false,
            fullscreenControl: false,
          });
        }
        const gmap = googleMapRef.current;

        clickListener = gmap.addListener("click", (e) => {
          if (disabled || phase !== "playing" || !e.latLng) return;
          onSelectCoords?.({
            lat: Number(e.latLng.lat().toFixed(6)),
            lng: Number(e.latLng.lng().toFixed(6)),
          });
        });

        for (const ov of googleOverlaysRef.current) ov.setMap(null);
        googleOverlaysRef.current = [];

        if (phase === "playing" && guess) {
          googleOverlaysRef.current.push(
            new maps.Marker({ position: guess, map: gmap, label: "G" }),
          );
        }
        if (phase === "reveal" && actual) {
          const bounds = new maps.LatLngBounds();
          const actualPos = { lat: actual.lat, lng: actual.lng };
          bounds.extend(actualPos);
          googleOverlaysRef.current.push(
            new maps.Marker({
              position: actualPos,
              map: gmap,
              title: actual.name,
              label: "✓",
            }),
          );
          const list =
            multiplayerGuesses.length > 0
              ? multiplayerGuesses
              : guess
                ? [{ playerId: "me", nickname: "You", lat: guess.lat, lng: guess.lng }]
                : [];
          for (const g of list) {
            if (g.lat == null || g.lng == null) continue;
            const pos = { lat: g.lat, lng: g.lng };
            bounds.extend(pos);
            googleOverlaysRef.current.push(
              new maps.Marker({ position: pos, map: gmap, title: g.nickname }),
              new maps.Polyline({
                path: [pos, actualPos],
                geodesic: true,
                strokeColor: "#25221f",
                strokeOpacity: 0.9,
                strokeWeight: 3,
                map: gmap,
              }),
            );
          }
          gmap.fitBounds(bounds, 48);
        }
      })
      .catch(() => {
        if (!cancelled) setUseGoogleJs(false);
      });

    return () => {
      cancelled = true;
      clickListener?.remove?.();
    };
  }, [useGoogleJs, cityScope, phase, guess, actual, multiplayerGuesses, disabled]);

  return (
    <div className={`gh-guess-map-shell ${expanded ? "is-expanded" : ""}`}>
      <div ref={containerRef} className="gh-guess-map-canvas" />
      {tileError && !useGoogleJs && (
        <div className="gh-tile-note">
          Map tiles offline — pin placement still works accurately.
        </div>
      )}
    </div>
  );
}
