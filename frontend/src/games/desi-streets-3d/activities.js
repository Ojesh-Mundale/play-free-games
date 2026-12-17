import * as THREE from "three";
import { stdMat } from "./worldModels";
import { desiAudio } from "./audio";

export function createActivitiesManager(scene) {
  let activeMission = null; // { type, title, targetX, targetZ, reward, step }
  const beaconMat = new THREE.MeshBasicMaterial({
    color: "#22c55e",
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
  });
  const beaconRing = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 5.5, 16, 1, true), beaconMat);
  beaconRing.visible = false;
  scene.add(beaconRing);

  const DELIVERY_TARGETS = [
    { name: "Mohalla Homes", x: -12, z: 22 },
    { name: "Lotus Park", x: -54, z: 22 },
    { name: "Metro Mall", x: -84, z: -20 },
    { name: "Desi Station", x: 0, z: -130 },
  ];

  const RACE_POINTS = [
    { x: 0, z: -40 },
    { x: 60, z: -64 },
    { x: 120, z: -20 },
    { x: 120, z: 40 },
    { x: 40, z: 0 },
  ];

  function startDelivery() {
    const dest = DELIVERY_TARGETS[Math.floor(Math.random() * DELIVERY_TARGETS.length)];
    activeMission = {
      type: "delivery",
      title: `Deliver Spicy Food to ${dest.name}`,
      targetX: dest.x,
      targetZ: dest.z,
      reward: 120,
      step: 0,
    };
    beaconMat.color.set("#f97316");
    beaconRing.visible = true;
    beaconRing.position.set(dest.x, 2.8, dest.z);
    return activeMission;
  }

  function startPassenger() {
    const dest = DELIVERY_TARGETS[Math.floor(Math.random() * DELIVERY_TARGETS.length)];
    activeMission = {
      type: "passenger",
      title: `Drive Passenger to ${dest.name}`,
      targetX: dest.x,
      targetZ: dest.z,
      reward: 150,
      step: 0,
    };
    beaconMat.color.set("#38bdf8");
    beaconRing.visible = true;
    beaconRing.position.set(dest.x, 2.8, dest.z);
    return activeMission;
  }

  function startRace() {
    activeMission = {
      type: "race",
      title: `Checkpoint Race (1/${RACE_POINTS.length})`,
      targetX: RACE_POINTS[0].x,
      targetZ: RACE_POINTS[0].z,
      reward: 220,
      step: 0,
    };
    beaconMat.color.set("#facc15");
    beaconRing.visible = true;
    beaconRing.position.set(RACE_POINTS[0].x, 2.8, RACE_POINTS[0].z);
    return activeMission;
  }

  function cancelMission() {
    activeMission = null;
    beaconRing.visible = false;
  }

  function update(dt, playerPos, onComplete) {
    if (!activeMission) return null;
    beaconRing.rotation.y += dt * 1.8;
    const dist = Math.hypot(playerPos.x - activeMission.targetX, playerPos.z - activeMission.targetZ);
    if (dist < 4.5) {
      if (activeMission.type === "race" && activeMission.step + 1 < RACE_POINTS.length) {
        activeMission.step += 1;
        const np = RACE_POINTS[activeMission.step];
        activeMission.targetX = np.x;
        activeMission.targetZ = np.z;
        activeMission.title = `Checkpoint Race (${activeMission.step + 1}/${RACE_POINTS.length})`;
        beaconRing.position.set(np.x, 2.8, np.z);
        desiAudio.coin();
      } else {
        const reward = activeMission.reward;
        const title = activeMission.title;
        cancelMission();
        desiAudio.success();
        onComplete?.(reward, title);
      }
    }
    return activeMission;
  }

  return {
    startDelivery,
    startPassenger,
    startRace,
    cancelMission,
    update,
    getActiveMission: () => activeMission,
  };
}
