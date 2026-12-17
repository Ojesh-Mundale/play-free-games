import * as THREE from "three";

class Sound3D {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  tone(hz = 440, dur = 0.1, type = "triangle", vol = 0.08, endHz = null) {
    if (this.muted) return;
    try {
      this.ctx ??= new AudioContext();
      this.ctx.resume();
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(hz, now);
      if (endHz) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endHz), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    } catch {}
  }
  coin() {
    this.tone(740, 0.08, "sine", 0.09, 1080);
  }
  hit() {
    this.tone(170, 0.12, "sawtooth", 0.1, 55);
  }
  shoot() {
    this.tone(520, 0.09, "square", 0.07, 140);
  }
  jump() {
    this.tone(260, 0.13, "triangle", 0.08, 520);
  }
  boost() {
    this.tone(210, 0.25, "sawtooth", 0.08, 660);
  }
  horn() {
    this.tone(360, 0.18, "sawtooth", 0.08, 340);
  }
}

export const sfx3d = new Sound3D();

export function stdMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.72,
    metalness: opts.metalness ?? 0.08,
    ...opts,
  });
}

export function buildStylizedCar(bodyColor = "#ef4444", variant = "sport") {
  const group = new THREE.Group();
  const wheels = [];
  const mainMat = stdMat(bodyColor, { roughness: 0.42, metalness: 0.25 });
  const darkMat = stdMat("#111827", { roughness: 0.85 });
  const glassMat = stdMat("#93c5fd", { roughness: 0.15, metalness: 0.35 });
  const rimMat = stdMat("#e2e8f0", { roughness: 0.35, metalness: 0.6 });

  const width = variant === "truck" ? 2.15 : 1.9;
  const length = variant === "truck" ? 4.3 : variant === "hyper" ? 4.2 : 3.9;
  const chassisY = variant === "truck" ? 0.92 : 0.65;

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(width, variant === "truck" ? 0.8 : 0.56, length),
    mainMat,
  );
  chassis.position.y = chassisY;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.84, variant === "truck" ? 0.72 : 0.54, length * 0.52),
    variant === "police" ? stdMat("#f8fafc") : mainMat,
  );
  cabin.position.set(0, chassisY + 0.52, -0.15);
  cabin.castShadow = true;
  group.add(cabin);

  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.86, 0.38, length * 0.44),
    glassMat,
  );
  glass.position.set(0, chassisY + 0.54, -0.12);
  group.add(glass);

  if (variant === "hyper") {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(width * 0.95, 0.1, 0.35), darkMat);
    wing.position.set(0, chassisY + 0.55, -length * 0.46);
    group.add(wing);
  } else if (variant === "police") {
    const barRed = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.16, 0.25),
      new THREE.MeshBasicMaterial({ color: "#ef4444" }),
    );
    barRed.position.set(-0.26, chassisY + 0.86, -0.1);
    const barBlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.16, 0.25),
      new THREE.MeshBasicMaterial({ color: "#3b82f6" }),
    );
    barBlue.position.set(0.26, chassisY + 0.86, -0.1);
    group.add(barRed, barBlue);
  }

  const wRadius = variant === "truck" ? 0.52 : 0.38;
  const wWidth = variant === "truck" ? 0.36 : 0.26;
  const wGeo = new THREE.CylinderGeometry(wRadius, wRadius, wWidth, 14);
  wGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(wRadius * 0.55, wRadius * 0.55, wWidth + 0.02, 10);
  rimGeo.rotateZ(Math.PI / 2);

  for (const [wx, wz] of [
    [-width * 0.48, length * 0.31],
    [width * 0.48, length * 0.31],
    [-width * 0.48, -length * 0.32],
    [width * 0.48, -length * 0.32],
  ]) {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(wGeo, darkMat);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    wg.add(tire, rim);
    wg.position.set(wx, wRadius, wz);
    group.add(wg);
    wheels.push(wg);
  }

  const headMat = new THREE.MeshBasicMaterial({ color: "#fef08a" });
  const tailMat = new THREE.MeshBasicMaterial({ color: "#ef4444" });
  for (const sx of [-width * 0.34, width * 0.34]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), headMat);
    hl.position.set(sx, chassisY + 0.04, length * 0.5 + 0.02);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), tailMat);
    tl.position.set(sx, chassisY + 0.08, -length * 0.5 - 0.02);
    group.add(hl, tl);
  }

  const beam = new THREE.SpotLight("#fef9c3", 3.5, 42, 0.55, 0.5, 1.1);
  beam.position.set(0, chassisY + 0.3, length * 0.48);
  const target = new THREE.Object3D();
  target.position.set(0, 0, 16);
  group.add(target);
  beam.target = target;
  beam.visible = false;
  group.add(beam);

  return { group, wheels, beam };
}

export function buildPineTree(scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24 * scale, 0.34 * scale, 1.9 * scale, 7),
    stdMat("#78350f"),
  );
  trunk.position.y = 0.95 * scale;
  g.add(trunk);

  const leafMat = stdMat("#15803d");
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry((1.65 - i * 0.36) * scale, (2.2 - i * 0.25) * scale, 7),
      leafMat,
    );
    cone.position.y = (2.1 + i * 1.15) * scale;
    cone.castShadow = true;
    g.add(cone);
  }
  return g;
}
