import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Briefcase, Camera, Maximize2, Minimize2, Settings, ShoppingBag, Volume2, VolumeX, X } from "lucide-react";
import { useFullscreen } from "../../utils/fullscreen";
import {
  CHARACTER_HEADGEAR,
  CHARACTER_OUTFITS,
  GRAPHICS_PRESETS,
  LANDMARKS,
  PAINT_SWATCHES,
  SKIN_TONES,
  VEHICLE_ORDER,
  VEHICLES,
  WATER_LEVEL,
  WEATHER_MODES,
} from "./constants";
import { getDistrictAt, getSurfaceHeight, isWaterAt, riverCenterX } from "./math";
import { disposeCachedTextures } from "./textures";
import { desiAudio } from "./audio";
import { loadDesiSave, writeDesiSave } from "./storage";
import {
  animateCharacter,
  buildCharacterMesh,
  buildVehicleMesh,
  disposeMaterialCache,
} from "./worldModels";
import { createRapierPhysics } from "./physicsWorld";
import { createChunkManager } from "./chunkManager";
import { createLivingWorld } from "./livingWorld";
import { createActivitiesManager } from "./activities";
import "./desiStreets.css";

function formatClock(hourFloat) {
  const h24 = ((hourFloat % 24) + 24) % 24;
  const hh = Math.floor(h24);
  const mm = Math.floor((h24 - hh) * 60);
  const ampm = hh >= 12 ? "PM" : "AM";
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${ampm}`;
}

export default function DesiStreets3D({ onExit, onSaveProgress }) {
  const wrapRef = useRef(null);
  const mountRef = useRef(null);
  const minimapRef = useRef(null);
  const worldMapRef = useRef(null);
  const engineRef = useRef(null);
  const joystickRef = useRef({ x: 0, y: 0, active: false });
  const touchBtnsRef = useRef({ jump: false, sprint: false, gas: false, brake: false });
  const knobRef = useRef(null);

  const [save, setSave] = useState(() => loadDesiSave());
  const [loadingMsg, setLoadingMsg] = useState("Loading 3D Indian Open World & Rapier Physics...");
  const [modal, setModal] = useState(null); // null | "pause" | "shop" | "map" | "activities"
  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState({
    district: "Mohalla Neighbourhood",
    speedKmh: 0,
    drivingName: null,
    headlights: false,
    prompt: "",
    weather: "clear",
    clock: "10:30 AM",
    mission: null,
    toast: "",
    swimming: false,
    climbing: false,
    fps: 60,
  });

  const updateSave = (updater) => {
    setSave((prev) => {
      const next = typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
      writeDesiSave(next);
      return next;
    });
  };

  useEffect(() => {
    let disposed = false;
    let rafId = 0;

    async function boot() {
      const container = mountRef.current;
      if (!container) return;

      const initSave = loadDesiSave();
      const preset = GRAPHICS_PRESETS[initSave.graphics] || GRAPHICS_PRESETS.medium;

      // Scene & Camera
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#7dd3fc");
      scene.fog = new THREE.Fog("#7dd3fc", 65, 195);

      const camera = new THREE.PerspectiveCamera(
        62,
        container.clientWidth / Math.max(1, container.clientHeight),
        0.2,
        360,
      );

      const renderer = new THREE.WebGLRenderer({ antialias: initSave.graphics !== "low", powerPreference: "high-performance" });
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatio));
      renderer.shadowMap.enabled = preset.shadows;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      // Lights
      const hemiLight = new THREE.HemisphereLight("#e0f2fe", "#4d7c0f", 0.85);
      scene.add(hemiLight);
      const sunLight = new THREE.DirectionalLight("#fffbeb", 1.35);
      sunLight.position.set(45, 70, 35);
      sunLight.castShadow = preset.shadows;
      sunLight.shadow.mapSize.set(preset.shadowSize, preset.shadowSize);
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 200;
      const d = 65;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      scene.add(sunLight);

      // Stylized Water Plane (River + Southern Ocean)
      const waterMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(900, 900),
        new THREE.MeshStandardMaterial({
          color: "#0ea5e9",
          roughness: 0.2,
          metalness: 0.1,
          transparent: true,
          opacity: 0.82,
        }),
      );
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.position.y = WATER_LEVEL;
      scene.add(waterMesh);

      // Rapier Physics World
      const physics = await createRapierPhysics();
      if (disposed) {
        physics.dispose();
        renderer.dispose();
        return;
      }

      const chunkMgr = createChunkManager(scene, physics);
      const livingWorld = createLivingWorld(scene, sunLight, hemiLight, waterMesh);
      const activities = createActivitiesManager(scene);

      // Player Mesh
      let playerChar = buildCharacterMesh({
        outfit: initSave.outfit,
        headgear: initSave.headgear,
        skinTone: initSave.skinTone,
      });
      scene.add(playerChar.group);

      const startPos = initSave.playerPos || [0, 1.8, 12];
      physics.teleportPlayer(startPos[0], Math.max(startPos[1], getSurfaceHeight(startPos[0], startPos[2]) + 1.2), startPos[2]);

      // Spawn 9 Drivable Vehicles across the Neighbourhood & Landmarks (Auto right beside spawn!)
      const initialVehicles = [
        { id: "v-auto", type: "auto", x: 3.2, z: 12, yaw: 0 },
        { id: "v-scooter", type: "scooter", x: -4.2, z: 16, yaw: 0.6 },
        { id: "v-bike", type: "bicycle", x: 4.5, z: 22, yaw: -0.5 },
        { id: "v-car", type: "car", x: -5, z: 4, yaw: Math.PI },
        { id: "v-moto", type: "motorcycle", x: 46, z: -16, yaw: 1.2 },
        { id: "v-suv", type: "suv", x: -78, z: -18, yaw: 0.3 },
        { id: "v-bus", type: "bus", x: 14, z: -124, yaw: Math.PI / 2 },
        { id: "v-truck", type: "truck", x: -122, z: 80, yaw: 0.2 },
        { id: "v-tractor", type: "tractor", x: 242, z: 10, yaw: -0.4 },
      ];

      const worldVehicles = initialVehicles.map((iv) => {
        const col = initSave.vehicleColors?.[iv.type];
        const meshObj = buildVehicleMesh(iv.type, col);
        const sy = getSurfaceHeight(iv.x, iv.z);
        meshObj.group.position.set(iv.x, sy, iv.z);
        meshObj.group.rotation.y = iv.yaw;
        scene.add(meshObj.group);
        const body = physics.createVehicleBody(iv.id, iv.x, sy + 0.78, iv.z, VEHICLES[iv.type].radius);
        return {
          ...iv,
          cfg: VEHICLES[iv.type],
          meshObj,
          body,
          yaw: iv.yaw,
          speed: 0,
          headlights: false,
          pitch: 0,
        };
      });

      const collectedSet = new Set(initSave.collectedIds || []);
      const discoveredSet = new Set(initSave.discoveredPlaces || ["neighborhood"]);
      chunkMgr.update(startPos[0], startPos[2], preset, collectedSet);

      // Runtime State
      let camYaw = initSave.playerYaw ?? Math.PI;
      let camPitch = 0.28;
      let vy = 0;
      let drivingVeh = null;
      let timeOfDay = initSave.timeOfDay ?? 10.5;
      let toastTimer = 0;
      let toastMsg = "";
      let saveTimer = 0;
      let hudTimer = 0;
      let paused = false;
      let activeGraphics = initSave.graphics || "medium";
      let rupeesLive = initSave.rupees ?? 250;

      const keys = {};
      const showToast = (msg) => {
        toastMsg = msg;
        toastTimer = 2.8;
      };

      const enterVehicleObj = (veh, labelPrefix = "Driving") => {
        drivingVeh = veh;
        veh.speed = 0;
        physics.setPlayerColliderEnabled(false);
        showToast(`🚗 ${labelPrefix} ${veh.cfg.name}! Use W/A/S/D or Arrows to drive`);
        desiAudio.horn(veh.cfg.hornHz);
        if (document.activeElement && document.activeElement !== document.body) {
          document.activeElement.blur?.();
        }
      };

      const stopTrafficNearPlayer = () => {
        if (drivingVeh) return;
        const pt = physics.playerBody.translation();
        const tv = livingWorld.hailTraffic(pt, 28);
        if (tv) {
          showToast(`✋ Stopped ${VEHICLES[tv.type].name}! Press F or Click to Drive`);
        } else {
          showToast("No traffic vehicle nearby right now—look along main roads!");
        }
      };

      const toggleVehicle = () => {
        if (drivingVeh) {
          // Exit safely beside vehicle and re-enable player collider
          const exitX = drivingVeh.meshObj.group.position.x + Math.cos(drivingVeh.yaw) * 2.4;
          const exitZ = drivingVeh.meshObj.group.position.z - Math.sin(drivingVeh.yaw) * 2.4;
          const exitY = getSurfaceHeight(exitX, exitZ) + 1.2;
          drivingVeh.speed = 0;
          drivingVeh = null;
          playerChar.group.visible = true;
          physics.teleportPlayer(exitX, exitY, exitZ);
          physics.setPlayerColliderEnabled(true);
          vy = 0;
          showToast("Exited vehicle");
          return;
        }
        const pt = physics.playerBody.translation();
        let bestParked = null;
        let bestParkedD = 5.6;
        for (const v of worldVehicles) {
          const vp = v.meshObj.group.position;
          const d = Math.hypot(vp.x - pt.x, vp.z - pt.z);
          if (d < bestParkedD) {
            bestParkedD = d;
            bestParked = v;
          }
        }

        let bestTraffic = null;
        let bestTrafficD = 6.6;
        for (const tv of livingWorld.getTraffic()) {
          const d = Math.hypot(tv.getX() - pt.x, tv.getZ() - pt.z);
          if (d < bestTrafficD) {
            bestTrafficD = d;
            bestTraffic = tv;
          }
        }

        if (bestTraffic && (!bestParked || bestTrafficD < bestParkedD)) {
          const claimed = livingWorld.claimTrafficVehicle(bestTraffic);
          if (claimed) {
            const cfg = VEHICLES[claimed.type];
            const sy = getSurfaceHeight(claimed.x, claimed.z);
            const body = physics.createVehicleBody(claimed.id, claimed.x, sy + 0.78, claimed.z, cfg.radius);
            const newVeh = {
              id: claimed.id,
              type: claimed.type,
              x: claimed.x,
              z: claimed.z,
              yaw: claimed.yaw,
              cfg,
              meshObj: claimed.meshObj,
              body,
              speed: 0,
              headlights: false,
              pitch: 0,
            };
            worldVehicles.push(newVeh);
            enterVehicleObj(newVeh, "Stopped & Driving");
            return;
          }
        }

        if (bestParked) {
          enterVehicleObj(bestParked, "Driving");
        } else {
          const hailed = livingWorld.hailTraffic(pt, 26);
          if (hailed) {
            showToast(`✋ Stopping ${VEHICLES[hailed.type].name}! Walk closer & press F to enter`);
          } else {
            showToast("Walk close to any vehicle (green/yellow dot on minimap) & press F");
          }
        }
      };

      const takePhoto = () => {
        desiAudio.photo();
        rupeesLive += 40;
        showToast("📸 Snapshot saved! +₹40");
        updateSave((prev) => ({
          ...prev,
          rupees: rupeesLive,
          photosTaken: (prev.photosTaken || 0) + 1,
        }));
      };

      // Keyboard & Pointer Camera Controls
      const onKeyDown = (e) => {
        const k = e.key.toLowerCase();
        keys[k] = true;
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
          e.preventDefault();
        }
        if (e.repeat) return;
        if (k === "f" || e.code === "KeyF") toggleVehicle();
        else if (k === "g" || e.code === "KeyG") stopTrafficNearPlayer();
        else if ((k === "h" || e.code === "KeyH") && drivingVeh) desiAudio.horn(drivingVeh.cfg.hornHz);
        else if ((k === "l" || e.code === "KeyL") && drivingVeh) {
          drivingVeh.headlights = !drivingVeh.headlights;
          drivingVeh.meshObj.beam.visible = drivingVeh.headlights;
        } else if (k === "m" || e.code === "KeyM") setModal((m) => (m === "map" ? null : "map"));
        else if (k === "c" || e.code === "KeyC") setModal((m) => (m === "shop" ? null : "shop"));
        else if (k === "p" || e.code === "KeyP") takePhoto();
        else if (k === "escape") setModal((m) => (m ? null : "pause"));
      };
      const onKeyUp = (e) => {
        keys[e.key.toLowerCase()] = false;
      };

      let draggingCam = false;
      let lastCamX = 0;
      let lastCamY = 0;
      const onPointerDown = (e) => {
        if (e.target !== renderer.domElement) return;
        draggingCam = true;
        lastCamX = e.clientX;
        lastCamY = e.clientY;
      };
      const onPointerMove = (e) => {
        if (!draggingCam) return;
        const dx = e.clientX - lastCamX;
        const dy = e.clientY - lastCamY;
        lastCamX = e.clientX;
        lastCamY = e.clientY;
        camYaw -= dx * 0.006;
        camPitch = Math.max(0.05, Math.min(1.05, camPitch + dy * 0.0045));
      };
      const onPointerUp = () => {
        draggingCam = false;
      };

      const onResize = () => {
        if (!container) return;
        camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
      };

      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
      window.addEventListener("pointerdown", onPointerDown);
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("resize", onResize);

      // Expose controller methods to React HUD
      engineRef.current = {
        setPaused: (v) => {
          paused = v;
        },
        toggleVehicle,
        stopTraffic: stopTrafficNearPlayer,
        takePhoto,
        horn: () => drivingVeh && desiAudio.horn(drivingVeh.cfg.hornHz),
        toggleLights: () => {
          if (!drivingVeh) return;
          drivingVeh.headlights = !drivingVeh.headlights;
          drivingVeh.meshObj.beam.visible = drivingVeh.headlights;
        },
        setTimeOfDay: (h) => {
          timeOfDay = h;
        },
        setWeather: (w) => livingWorld.setWeather(w),
        setGraphics: (level) => {
          activeGraphics = level;
          const p = GRAPHICS_PRESETS[level] || GRAPHICS_PRESETS.medium;
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, p.pixelRatio));
          renderer.shadowMap.enabled = p.shadows;
          sunLight.castShadow = p.shadows;
          const t = physics.playerBody.translation();
          chunkMgr.reloadAll(t.x, t.z, p, collectedSet);
          updateSave({ graphics: level });
        },
        applyCharacterLook: (nextSave) => {
          const oldPos = playerChar.group.position.clone();
          const oldRot = playerChar.group.rotation.y;
          scene.remove(playerChar.group);
          playerChar = buildCharacterMesh({
            outfit: nextSave.outfit,
            headgear: nextSave.headgear,
            skinTone: nextSave.skinTone,
          });
          playerChar.group.position.copy(oldPos);
          playerChar.group.rotation.y = oldRot;
          playerChar.group.visible = !drivingVeh;
          scene.add(playerChar.group);
        },
        spawnOrPaintVehicle: (type, color) => {
          const existing = worldVehicles.find((v) => v.type === type);
          const pt = physics.playerBody.translation();
          const spawnX = pt.x + Math.sin(camYaw) * 3.5;
          const spawnZ = pt.z + Math.cos(camYaw) * 3.5;
          const spawnY = getSurfaceHeight(spawnX, spawnZ);
          if (existing) {
            scene.remove(existing.meshObj.group);
            existing.meshObj = buildVehicleMesh(type, color);
            existing.meshObj.group.position.set(spawnX, spawnY, spawnZ);
            existing.meshObj.group.rotation.y = existing.yaw;
            scene.add(existing.meshObj.group);
            existing.body.rb.setTranslation({ x: spawnX, y: spawnY + 0.78, z: spawnZ }, true);
            existing.body.rb.setNextKinematicTranslation({ x: spawnX, y: spawnY + 0.78, z: spawnZ });
            existing.speed = 0;
            showToast(`Summoned ${existing.cfg.name}!`);
          }
        },
        startActivity: (kind) => {
          if (kind === "delivery") activities.startDelivery();
          else if (kind === "passenger") activities.startPassenger();
          else if (kind === "race") activities.startRace();
          else activities.cancelMission();
        },
        resetPosition: () => {
          if (drivingVeh) toggleVehicle();
          physics.teleportPlayer(0, 2.0, 12);
          vy = 0;
          showToast("Returned to Mohalla Homes");
        },
        getPlayerCoords: () => {
          const t = physics.playerBody.translation();
          return { x: t.x, z: t.z, yaw: camYaw };
        },
        addRupees: (amt) => {
          rupeesLive += amt;
        },
        getRupees: () => rupeesLive,
      };

      setLoadingMsg("");

      // Main 60 FPS Loop
      let prevTime = performance.now();
      let elapsed = 0;
      let frames = 0;
      let fpsTimer = 0;
      let currentFps = 60;

      const drawMinimap = (px, pz, yaw, mission) => {
        const cv = minimapRef.current;
        if (!cv) return;
        const mctx = cv.getContext("2d");
        const S = cv.width;
        const R = S / 2;
        mctx.clearRect(0, 0, S, S);
        mctx.save();
        mctx.beginPath();
        mctx.arc(R, R, R - 2, 0, Math.PI * 2);
        mctx.clip();

        mctx.fillStyle = "#4ade80";
        mctx.fillRect(0, 0, S, S);

        const scale = 0.65;
        const toMap = (wx, wz) => [R + (wx - px) * scale, R + (wz - pz) * scale];

        // River
        mctx.strokeStyle = "#0ea5e9";
        mctx.lineWidth = 14;
        mctx.beginPath();
        for (let wz = pz - 130; wz <= pz + 130; wz += 20) {
          const [mx, my] = toMap(riverCenterX(wz), wz);
          if (wz === pz - 130) mctx.moveTo(mx, my);
          else mctx.lineTo(mx, my);
        }
        mctx.stroke();

        // Ocean beach
        const [, oceanY] = toMap(0, 190);
        if (oceanY < S) {
          mctx.fillStyle = "#0284c7";
          mctx.fillRect(0, oceanY, S, S - oceanY);
        }

        // Main roads
        mctx.strokeStyle = "#334155";
        mctx.lineWidth = 6;
        const [rx0, rz0] = toMap(0, -180);
        const [rx1, rz1] = toMap(0, 190);
        mctx.beginPath();
        mctx.moveTo(rx0, rz0);
        mctx.lineTo(rx1, rz1);
        mctx.stroke();

        const [hx0, hz0] = toMap(-180, 0);
        const [hx1, hz1] = toMap(290, 0);
        mctx.beginPath();
        mctx.moveTo(hx0, hz0);
        mctx.lineTo(hx1, hz1);
        mctx.stroke();

        // Vehicles dots (parked/player = yellow, live traffic = orange)
        for (const v of worldVehicles) {
          const [vx, vz] = toMap(v.meshObj.group.position.x, v.meshObj.group.position.z);
          mctx.fillStyle = "#facc15";
          mctx.beginPath();
          mctx.arc(vx, vz, 3, 0, Math.PI * 2);
          mctx.fill();
        }
        for (const tv of livingWorld.getTraffic()) {
          const [vx, vz] = toMap(tv.getX(), tv.getZ());
          mctx.fillStyle = tv.stoppedByPlayer ? "#22c55e" : "#fb923c";
          mctx.beginPath();
          mctx.arc(vx, vz, 2.7, 0, Math.PI * 2);
          mctx.fill();
        }

        // Landmarks
        for (const lm of LANDMARKS) {
          const [lx, lz] = toMap(lm.x, lm.z);
          mctx.fillStyle = lm.color;
          mctx.beginPath();
          mctx.arc(lx, lz, 4, 0, Math.PI * 2);
          mctx.fill();
        }

        // Active mission beacon
        if (mission) {
          const [tx, tz] = toMap(mission.targetX, mission.targetZ);
          mctx.strokeStyle = "#ef4444";
          mctx.lineWidth = 2.5;
          mctx.beginPath();
          mctx.arc(tx, tz, 6, 0, Math.PI * 2);
          mctx.stroke();
        }

        // Player arrow at center
        mctx.translate(R, R);
        mctx.rotate(-yaw);
        mctx.fillStyle = "#ffffff";
        mctx.strokeStyle = "#25221f";
        mctx.lineWidth = 2;
        mctx.beginPath();
        mctx.moveTo(0, -7);
        mctx.lineTo(5, 6);
        mctx.lineTo(-5, 6);
        mctx.closePath();
        mctx.fill();
        mctx.stroke();
        mctx.restore();
      };

      const tick = (now) => {
        if (disposed) return;
        rafId = requestAnimationFrame(tick);
        const dt = Math.min(0.035, Math.max(0.004, (now - prevTime) / 1000));
        prevTime = now;

        frames++;
        fpsTimer += dt;
        if (fpsTimer >= 0.5) {
          currentFps = Math.round(frames / fpsTimer);
          frames = 0;
          fpsTimer = 0;
        }

        if (paused) return;
        elapsed += dt;
        timeOfDay = (timeOfDay + dt * 0.05) % 24;

        // Gather input (Keyboard + Mobile Joystick)
        const jx = joystickRef.current.active ? joystickRef.current.x : 0;
        const jy = joystickRef.current.active ? joystickRef.current.y : 0;
        const fwdInput = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - jy + (touchBtnsRef.current.gas ? 1 : 0) - (touchBtnsRef.current.brake ? 1 : 0);
        const sideInput = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + jx;
        const jumpInput = Boolean(keys[" "] || touchBtnsRef.current.jump);
        const sprintInput = Boolean(keys.shift || touchBtnsRef.current.sprint);

        let swimming = false;
        let climbing = false;
        let playerYawDisplay = camYaw;

        if (drivingVeh) {
          const v = drivingVeh;
          const cfg = v.cfg;
          const gas = Math.max(-1, Math.min(1, fwdInput));
          const steer = Math.max(-1, Math.min(1, sideInput));
          const braking = Boolean(keys[" "] || touchBtnsRef.current.brake);

          if (braking && v.speed > 1) {
            v.speed = Math.max(0, v.speed - cfg.brake * dt);
          } else if (Math.abs(gas) > 0.05) {
            v.speed += gas * cfg.accel * dt;
          } else {
            v.speed *= Math.pow(0.25, dt);
          }
          v.speed = Math.max(-cfg.maxSpeed * 0.45, Math.min(cfg.maxSpeed, v.speed));

          const turnFactor = Math.min(1, (Math.abs(v.speed) + 0.65) / 3.5);
          const dirSign = v.speed >= -0.2 ? 1 : -1;
          v.yaw -= steer * cfg.turnSpeed * turnFactor * dirSign * dt;

          const vx = Math.sin(v.yaw) * v.speed;
          const vz = Math.cos(v.yaw) * v.speed;
          const nt = physics.moveVehicle(v.body, vx * dt, vz * dt, getSurfaceHeight);
          v.meshObj.group.position.set(nt.x, nt.y, nt.z);
          v.meshObj.group.rotation.y = v.yaw;
          // Suspension bounce / pitch feel
          const targetPitch = -gas * 0.035;
          v.pitch += (targetPitch - v.pitch) * Math.min(1, 10 * dt);
          v.meshObj.group.rotation.x = v.pitch;
          v.meshObj.group.rotation.z = steer * Math.min(1, Math.abs(v.speed) / 14) * 0.04;

          for (const w of v.meshObj.wheels) {
            w.rotation.x += v.speed * dt * 1.9;
          }

          // Smooth chase-cam alignment behind driving vehicle when not dragging camera
          if (!draggingCam && Math.abs(v.speed) > 1.0) {
            const desiredFollowYaw = v.yaw + Math.PI;
            let yawDiff = desiredFollowYaw - camYaw;
            while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
            while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
            camYaw += yawDiff * Math.min(1, 2.8 * dt);
          }

          physics.teleportPlayer(nt.x, nt.y + 1.2, nt.z);
          const isOpenVeh = ["auto", "scooter", "bicycle", "motorcycle", "tractor"].includes(v.type);
          if (isOpenVeh) {
            playerChar.group.visible = true;
            const seatOffsetY = v.type === "auto" ? 0.16 : v.type === "tractor" ? 0.62 : 0.36;
            const seatFwd = v.type === "auto" ? -0.15 : -0.18;
            playerChar.group.position.set(
              nt.x + Math.sin(v.yaw) * seatFwd,
              nt.y + seatOffsetY,
              nt.z + Math.cos(v.yaw) * seatFwd,
            );
            playerChar.group.rotation.y = v.yaw;
            animateCharacter(playerChar, v.type === "bicycle" ? "walk" : "idle", elapsed, Math.abs(v.speed) > 1 ? 0.5 : 0);
          } else {
            playerChar.group.visible = false;
          }
          playerYawDisplay = v.yaw;
        } else {
          playerChar.group.visible = true;
          const pt = physics.playerBody.translation();

          // Check ladder climb
          const nearLadder = chunkMgr.ladders.find(
            (ld) => Math.hypot(ld.x - pt.x, ld.z - pt.z) < 1.55 && pt.y <= ld.maxY + 0.4,
          );
          if (nearLadder && (fwdInput > 0.2 || jumpInput)) {
            climbing = true;
            vy = 5.4;
          }

          const moveLen = Math.hypot(sideInput, fwdInput);
          const normF = moveLen > 1 ? fwdInput / moveLen : fwdInput;
          const normS = moveLen > 1 ? sideInput / moveLen : sideInput;

          const sinY = Math.sin(camYaw);
          const cosY = Math.cos(camYaw);
          const worldMoveX = -sinY * normF + cosY * normS;
          const worldMoveZ = -cosY * normF - sinY * normS;

          swimming = isWaterAt(pt.x, pt.z) && pt.y < WATER_LEVEL + 0.6;
          const baseSpeed = swimming ? 5.2 : sprintInput ? 11.4 : 6.8;

          if (!climbing) {
            vy -= (swimming ? 7.5 : 23.0) * dt;
            if (swimming && pt.y < WATER_LEVEL - 0.35) {
              vy = Math.max(vy, 3.2);
            }
          }

          const stepRes = physics.movePlayer(
            worldMoveX * baseSpeed * dt,
            vy * dt,
            worldMoveZ * baseSpeed * dt,
          );
          if (stepRes.grounded && vy < 0) vy = -1.2;
          if (jumpInput && (stepRes.grounded || swimming)) {
            vy = swimming ? 5.0 : 9.4;
            desiAudio.jump();
          }

          const np = stepRes.pos;
          const surfY = getSurfaceHeight(np.x, np.z);
          if (np.y < surfY + 0.4) {
            physics.teleportPlayer(np.x, surfY + 0.85, np.z);
            vy = 0;
          }

          const finalP = physics.playerBody.translation();
          playerChar.group.position.set(finalP.x, finalP.y - 0.8, finalP.z);

          if (Math.hypot(worldMoveX, worldMoveZ) > 0.08) {
            const targetYaw = Math.atan2(worldMoveX, worldMoveZ);
            let diff = targetYaw - playerChar.group.rotation.y;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            playerChar.group.rotation.y += diff * Math.min(1, 14 * dt);
          }
          playerYawDisplay = playerChar.group.rotation.y;

          const charMode = climbing
            ? "climb"
            : swimming
              ? "swim"
              : !stepRes.grounded
                ? "jump"
                : sprintInput
                  ? "run"
                  : "walk";
          animateCharacter(playerChar, charMode, elapsed, Math.min(1, moveLen));
        }

        physics.step(dt);

        // Update Chunks & Collectibles
        const pTrans = physics.playerBody.translation();
        const curPreset = GRAPHICS_PRESETS[activeGraphics] || GRAPHICS_PRESETS.medium;
        chunkMgr.update(pTrans.x, pTrans.z, curPreset, collectedSet);

        for (const c of chunkMgr.collectibles) {
          if (c.collected) continue;
          c.mesh.rotation.y += dt * 2.5;
          if (Math.hypot(c.x - pTrans.x, c.z - pTrans.z) < 2.2 && Math.abs(c.y - pTrans.y) < 2.4) {
            c.collected = true;
            c.mesh.visible = false;
            collectedSet.add(c.id);
            rupeesLive += c.value;
            desiAudio.coin();
            showToast(c.kind === "treasure" ? `💎 Hidden Treasure! +₹${c.value}` : `🪙 +₹${c.value}`);
            updateSave((prev) => ({
              ...prev,
              rupees: rupeesLive,
              collectedIds: [...collectedSet],
            }));
          }
        }

        // Check landmark discovery rewards
        for (const lm of LANDMARKS) {
          if (!discoveredSet.has(lm.id) && Math.hypot(lm.x - pTrans.x, lm.z - pTrans.z) < 20) {
            discoveredSet.add(lm.id);
            rupeesLive += 75;
            desiAudio.success();
            showToast(`🗺️ Discovered ${lm.name}! +₹75`);
            updateSave((prev) => ({
              ...prev,
              rupees: rupeesLive,
              discoveredPlaces: [...discoveredSet],
            }));
          }
        }

        const district = getDistrictAt(pTrans.x, pTrans.z);
        const envState = livingWorld.update(dt, elapsed, pTrans, timeOfDay, district);

        // Auto vehicle headlights at night
        for (const v of worldVehicles) {
          if (v !== drivingVeh) {
            v.meshObj.beam.visible = envState.isNight;
          }
        }

        const mission = activities.update(dt, pTrans, (reward, title) => {
          rupeesLive += reward;
          showToast(`✅ ${title} Complete! +₹${reward}`);
          updateSave((prev) => ({
            ...prev,
            rupees: rupeesLive,
            missionsDone: (prev.missionsDone || 0) + 1,
          }));
          onSaveProgress?.(rupeesLive);
        });

        // Smooth Third-Person Camera
        const camDist = drivingVeh ? 9.2 : 6.4;
        const targetY = pTrans.y + (drivingVeh ? 1.5 : 1.1);
        const desiredCamX = pTrans.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist;
        const desiredCamY = Math.max(getSurfaceHeight(pTrans.x, pTrans.z) + 1.0, targetY + Math.sin(camPitch) * camDist);
        const desiredCamZ = pTrans.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist;
        camera.position.lerp(new THREE.Vector3(desiredCamX, desiredCamY, desiredCamZ), Math.min(1, 10 * dt));
        camera.lookAt(pTrans.x, targetY, pTrans.z);

        renderer.render(scene, camera);

        // Nearest vehicle / traffic prompt
        let prompt = "";
        let promptAction = "vehicle";
        if (drivingVeh) {
          prompt = `Press F or Click to Exit ${drivingVeh.cfg.name}`;
        } else {
          let nearAny = null;
          let nearD = 5.6;
          for (const v of worldVehicles) {
            const vp = v.meshObj.group.position;
            const d = Math.hypot(vp.x - pTrans.x, vp.z - pTrans.z);
            if (d < nearD) {
              nearD = d;
              nearAny = { name: v.cfg.name, isTraffic: false };
            }
          }
          for (const tv of livingWorld.getTraffic()) {
            const d = Math.hypot(tv.getX() - pTrans.x, tv.getZ() - pTrans.z);
            if (d < Math.max(nearD, 6.6)) {
              if (!nearAny || d < nearD) {
                nearD = d;
                nearAny = { name: VEHICLES[tv.type].name, isTraffic: true, curSpeed: tv.curSpeed };
              }
            }
          }

          if (nearAny) {
            prompt = nearAny.isTraffic
              ? `🚗 Press F or Click to ${nearAny.curSpeed > 1 ? "Stop & " : ""}Drive ${nearAny.name}`
              : `🚗 Press F or Click to Drive ${nearAny.name}`;
          } else {
            // Check slightly farther approaching traffic for G-hail prompt
            let hailTarget = null;
            let hailD = 24;
            for (const tv of livingWorld.getTraffic()) {
              const d = Math.hypot(tv.getX() - pTrans.x, tv.getZ() - pTrans.z);
              if (d < hailD) {
                hailD = d;
                hailTarget = tv;
              }
            }
            if (hailTarget) {
              prompt = `✋ Press G or Click to Stop Approaching ${VEHICLES[hailTarget.type].name}`;
              promptAction = "stop";
            } else if (chunkMgr.ladders.some((ld) => Math.hypot(ld.x - pTrans.x, ld.z - pTrans.z) < 1.8)) {
              prompt = "Hold W / Space to Climb Ladder to Rooftop";
              promptAction = "";
            }
          }
        }

        if (toastTimer > 0) toastTimer = Math.max(0, toastTimer - dt);

        // Periodic local save
        saveTimer += dt;
        if (saveTimer > 4.0) {
          saveTimer = 0;
          updateSave((prev) => ({
            ...prev,
            rupees: rupeesLive,
            playerPos: [Number(pTrans.x.toFixed(2)), Number(pTrans.y.toFixed(2)), Number(pTrans.z.toFixed(2))],
            playerYaw: Number(camYaw.toFixed(2)),
            timeOfDay: Number(timeOfDay.toFixed(2)),
          }));
        }

        // Throttled HUD sync
        hudTimer += dt;
        if (hudTimer > 0.1) {
          hudTimer = 0;
          drawMinimap(pTrans.x, pTrans.z, camYaw, mission);
          setHud({
            district,
            speedKmh: drivingVeh ? Math.round(Math.abs(drivingVeh.speed) * 3.6) : 0,
            drivingName: drivingVeh ? drivingVeh.cfg.name : null,
            headlights: Boolean(drivingVeh?.headlights),
            prompt,
            promptAction,
            weather: envState.weather,
            clock: formatClock(timeOfDay),
            mission,
            toast: toastTimer > 0 ? toastMsg : "",
            swimming,
            climbing,
            fps: currentFps,
          });
        }
      };

      rafId = requestAnimationFrame(tick);

      return () => {
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("resize", onResize);
        physics.dispose();
        renderer.dispose();
        disposeCachedTextures();
        disposeMaterialCache();
      };
    }

    let cleanupFn = null;
    boot().then((fn) => {
      cleanupFn = fn;
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      cleanupFn?.();
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setPaused(Boolean(modal));
  }, [modal]);

  // Draw expandable world map canvas when map modal opens
  useEffect(() => {
    if (modal !== "map") return;
    const cv = worldMapRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const W = cv.width;
    const H = cv.height;
    ctx.fillStyle = "#4ade80";
    ctx.fillRect(0, 0, W, H);

    const toW = (x, z) => [W / 2 + x * 0.85, H / 2 + z * 0.85];

    // Mountain zone
    ctx.fillStyle = "#65a30d";
    ctx.fillRect(0, 0, W, H / 2 - 140);
    // Ocean zone
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(0, H / 2 + 165, W, H);
    // River
    ctx.strokeStyle = "#0ea5e9";
    ctx.lineWidth = 14;
    ctx.beginPath();
    for (let z = -260; z <= 260; z += 20) {
      const [mx, my] = toW(riverCenterX(z), z);
      if (z === -260) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    }
    ctx.stroke();

    // Roads
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(...toW(0, -180));
    ctx.lineTo(...toW(0, 190));
    ctx.moveTo(...toW(-180, 0));
    ctx.lineTo(...toW(280, 0));
    ctx.moveTo(...toW(-130, -64));
    ctx.lineTo(...toW(130, -64));
    ctx.moveTo(...toW(120, -185));
    ctx.lineTo(...toW(120, 185));
    ctx.stroke();

    // Railway
    ctx.strokeStyle = "#78716c";
    ctx.lineWidth = 4;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(...toW(-260, -136));
    ctx.lineTo(...toW(280, -136));
    ctx.stroke();
    ctx.setLineDash([]);

    for (const lm of LANDMARKS) {
      const [lx, lz] = toW(lm.x, lm.z);
      ctx.fillStyle = lm.color;
      ctx.beginPath();
      ctx.arc(lx, lz, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#25221f";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#1e293b";
      ctx.font = "bold 10px Inter, sans-serif";
      ctx.fillText(lm.name, lx + 8, lz + 3);
    }

    const p = engineRef.current?.getPlayerCoords() || { x: 0, z: 12 };
    const [px, pz] = toW(p.x, p.z);
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(px, pz, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [modal]);

  const { isFullscreen, toggleFullscreen } = useFullscreen(wrapRef);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    desiAudio.muted = next;
  };

  const buyOrSpawnVehicle = (type) => {
    const cfg = VEHICLES[type];
    const owned = save.unlockedVehicles.includes(type);
    const liveRupees = engineRef.current?.getRupees() ?? save.rupees;
    if (owned) {
      engineRef.current?.spawnOrPaintVehicle(type, save.vehicleColors?.[type] || cfg.defaultColor);
      setModal(null);
      return;
    }
    if (liveRupees >= cfg.price) {
      engineRef.current?.addRupees(-cfg.price);
      updateSave((prev) => ({
        ...prev,
        rupees: liveRupees - cfg.price,
        unlockedVehicles: [...prev.unlockedVehicles, type],
      }));
      engineRef.current?.spawnOrPaintVehicle(type, cfg.defaultColor);
      desiAudio.success();
    }
  };

  const paintVehicle = (type, color) => {
    const nextColors = { ...(save.vehicleColors || {}), [type]: color };
    updateSave({ vehicleColors: nextColors });
    engineRef.current?.spawnOrPaintVehicle(type, color);
  };

  // Virtual joystick pointer handlers
  const handleJoyMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.4;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    joystickRef.current = { x: dx / maxR, y: dy / maxR, active: true };
    if (knobRef.current) {
      knobRef.current.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    }
  };

  const handleJoyEnd = () => {
    joystickRef.current = { x: 0, y: 0, active: false };
    if (knobRef.current) knobRef.current.style.transform = "translate(-50%, -50%)";
  };

  return (
    <div ref={wrapRef} className="ds-overlay" role="dialog" aria-label="Desi Streets 3D">
      <div ref={mountRef} className="ds-canvas" />

      {loadingMsg && (
        <div className="ds-modal-backdrop">
          <div className="ds-modal" style={{ textAlign: "center", maxWidth: 420 }}>
            <h2 style={{ margin: "0 0 8px" }}>Desi Streets 3D</h2>
            <p style={{ margin: 0 }}>{loadingMsg}</p>
          </div>
        </div>
      )}

      <div className="ds-hud-top">
        <div className="ds-hud-group">
          <button type="button" className="ds-btn is-coral" aria-label="Exit game" onClick={onExit}>
            <X size={16} strokeWidth={2.4} aria-hidden="true" />
            <span>Exit</span>
          </button>
          <span className="ds-pill is-rupee">₹ {(engineRef.current?.getRupees() ?? save.rupees).toLocaleString()}</span>
          <span className="ds-pill is-mint">{hud.district}</span>
          <span className="ds-pill is-sky">
            {hud.clock} · {hud.weather}
          </span>
        </div>

        <div className="ds-hud-group">
          <button type="button" className="ds-btn is-yellow" onClick={() => setModal("activities")}>
            <Briefcase size={15} strokeWidth={2.2} aria-hidden="true" />
            <span>Jobs</span>
          </button>
          <button type="button" className="ds-btn is-mint" onClick={() => setModal("shop")}>
            <ShoppingBag size={15} strokeWidth={2.2} aria-hidden="true" />
            <span>Shop</span>
          </button>
          <button
            type="button"
            className="ds-btn ds-icon-btn"
            onClick={() => engineRef.current?.takePhoto()}
            title="Take Photo (P)"
            aria-label="Take Photo"
          >
            <Camera size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="ds-btn ds-icon-btn"
            onClick={toggleMute}
            title={muted ? "Unmute Sound" : "Mute Sound"}
            aria-label={muted ? "Unmute Sound" : "Mute Sound"}
          >
            {muted ? <VolumeX size={18} strokeWidth={2.2} aria-hidden="true" /> : <Volume2 size={18} strokeWidth={2.2} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="ds-btn ds-icon-btn is-sky"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            {isFullscreen ? <Minimize2 size={18} strokeWidth={2.2} aria-hidden="true" /> : <Maximize2 size={18} strokeWidth={2.2} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="ds-btn ds-icon-btn"
            onClick={() => setModal("pause")}
            title="Menu & Settings"
            aria-label="Menu & Settings"
          >
            <Settings size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </div>

      {hud.mission && (
        <div className="ds-mission-box">
          <strong>Active Job:</strong>
          <div>{hud.mission.title}</div>
          <small style={{ color: "#ffda57" }}>Reward: ₹{hud.mission.reward}</small>
        </div>
      )}

      {hud.toast && <div className="ds-toast">{hud.toast}</div>}
      {hud.prompt && (
        <button
          type="button"
          className="ds-prompt"
          onClick={() => {
            if (hud.promptAction === "stop") engineRef.current?.stopTraffic();
            else if (hud.promptAction === "vehicle") engineRef.current?.toggleVehicle();
          }}
        >
          {hud.prompt}
        </button>
      )}

      <div className="ds-minimap-wrap">
        <canvas
          ref={minimapRef}
          width={128}
          height={128}
          className="ds-minimap"
          title="Click to open World Map (M)"
          onClick={() => setModal("map")}
        />
        <button type="button" className="ds-btn" style={{ padding: "3px 8px", fontSize: 11 }} onClick={() => setModal("map")}>
          Map (M)
        </button>
      </div>

      {hud.drivingName && (
        <div className="ds-speedo">
          <strong>{hud.speedKmh}</strong>
          <span>km/h · {hud.drivingName}</span>
          <div style={{ display: "flex", gap: 6, marginTop: 6, justifyContent: "center" }}>
            <button type="button" className="ds-btn" style={{ padding: "3px 7px", fontSize: 11 }} onClick={() => engineRef.current?.horn()}>
              Horn (H)
            </button>
            <button
              type="button"
              className={`ds-btn ${hud.headlights ? "is-yellow" : ""}`}
              style={{ padding: "3px 7px", fontSize: 11 }}
              onClick={() => engineRef.current?.toggleLights()}
            >
              Lights (L)
            </button>
          </div>
        </div>
      )}

      <div className="ds-controls-hint">
        WASD: Move/Drive · Drag: Camera · Space: Jump/Brake · Shift: Sprint · F: Enter/Exit Vehicle · G: Stop Traffic · M: Map · C: Shop · P: Photo ({hud.fps} FPS)
      </div>

      {/* Mobile Touch Controls */}
      <div className="ds-mobile-controls">
        <div
          className="ds-joystick"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            handleJoyMove(e);
          }}
          onPointerMove={(e) => joystickRef.current.active && handleJoyMove(e)}
          onPointerUp={handleJoyEnd}
          onPointerCancel={handleJoyEnd}
        >
          <div ref={knobRef} className="ds-joystick-knob" />
        </div>

        <div className="ds-touch-actions">
          <button
            type="button"
            className="ds-touch-btn"
            style={{ background: "#ffda57" }}
            onClick={() => engineRef.current?.toggleVehicle()}
          >
            {hud.drivingName ? "Exit (F)" : "Drive (F)"}
          </button>
          {!hud.drivingName && (
            <button
              type="button"
              className="ds-touch-btn"
              style={{ background: "#fde047" }}
              onClick={() => engineRef.current?.stopTraffic()}
            >
              Stop Car (G)
            </button>
          )}
          {hud.drivingName ? (
            <>
              <button
                type="button"
                className="ds-touch-btn"
                style={{ background: "#a1edcf" }}
                onPointerDown={() => (touchBtnsRef.current.gas = true)}
                onPointerUp={() => (touchBtnsRef.current.gas = false)}
                onPointerCancel={() => (touchBtnsRef.current.gas = false)}
              >
                Gas ▲
              </button>
              <button
                type="button"
                className="ds-touch-btn"
                style={{ background: "#ff786b" }}
                onPointerDown={() => (touchBtnsRef.current.brake = true)}
                onPointerUp={() => (touchBtnsRef.current.brake = false)}
                onPointerCancel={() => (touchBtnsRef.current.brake = false)}
              >
                Brake ▼
              </button>
              <button type="button" className="ds-touch-btn" onClick={() => engineRef.current?.horn()}>
                Horn
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="ds-touch-btn"
                style={{ background: "#a1edcf" }}
                onPointerDown={() => (touchBtnsRef.current.jump = true)}
                onPointerUp={() => (touchBtnsRef.current.jump = false)}
                onPointerCancel={() => (touchBtnsRef.current.jump = false)}
              >
                Jump
              </button>
              <button
                type="button"
                className="ds-touch-btn"
                onPointerDown={() => (touchBtnsRef.current.sprint = true)}
                onPointerUp={() => (touchBtnsRef.current.sprint = false)}
                onPointerCancel={() => (touchBtnsRef.current.sprint = false)}
              >
                Sprint
              </button>
            </>
          )}
        </div>
      </div>

      {/* Expandable World Map Modal */}
      {modal === "map" && (
        <div className="ds-modal-backdrop" onClick={() => setModal(null)}>
          <div className="ds-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0 }}>Desi Streets 3D – World Map</h2>
              <button type="button" className="ds-btn" onClick={() => setModal(null)}>Close</button>
            </div>
            <p style={{ fontSize: 13, margin: "6px 0 10px" }}>
              Discovered {save.discoveredPlaces.length}/{LANDMARKS.length} Landmarks · Collected {save.collectedIds.length} Coins/Treasures · Photos {save.photosTaken}
            </p>
            <canvas
              ref={worldMapRef}
              width={640}
              height={420}
              style={{ width: "100%", borderRadius: 10, border: "2px solid #25221f" }}
            />
          </div>
        </div>
      )}

      {/* Shop & Customization Modal */}
      {modal === "shop" && (
        <div className="ds-modal-backdrop" onClick={() => setModal(null)}>
          <div className="ds-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0 }}>Vehicle Garage &amp; Character Style</h2>
              <button type="button" className="ds-btn" onClick={() => setModal(null)}>Close</button>
            </div>
            <p style={{ margin: "6px 0" }}>
              Balance: <strong>₹ {(engineRef.current?.getRupees() ?? save.rupees).toLocaleString()}</strong>
            </p>

            <h3 style={{ margin: "12px 0 4px" }}>Character Outfit &amp; Headgear</h3>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              {CHARACTER_OUTFITS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={`ds-btn ${save.outfit === o.id ? "is-yellow" : ""}`}
                  onClick={() => {
                    const next = { ...save, outfit: o.id };
                    updateSave(next);
                    engineRef.current?.applyCharacterLook(next);
                  }}
                >
                  {o.name}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              {CHARACTER_HEADGEAR.map((hg) => (
                <button
                  key={hg.id}
                  type="button"
                  className={`ds-btn ${save.headgear === hg.id ? "is-mint" : ""}`}
                  onClick={() => {
                    const next = { ...save, headgear: hg.id };
                    updateSave(next);
                    engineRef.current?.applyCharacterLook(next);
                  }}
                >
                  {hg.name}
                </button>
              ))}
              {SKIN_TONES.map((st) => (
                <button
                  key={st}
                  type="button"
                  className="ds-btn"
                  style={{ background: st, width: 28, height: 28, padding: 0 }}
                  aria-label="Skin tone"
                  onClick={() => {
                    const next = { ...save, skinTone: st };
                    updateSave(next);
                    engineRef.current?.applyCharacterLook(next);
                  }}
                />
              ))}
            </div>

            <h3 style={{ margin: "14px 0 4px" }}>9 Vehicles (Buy, Paint &amp; Summon)</h3>
            <div className="ds-grid">
              {VEHICLE_ORDER.map((id) => {
                const v = VEHICLES[id];
                const owned = save.unlockedVehicles.includes(id);
                const liveRupees = engineRef.current?.getRupees() ?? save.rupees;
                return (
                  <div key={id} className="ds-card">
                    <strong>{v.name}</strong>
                    <small>Top Speed: {Math.round(v.maxSpeed * 3.6)} km/h</small>
                    <button
                      type="button"
                      className={`ds-btn ${owned ? "is-mint" : "is-yellow"}`}
                      disabled={!owned && liveRupees < v.price}
                      onClick={() => buyOrSpawnVehicle(id)}
                    >
                      {owned ? "Summon Nearby" : `Buy ₹${v.price}`}
                    </button>
                    {owned && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                        {PAINT_SWATCHES.slice(0, 5).map((sw) => (
                          <button
                            key={sw}
                            type="button"
                            style={{
                              width: 18,
                              height: 18,
                              borderRadius: "50%",
                              background: sw,
                              border: "1.5px solid #25221f",
                              cursor: "pointer",
                            }}
                            onClick={() => paintVehicle(id, sw)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Optional Activities Modal */}
      {modal === "activities" && (
        <div className="ds-modal-backdrop" onClick={() => setModal(null)}>
          <div className="ds-modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0 }}>Optional Street Activities</h2>
              <button type="button" className="ds-btn" onClick={() => setModal(null)}>Close</button>
            </div>
            <p style={{ fontSize: 13 }}>Free roam is always active—start a quick job anytime to earn ₹!</p>
            <div className="ds-grid">
              <div className="ds-card">
                <strong>🍛 Deliver Food</strong>
                <small>Deliver Spice Dhaba food across town (+₹120)</small>
                <button
                  type="button"
                  className="ds-btn is-yellow"
                  onClick={() => {
                    engineRef.current?.startActivity("delivery");
                    setModal(null);
                  }}
                >
                  Start Delivery
                </button>
              </div>
              <div className="ds-card">
                <strong>🛺 Drive Passenger</strong>
                <small>Pick up &amp; drop a city passenger (+₹150)</small>
                <button
                  type="button"
                  className="ds-btn is-mint"
                  onClick={() => {
                    engineRef.current?.startActivity("passenger");
                    setModal(null);
                  }}
                >
                  Accept Ride
                </button>
              </div>
              <div className="ds-card">
                <strong>🏁 Checkpoint Race</strong>
                <small>Hit 5 street &amp; flyover checkpoints (+₹220)</small>
                <button
                  type="button"
                  className="ds-btn is-yellow"
                  onClick={() => {
                    engineRef.current?.startActivity("race");
                    setModal(null);
                  }}
                >
                  Start Race
                </button>
              </div>
              {hud.mission && (
                <div className="ds-card">
                  <strong>Cancel Active Job</strong>
                  <button
                    type="button"
                    className="ds-btn is-coral"
                    onClick={() => {
                      engineRef.current?.startActivity("cancel");
                      setModal(null);
                    }}
                  >
                    Cancel Job
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Pause & Graphics Settings Modal */}
      {modal === "pause" && (
        <div className="ds-modal-backdrop" onClick={() => setModal(null)}>
          <div className="ds-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>Game Paused &amp; Settings</h2>
            <h4 style={{ margin: "10px 0 6px" }}>Graphics Quality</h4>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
              {Object.entries(GRAPHICS_PRESETS).map(([k, p]) => (
                <button
                  key={k}
                  type="button"
                  className={`ds-btn ${save.graphics === k ? "is-yellow" : ""}`}
                  onClick={() => engineRef.current?.setGraphics(k)}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <h4 style={{ margin: "10px 0 6px" }}>Time of Day &amp; Weather</h4>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
              <button type="button" className="ds-btn" onClick={() => engineRef.current?.setTimeOfDay(6.2)}>Sunrise</button>
              <button type="button" className="ds-btn" onClick={() => engineRef.current?.setTimeOfDay(12.5)}>Noon</button>
              <button type="button" className="ds-btn" onClick={() => engineRef.current?.setTimeOfDay(18.1)}>Sunset</button>
              <button type="button" className="ds-btn" onClick={() => engineRef.current?.setTimeOfDay(22.5)}>Night</button>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
              {WEATHER_MODES.map((w) => (
                <button key={w} type="button" className="ds-btn is-mint" onClick={() => engineRef.current?.setWeather(w)}>
                  {w}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="ds-btn is-yellow" onClick={() => setModal(null)}>
                Resume World
              </button>
              <button
                type="button"
                className="ds-btn"
                onClick={() => {
                  engineRef.current?.resetPosition();
                  setModal(null);
                }}
              >
                Reset to Mohalla
              </button>
              <button type="button" className="ds-btn is-coral" onClick={onExit}>
                Exit to PlayFree
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
