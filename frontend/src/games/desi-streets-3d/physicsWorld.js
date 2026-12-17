import { getSurfaceHeight } from "./math";

export async function createRapierPhysics() {
  const mod = await import("@dimforge/rapier3d-compat");
  const RAPIER = mod.default || mod;
  await RAPIER.init();

  const world = new RAPIER.World({ x: 0.0, y: -22.0, z: 0.0 });
  const charController = world.createCharacterController(0.08);
  charController.setMaxSlopeClimbAngle((52 * Math.PI) / 180);
  charController.setMinSlopeSlideAngle((62 * Math.PI) / 180);
  charController.enableAutostep(0.55, 0.32, true);
  charController.enableSnapToGround(0.35);

  const vehController = world.createCharacterController(0.12);
  vehController.setMaxSlopeClimbAngle((60 * Math.PI) / 180);
  vehController.setMinSlopeSlideAngle((70 * Math.PI) / 180);
  vehController.enableAutostep(0.8, 0.45, true);

  // Player kinematic body + capsule collider
  const playerBody = world.createRigidBody(
    RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 2.0, 12),
  );
  const playerCollider = world.createCollider(
    RAPIER.ColliderDesc.capsule(0.45, 0.34),
    playerBody,
  );

  // Static collider registry per chunk key
  const chunkColliders = new Map();

  function addStaticBox(chunkKey, cx, cy, cz, hx, hy, hz) {
    if (!chunkColliders.has(chunkKey)) chunkColliders.set(chunkKey, []);
    const desc = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(cx, cy, cz);
    const col = world.createCollider(desc);
    chunkColliders.get(chunkKey).push(col);
    return col;
  }

  function addStaticHeightfield(chunkKey, cx, cz, size, segs) {
    if (!chunkColliders.has(chunkKey)) chunkColliders.set(chunkKey, []);
    const rows = segs + 1;
    const cols = segs + 1;
    const heights = new Float32Array(rows * cols);
    const startX = cx * size;
    const startZ = cz * size;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Rapier heightfield indexes column-major (c * rows + r)
        const wx = startX + (r / segs) * size;
        const wz = startZ + (c / segs) * size;
        heights[c * rows + r] = getSurfaceHeight(wx, wz);
      }
    }
    const desc = RAPIER.ColliderDesc.heightfield(
      segs,
      segs,
      heights,
      { x: size, y: 1.0, z: size },
    ).setTranslation(startX + size / 2, 0, startZ + size / 2);
    const col = world.createCollider(desc);
    chunkColliders.get(chunkKey).push(col);
    return col;
  }

  function unloadChunkColliders(chunkKey) {
    const list = chunkColliders.get(chunkKey);
    if (!list) return;
    for (const col of list) {
      try {
        world.removeCollider(col, true);
      } catch {}
    }
    chunkColliders.delete(chunkKey);
  }

  // Vehicle kinematic bodies + colliders (smooth controller-driven physics without terrain-seam snagging)
  const vehicleBodies = new Map();
  function createVehicleBody(id, x, y, z, radius = 1.4) {
    if (vehicleBodies.has(id)) return vehicleBodies.get(id);
    const rb = world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y, z),
    );
    const col = world.createCollider(
      RAPIER.ColliderDesc.cylinder(0.55, radius).setRestitution(0.0).setFriction(0.0),
      rb,
    );
    const rec = { rb, col };
    vehicleBodies.set(id, rec);
    return rec;
  }

  function moveVehicle(rec, dx, dz, surfaceHeightFn) {
    vehController.computeColliderMovement(rec.col, { x: dx, y: 0.08, z: dz });
    const corr = vehController.computedMovement();
    const t = rec.rb.translation();
    const nx = Math.max(-295, Math.min(335, t.x + corr.x));
    const nz = Math.max(-195, Math.min(215, t.z + corr.z));
    const surfY = surfaceHeightFn(nx, nz);
    const ny = surfY + 0.78;
    rec.rb.setNextKinematicTranslation({ x: nx, y: ny, z: nz });
    return { x: nx, y: surfY, z: nz };
  }

  function setPlayerColliderEnabled(enabled) {
    try {
      playerCollider.setEnabled(Boolean(enabled));
    } catch {}
  }

  function movePlayer(dx, dy, dz) {
    charController.computeColliderMovement(playerCollider, { x: dx, y: dy, z: dz });
    const corr = charController.computedMovement();
    const t = playerBody.translation();
    const nx = t.x + corr.x;
    const ny = t.y + corr.y;
    const nz = t.z + corr.z;
    playerBody.setNextKinematicTranslation({ x: nx, y: ny, z: nz });
    return {
      pos: { x: nx, y: ny, z: nz },
      grounded: charController.computedGrounded(),
    };
  }

  function teleportPlayer(x, y, z) {
    playerBody.setTranslation({ x, y, z }, true);
    playerBody.setNextKinematicTranslation({ x, y, z });
  }

  function step(dt) {
    world.timestep = Math.min(0.033, Math.max(0.008, dt));
    world.step();
  }

  function dispose() {
    try {
      world.free();
    } catch {}
  }

  return {
    RAPIER,
    world,
    playerBody,
    playerCollider,
    addStaticBox,
    addStaticHeightfield,
    unloadChunkColliders,
    createVehicleBody,
    moveVehicle,
    setPlayerColliderEnabled,
    movePlayer,
    teleportPlayer,
    step,
    dispose,
  };
}
