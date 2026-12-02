import * as THREE from 'three';
import {
  NightAwareMaterials,
  createFootballPitchTexture,
  createGateArchSignTexture,
  createParkingAsphaltTexture,
  createParkingSignTexture,
  createRoadTexture,
  createSchoolSignTexture,
  createThaiFlagTexture,
} from './materials';

function makeGableRoof(
  spanX: number,
  lengthZ: number,
  ridgeHeight: number,
  roofColor: number,
  ridgeColor: number,
  fasciaColor = 0xfef9c3,
): THREE.Group {
  const group = new THREE.Group();

  const shape = new THREE.Shape();
  shape.moveTo(-spanX / 2, 0);
  shape.lineTo(spanX / 2, 0);
  shape.lineTo(0, ridgeHeight);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: lengthZ,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 1,
  });
  extrudeGeo.translate(0, 0, -lengthZ / 2);

  const roofMat = new THREE.MeshStandardMaterial({
    color: roofColor,
    roughness: 0.55,
    metalness: 0.08,
    flatShading: true,
  });
  const roofMesh = new THREE.Mesh(extrudeGeo, roofMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // Ridge cap along Z
  const ridgeGeo = new THREE.BoxGeometry(0.42, 0.28, lengthZ + 0.35);
  const ridgeMat = new THREE.MeshStandardMaterial({
    color: ridgeColor,
    roughness: 0.45,
    metalness: 0.15,
  });
  const ridgeMesh = new THREE.Mesh(ridgeGeo, ridgeMat);
  ridgeMesh.position.y = ridgeHeight + 0.08;
  ridgeMesh.castShadow = true;
  group.add(ridgeMesh);

  // Side eaves fascia trim
  const trimMat = new THREE.MeshStandardMaterial({
    color: fasciaColor,
    roughness: 0.6,
    metalness: 0.05,
  });
  const eaveGeo = new THREE.BoxGeometry(0.18, 0.22, lengthZ + 0.2);
  const leftEave = new THREE.Mesh(eaveGeo, trimMat);
  leftEave.position.set(-spanX / 2, -0.05, 0);
  group.add(leftEave);

  const rightEave = new THREE.Mesh(eaveGeo, trimMat);
  rightEave.position.set(spanX / 2, -0.05, 0);
  group.add(rightEave);

  return group;
}

export function createWoodenBuilding(mats: NightAwareMaterials): THREE.Group {
  const group = new THREE.Group();
  const width = 48;
  const depth = 9.6;

  // Concrete plinth base
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.8, 0.5, depth + 1.2),
    new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 }),
  );
  plinth.position.y = 0.25;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e26,
    roughness: 0.72,
    metalness: 0.02,
  });
  const warmWoodMat = new THREE.MeshStandardMaterial({
    color: 0x9c6644,
    roughness: 0.68,
    metalness: 0.02,
  });
  const wallCreamMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.75,
  });

  // Main 2-story classroom core (recessed behind front corridor)
  const core = new THREE.Mesh(
    new THREE.BoxGeometry(width - 1.2, 6.6, depth - 2.6),
    wallCreamMat,
  );
  core.position.set(0, 3.8, -0.8);
  core.castShadow = true;
  core.receiveShadow = true;
  group.add(core);

  // Horizontal wooden timber band between floor 1 & floor 2
  const floorBand = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.2, 0.35, depth + 0.2),
    darkWoodMat,
  );
  floorBand.position.set(0, 3.7, 0);
  floorBand.castShadow = true;
  group.add(floorBand);

  // Front 1st & 2nd floor veranda decks
  const deckGeo = new THREE.BoxGeometry(width, 0.24, 2.2);
  const deck2 = new THREE.Mesh(deckGeo, warmWoodMat);
  deck2.position.set(0, 3.82, depth / 2 - 1.1);
  deck2.receiveShadow = true;
  group.add(deck2);

  // Veranda wooden columns (13 posts)
  const colGeo = new THREE.BoxGeometry(0.32, 6.8, 0.32);
  for (let i = 0; i < 13; i++) {
    const x = -width / 2 + 1.2 + i * ((width - 2.4) / 12);
    const col = new THREE.Mesh(colGeo, darkWoodMat);
    col.position.set(x, 3.8, depth / 2 - 0.25);
    col.castShadow = true;
    group.add(col);
  }

  // Veranda railings on both floors (with breaks for 2 stairs at x = -14 and x = +14)
  const railHeight = 0.9;
  const railSegments: Array<[number, number]> = [
    [-23.2, -16.2],
    [-11.8, 11.8],
    [16.2, 23.2],
  ];
  for (const [x1, x2] of railSegments) {
    const segLen = x2 - x1;
    const cx = (x1 + x2) / 2;
    for (const baseY of [0.95, 4.25]) {
      const topBar = new THREE.Mesh(
        new THREE.BoxGeometry(segLen, 0.14, 0.14),
        darkWoodMat,
      );
      topBar.position.set(cx, baseY + railHeight * 0.45, depth / 2 - 0.25);
      group.add(topBar);

      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(segLen, railHeight * 0.72, 0.08),
        warmWoodMat,
      );
      panel.position.set(cx, baseY, depth / 2 - 0.25);
      group.add(panel);
    }
  }

  // Two symmetrical front staircases
  for (const stairX of [-14, 14]) {
    const stairGroup = new THREE.Group();
    for (let s = 0; s < 5; s++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.22, 0.45),
        new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.8 }),
      );
      step.position.set(0, 0.15 + s * 0.2, 1.3 - s * 0.36);
      step.castShadow = true;
      step.receiveShadow = true;
      stairGroup.add(step);
    }
    // Handrails
    for (const side of [-2.0, 2.0]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.85, 1.9),
        darkWoodMat,
      );
      rail.position.set(side, 0.75, 0.5);
      rail.rotation.x = 0.35;
      stairGroup.add(rail);
    }
    stairGroup.position.set(stairX, 0, depth / 2 - 0.2);
    group.add(stairGroup);
  }

  // Classroom windows (both floors front & back)
  const winGeo = new THREE.BoxGeometry(1.75, 1.45, 0.12);
  const frameGeo = new THREE.BoxGeometry(1.95, 1.65, 0.08);
  const zFront = depth / 2 - 2.08;
  for (let i = 0; i < 12; i++) {
    const wx = -20.5 + i * 3.72;
    for (let floor = 0; floor < 2; floor++) {
      const wy = floor === 0 ? 2.1 : 5.4;
      const frame = new THREE.Mesh(frameGeo, darkWoodMat);
      frame.position.set(wx, wy, zFront);
      group.add(frame);

      const glass = new THREE.Mesh(
        winGeo,
        mats.windowMats[(i + floor) % mats.windowMats.length],
      );
      glass.position.set(wx, wy, zFront + 0.04);
      group.add(glass);

      // Back windows too
      const backGlass = new THREE.Mesh(
        winGeo,
        mats.windowMats[(i + floor + 1) % mats.windowMats.length],
      );
      backGlass.position.set(wx, wy, -depth / 2 + 0.48);
      group.add(backGlass);
    }
  }

  // Corridor ceiling lights (glow at night)
  for (let i = -3; i <= 3; i++) {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      mats.warmLampBulbMat,
    );
    bulb.position.set(i * 6.5, 3.55, depth / 2 - 1.1);
    group.add(bulb);

    const bulbTop = bulb.clone();
    bulbTop.position.y = 6.9;
    group.add(bulbTop);
  }

  // Purple gable roof oriented along X (rotate Y by 90deg)
  const roof = makeGableRoof(depth + 1.6, width + 1.4, 3.2, 0xa855f7, 0x7e22ce);
  roof.rotation.y = Math.PI / 2;
  roof.position.y = 7.1;
  group.add(roof);

  return group;
}

export function createConcreteBuilding(mats: NightAwareMaterials): THREE.Group {
  const group = new THREE.Group();
  const widthX = 9.6;
  const lengthZ = 32;

  const concreteBaseMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    roughness: 0.72,
    metalness: 0.02,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xfdba74,
    roughness: 0.65,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.5,
  });

  // Plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(widthX + 1.0, 0.5, lengthZ + 1.0),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 }),
  );
  plinth.position.y = 0.25;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // Main 2-story concrete body (corridor facing -X toward center campus)
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(widthX - 2.2, 6.6, lengthZ - 0.8),
    concreteBaseMat,
  );
  body.position.set(0.8, 3.8, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // 2nd floor slab & balcony overhang on -X side
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(widthX, 0.32, lengthZ),
    trimMat,
  );
  slab.position.set(0, 3.7, 0);
  slab.castShadow = true;
  group.add(slab);

  // Balcony pillars on -X side
  const pillarGeo = new THREE.BoxGeometry(0.36, 6.8, 0.36);
  for (let i = 0; i < 9; i++) {
    const z = -lengthZ / 2 + 1.2 + i * ((lengthZ - 2.4) / 8);
    const col = new THREE.Mesh(pillarGeo, railMat);
    col.position.set(-widthX / 2 + 0.25, 3.8, z);
    col.castShadow = true;
    group.add(col);
  }

  // Balcony railings on both floors facing -X
  for (const ry of [1.0, 4.3]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.85, lengthZ - 1.2),
      railMat,
    );
    rail.position.set(-widthX / 2 + 0.25, ry, 0);
    group.add(rail);
  }

  // Windows facing -X (campus side) and +X (outer side)
  const winGeo = new THREE.BoxGeometry(0.12, 1.45, 2.0);
  for (let i = 0; i < 8; i++) {
    const wz = -12.6 + i * 3.6;
    for (let floor = 0; floor < 2; floor++) {
      const wy = floor === 0 ? 2.15 : 5.45;
      const winLeft = new THREE.Mesh(
        winGeo,
        mats.windowMats[(i + floor) % mats.windowMats.length],
      );
      winLeft.position.set(-widthX / 2 + 1.85, wy, wz);
      group.add(winLeft);

      const winRight = new THREE.Mesh(
        winGeo,
        mats.windowMats[(i + floor + 1) % mats.windowMats.length],
      );
      winRight.position.set(widthX / 2 - 0.32, wy, wz);
      group.add(winRight);
    }
  }

  // Corridor bulbs
  for (let i = -2; i <= 2; i++) {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      mats.warmLampBulbMat,
    );
    bulb.position.set(-widthX / 2 + 0.9, 3.45, i * 6);
    group.add(bulb);
  }

  // Bright Orange gabled roof
  const roof = makeGableRoof(widthX + 1.4, lengthZ + 1.4, 3.1, 0xf97316, 0xc2410c);
  roof.position.y = 7.1;
  group.add(roof);

  return group;
}

export function createCanteen(mats: NightAwareMaterials): THREE.Group {
  const group = new THREE.Group();
  const widthX = 9.6;
  const lengthZ = 32;

  // Floor slab
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(widthX + 0.8, 0.45, lengthZ + 0.8),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.78 }),
  );
  floor.position.y = 0.22;
  floor.receiveShadow = true;
  floor.castShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xfff1f2,
    roughness: 0.72,
  });
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0xfbcfe8,
    roughness: 0.6,
  });

  // Back wall (kitchen counter side on -X)
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 4.4, lengthZ - 0.6),
    wallMat,
  );
  backWall.position.set(-widthX / 2 + 0.4, 2.5, 0);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  // Kitchen serving counter inside
  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 1.1, lengthZ - 3),
    new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.55 }),
  );
  counter.position.set(-widthX / 2 + 1.4, 0.95, 0);
  group.add(counter);

  // Open-air columns on +X side
  const colGeo = new THREE.CylinderGeometry(0.22, 0.24, 4.6, 8);
  for (let i = 0; i < 8; i++) {
    const z = -lengthZ / 2 + 1.4 + i * ((lengthZ - 2.8) / 7);
    const col = new THREE.Mesh(colGeo, pillarMat);
    col.position.set(widthX / 2 - 0.45, 2.7, z);
    col.castShadow = true;
    group.add(col);
  }

  // Dining tables & benches inside
  const tableTopMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.5 });
  const benchMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6 });
  for (let i = 0; i < 7; i++) {
    const tz = -11.5 + i * 3.8;
    const table = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 1.2), tableTopMat);
    table.position.set(1.2, 1.05, tz);
    table.castShadow = true;
    group.add(table);

    for (const bz of [-0.85, 0.85]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.12, 0.45), benchMat);
      bench.position.set(1.2, 0.72, tz + bz);
      group.add(bench);
    }
  }

  // Hanging warm pendant lights inside canteen
  for (let i = 0; i < 5; i++) {
    const lz = -10 + i * 5;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 10),
      mats.warmLampBulbMat,
    );
    bulb.position.set(0.5, 4.2, lz);
    group.add(bulb);
  }

  // Bright Coral-Pink gabled roof
  const roof = makeGableRoof(widthX + 1.6, lengthZ + 1.4, 3.0, 0xec4899, 0xbe185d);
  roof.position.y = 4.9;
  group.add(roof);

  return group;
}

export function createDomeBuilding(mats: NightAwareMaterials): THREE.Group {
  const group = new THREE.Group();
  const widthX = 10.5;
  const lengthZ = 21;
  const wallHeight = 3.8;

  // Court floor slab
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(widthX + 1.0, 0.4, lengthZ + 1.0),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 }),
  );
  floor.position.y = 0.2;
  floor.receiveShadow = true;
  floor.castShadow = true;
  group.add(floor);

  // Inner blue-green multipurpose court surface
  const court = new THREE.Mesh(
    new THREE.BoxGeometry(widthX - 1.6, 0.04, lengthZ - 2.0),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.7 }),
  );
  court.position.y = 0.42;
  court.receiveShadow = true;
  group.add(court);

  // Concrete side columns
  const colMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const colGeo = new THREE.BoxGeometry(0.45, wallHeight, 0.45);
  for (let i = 0; i < 6; i++) {
    const z = -lengthZ / 2 + 1.2 + i * ((lengthZ - 2.4) / 5);
    for (const sx of [-widthX / 2 + 0.35, widthX / 2 - 0.35]) {
      const col = new THREE.Mesh(colGeo, colMat);
      col.position.set(sx, 0.4 + wallHeight / 2, z);
      col.castShadow = true;
      group.add(col);
    }
  }

  // Curved silver barrel-vault dome roof (half cylinder along Z)
  const radius = widthX / 2 + 0.45;
  const domeGeo = new THREE.CylinderGeometry(
    radius,
    radius,
    lengthZ + 0.8,
    18,
    1,
    false,
    0,
    Math.PI,
  );
  // Rotate so the arch spans X and extends along Z
  domeGeo.rotateZ(Math.PI / 2);
  domeGeo.rotateY(Math.PI / 2);

  const domeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.32,
    metalness: 0.55,
    side: THREE.DoubleSide,
  });
  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  domeMesh.position.y = 0.4 + wallHeight - 0.4;
  domeMesh.scale.set(1, 0.72, 1);
  domeMesh.castShadow = true;
  domeMesh.receiveShadow = true;
  group.add(domeMesh);

  // Decorative steel arch ribs on top of dome
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.4,
    metalness: 0.6,
  });
  for (let i = 0; i < 6; i++) {
    const rz = -lengthZ / 2 + 0.6 + i * ((lengthZ - 1.2) / 5);
    const ribGeo = new THREE.TorusGeometry(radius + 0.08, 0.14, 6, 18, Math.PI);
    const rib = new THREE.Mesh(ribGeo, ribMat);
    rib.position.set(0, 0.4 + wallHeight - 0.4, rz);
    rib.scale.set(1, 0.72, 1);
    group.add(rib);
  }

  // High-bay overhead dome lights
  for (const lz of [-6, 0, 6]) {
    const lamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.55, 0.22, 10),
      mats.warmLampBulbMat,
    );
    lamp.position.set(0, wallHeight + 2.1, lz);
    group.add(lamp);
  }

  return group;
}

export function createMushroomHouse(mats: NightAwareMaterials): THREE.Group {
  const group = new THREE.Group();
  const widthX = 8.4;
  const lengthZ = 15;

  // Base pad
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(widthX + 0.8, 0.4, lengthZ + 0.8),
    new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.8 }),
  );
  pad.position.y = 0.2;
  pad.receiveShadow = true;
  group.add(pad);

  // Walls
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(widthX, 3.6, lengthZ),
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.75 }),
  );
  wall.position.y = 2.2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  group.add(wall);

  // Front wooden door (+Z)
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 2.3, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 }),
  );
  door.position.set(0, 1.55, lengthZ / 2 + 0.05);
  group.add(door);

  // Glowing side windows
  const winGeo = new THREE.BoxGeometry(0.14, 1.1, 2.0);
  for (const wz of [-4.2, 0, 4.2]) {
    for (const sx of [-widthX / 2 - 0.04, widthX / 2 + 0.04]) {
      const win = new THREE.Mesh(winGeo, mats.windowMats[0]);
      win.position.set(sx, 2.3, wz);
      group.add(win);
    }
  }

  // Sky-blue gabled roof
  const roof = makeGableRoof(widthX + 1.4, lengthZ + 1.2, 2.7, 0x38bdf8, 0x0284c7);
  roof.position.y = 4.0;
  group.add(roof);

  // Cute 3D low-poly mushroom emblem on front gable (+Z)
  const mushroomGroup = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.36, 0.85, 8),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }),
  );
  stem.position.y = 0.42;
  mushroomGroup.add(stem);

  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(0.85, 0.75, 10),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55, flatShading: true }),
  );
  cap.position.y = 0.95;
  mushroomGroup.add(cap);

  // Small white spots on mushroom cap
  const spotMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  for (const [sx, sy, sz] of [
    [-0.3, 0.95, 0.42],
    [0.32, 0.9, 0.38],
    [0, 1.15, 0.25],
  ]) {
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), spotMat);
    spot.position.set(sx, sy, sz);
    mushroomGroup.add(spot);
  }
  mushroomGroup.position.set(0, 4.35, lengthZ / 2 + 0.45);
  group.add(mushroomGroup);

  return group;
}

export function createFlagpole(maxAniso: number): {
  group: THREE.Group;
  flagMesh: THREE.Mesh;
  basePositions: Float32Array;
} {
  const group = new THREE.Group();

  // Tiered circular pedestal
  const tier1 = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.5, 0.45, 20),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }),
  );
  tier1.position.y = 0.22;
  tier1.receiveShadow = true;
  tier1.castShadow = true;
  group.add(tier1);

  const tier2 = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.3, 0.45, 20),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 }),
  );
  tier2.position.y = 0.65;
  tier2.receiveShadow = true;
  tier2.castShadow = true;
  group.add(tier2);

  // Decorative green ring of bushes around pedestal
  const bushMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.8,
    flatShading: true,
  });
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), bushMat);
    bush.position.set(Math.cos(angle) * 2.75, 0.55, Math.sin(angle) * 2.75);
    bush.castShadow = true;
    group.add(bush);
  }

  // Flagpole mast
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.16, 11.8, 12),
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.25,
      metalness: 0.8,
    }),
  );
  pole.position.y = 0.8 + 5.9;
  pole.castShadow = true;
  group.add(pole);

  // Golden finial at top
  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.2,
      metalness: 0.9,
    }),
  );
  finial.position.y = 12.7;
  group.add(finial);

  // Subdivided Thai Flag plane for vertex waving
  const flagGeo = new THREE.PlaneGeometry(3.0, 1.9, 14, 8);
  flagGeo.translate(1.5, 0, 0); // Anchor left edge at x = 0 (pole)
  const basePositions = new Float32Array(flagGeo.attributes.position.array);

  const flagMat = new THREE.MeshStandardMaterial({
    map: createThaiFlagTexture(maxAniso),
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(0.08, 11.4, 0);
  flagMesh.castShadow = true;
  group.add(flagMesh);

  return { group, flagMesh, basePositions };
}

export function createFootballField(maxAniso: number): THREE.Group {
  const group = new THREE.Group();
  const fieldW = 24;
  const fieldD = 16.5;

  // Main grass surface with mown stripes & pitch lines
  const pitchMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(fieldW, fieldD),
    new THREE.MeshStandardMaterial({
      map: createFootballPitchTexture(maxAniso),
      roughness: 0.9,
      metalness: 0.0,
    }),
  );
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.y = 0.03;
  pitchMesh.receiveShadow = true;
  group.add(pitchMesh);

  // 2 Football Goal Posts (left & right ends of pitch)
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.35,
    metalness: 0.4,
  });
  const netMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    transparent: true,
    opacity: 0.45,
    wireframe: true,
  });

  for (const dir of [-1, 1]) {
    const goal = new THREE.Group();
    const postH = 1.65;
    const goalW = 3.8;
    const goalDepth = 1.1;

    const pLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, postH, 8), postMat);
    pLeft.position.set(0, postH / 2, -goalW / 2);
    goal.add(pLeft);

    const pRight = pLeft.clone();
    pRight.position.z = goalW / 2;
    goal.add(pRight);

    const crossbar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, goalW + 0.12, 8),
      postMat,
    );
    crossbar.rotation.x = Math.PI / 2;
    crossbar.position.set(0, postH, 0);
    goal.add(crossbar);

    const netBox = new THREE.Mesh(
      new THREE.BoxGeometry(goalDepth, postH, goalW),
      netMat,
    );
    netBox.position.set(dir * (goalDepth / 2), postH / 2, 0);
    goal.add(netBox);

    goal.position.set(dir * (fieldW / 2 - 1.1), 0.03, 0);
    group.add(goal);
  }

  // Small colorful playground corner on the south-west edge of the field
  const pg = new THREE.Group();
  // Slide
  const slideFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 1.5, 0.8),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.5 }),
  );
  slideFrame.position.set(0, 0.75, 0);
  slideFrame.castShadow = true;
  pg.add(slideFrame);

  const slideChute = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.12, 2.1),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 }),
  );
  slideChute.position.set(0, 0.8, 1.15);
  slideChute.rotation.x = 0.58;
  slideChute.castShadow = true;
  pg.add(slideChute);

  // Colorful swing set
  const swingTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 }),
  );
  swingTop.rotation.z = Math.PI / 2;
  swingTop.position.set(2.8, 1.8, 0.2);
  pg.add(swingTop);

  for (const sx of [1.7, 3.9]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.06, 1.9, 6),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 }),
    );
    leg.position.set(sx, 0.9, 0.2);
    pg.add(leg);
  }
  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.08, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 }),
  );
  seat.position.set(2.8, 0.5, 0.2);
  pg.add(seat);

  pg.position.set(-7.5, 0.03, 6.2);
  group.add(pg);

  return group;
}

export function createFrontEntrance(
  mats: NightAwareMaterials,
  maxAniso: number,
): THREE.Group {
  const group = new THREE.Group();

  // External Asphalt Road running left-to-right at Z = 32.5
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 8.6),
    new THREE.MeshStandardMaterial({
      map: createRoadTexture(maxAniso),
      roughness: 0.85,
    }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.03, 32.8);
  road.receiveShadow = true;
  group.add(road);

  // Zebra crosswalk right in front of the school gate
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
  for (let i = -4; i <= 4; i++) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 4.8), stripeMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(i * 1.35, 0.045, 32.8);
    group.add(stripe);
  }

  // Front Fence along Z = 26 (split for Gate at [-5.2, 5.2] and School Sign at [8.5, 20.5])
  const fencePostMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
  const fenceRailMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
  const wallBaseMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.8 });

  const buildFenceSegment = (xStart: number, xEnd: number) => {
    const len = xEnd - xStart;
    const cx = (xStart + xEnd) / 2;
    const baseWall = new THREE.Mesh(new THREE.BoxGeometry(len, 0.65, 0.45), wallBaseMat);
    baseWall.position.set(cx, 0.32, 26);
    baseWall.castShadow = true;
    baseWall.receiveShadow = true;
    group.add(baseWall);

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.12, 0.16), fenceRailMat);
    topRail.position.set(cx, 1.55, 26);
    group.add(topRail);

    const midRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.14), fenceRailMat);
    midRail.position.set(cx, 1.1, 26);
    group.add(midRail);

    const postCount = Math.max(2, Math.round(len / 4.2) + 1);
    for (let i = 0; i < postCount; i++) {
      const px = xStart + (i / (postCount - 1)) * len;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.9, 0.55), fencePostMat);
      post.position.set(px, 0.95, 26);
      post.castShadow = true;
      group.add(post);

      // Vertical pickets between posts
      if (i < postCount - 1) {
        const nextPx = xStart + ((i + 1) / (postCount - 1)) * len;
        for (let p = 1; p <= 5; p++) {
          const tx = THREE.MathUtils.lerp(px, nextPx, p / 6);
          const picket = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.1), fenceRailMat);
          picket.position.set(tx, 1.1, 26);
          group.add(picket);
        }
      }
    }
  };

  buildFenceSegment(-42, -5.2);
  buildFenceSegment(5.2, 8.2);
  buildFenceSegment(20.6, 42);

  // School Gate ("ประตูโรงเรียน") at X = 0, Z = 26
  const gatePillarsMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.65 });
  const gateCapMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 });
  for (const gx of [-5.2, 5.2]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.6, 1.1), gatePillarsMat);
    pillar.position.set(gx, 1.8, 26);
    pillar.castShadow = true;
    group.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.3, 1.35), gateCapMat);
    cap.position.set(gx, 3.7, 26);
    group.add(cap);

    // Gate pillar globe lamps
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 10, 10),
      mats.warmLampBulbMat,
    );
    globe.position.set(gx, 4.15, 26);
    group.add(globe);
  }

  // Overhead "ประตูโรงเรียน" beam & sign
  const archBeam = new THREE.Mesh(
    new THREE.BoxGeometry(11.0, 0.35, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 }),
  );
  archBeam.position.set(0, 4.25, 26);
  archBeam.castShadow = true;
  group.add(archBeam);

  const gateSign = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.35, 0.24),
    new THREE.MeshStandardMaterial({
      map: createGateArchSignTexture(maxAniso),
      roughness: 0.4,
    }),
  );
  gateSign.position.set(0, 4.75, 26);
  gateSign.castShadow = true;
  group.add(gateSign);

  // Open iron gate leaves swung inward
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.4,
    metalness: 0.7,
  });
  for (const side of [-1, 1]) {
    const leaf = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.0, 0.12), ironMat);
    frame.position.set(side * -1.9, 1.1, 0);
    leaf.add(frame);
    leaf.position.set(side * 4.7, 0, 26);
    leaf.rotation.y = side * 1.15;
    group.add(leaf);
  }

  // Grand School Signboard ("โรงเรียนวัดคลองสวน (พิบูลธรรมขันธ์)") at X = 14.4, Z = 26.2
  const signGroup = new THREE.Group();
  const signWall = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 3.8, 0.9),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }),
  );
  signWall.position.y = 1.9;
  signWall.castShadow = true;
  signWall.receiveShadow = true;
  signGroup.add(signWall);

  // Front sign face with Thai text
  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(11.4, 3.1),
    new THREE.MeshStandardMaterial({
      map: createSchoolSignTexture(maxAniso),
      roughness: 0.35,
    }),
  );
  signFace.position.set(0, 1.95, 0.47);
  signGroup.add(signFace);

  // Back sign face too so readable from inside campus
  const signBack = signFace.clone();
  signBack.rotation.y = Math.PI;
  signBack.position.z = -0.47;
  signGroup.add(signBack);

  // Golden crest medallion on top of signboard
  const crestDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 0.35, 16),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.25,
      metalness: 0.85,
    }),
  );
  crestDisc.rotation.x = Math.PI / 2;
  crestDisc.position.set(0, 4.15, 0);
  crestDisc.castShadow = true;
  signGroup.add(crestDisc);

  // Signboard floodlights (glow warmly at night)
  for (const fx of [-3.5, 3.5]) {
    const lamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.35, 8),
      mats.signSpotMat,
    );
    lamp.position.set(fx, 0.25, 1.0);
    lamp.rotation.x = -0.6;
    signGroup.add(lamp);
  }

  signGroup.position.set(14.4, 0, 26.2);
  group.add(signGroup);

  return group;
}

export function createParkingLot(
  mats: NightAwareMaterials,
  maxAniso: number,
): THREE.Group {
  const group = new THREE.Group();

  // Asphalt pad
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.14, 7.2),
    new THREE.MeshStandardMaterial({
      map: createParkingAsphaltTexture(maxAniso),
      roughness: 0.85,
    }),
  );
  pad.position.y = 0.07;
  pad.receiveShadow = true;
  group.add(pad);

  // Blue "P" signpost
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 3.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.4 }),
  );
  pole.position.set(-6.2, 1.6, -3.0);
  group.add(pole);

  const pSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 1.2, 0.12),
    new THREE.MeshStandardMaterial({
      map: createParkingSignTexture(maxAniso),
      roughness: 0.4,
    }),
  );
  pSign.position.set(-6.2, 3.0, -3.0);
  group.add(pSign);

  // 3 Low-poly Cars (Blue, White, Red matching the map!)
  const carColors = [0x2563eb, 0xf8fafc, 0xef4444];
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.15,
    metalness: 0.3,
  });

  carColors.forEach((col, idx) => {
    const car = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: col,
      roughness: 0.32,
      metalness: 0.25,
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.65, 3.4), bodyMat);
    chassis.position.y = 0.52;
    chassis.castShadow = true;
    car.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 1.8), bodyMat);
    cabin.position.set(0, 1.08, -0.15);
    cabin.castShadow = true;
    car.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, 1.84), glassMat);
    windshield.position.set(0, 1.06, -0.15);
    car.add(windshield);

    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [-0.9, 1.0],
      [0.9, 1.0],
      [-0.9, -1.0],
      [0.9, -1.0],
    ]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.32, wz);
      car.add(w);
    }

    // Headlights (glow slightly at night)
    for (const hx of [-0.55, 0.55]) {
      const hl = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.2, 0.08),
        mats.carHeadlightMat,
      );
      hl.position.set(hx, 0.55, 1.72);
      car.add(hl);
    }

    car.position.set(-3.3 + idx * 3.3, 0.14, 0.2);
    group.add(car);
  });

  return group;
}

export function createLowPolyTree(scale = 1, foliageColor = 0x22c55e): THREE.Group {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.38, 2.2, 7),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85, flatShading: true }),
  );
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  tree.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({
    color: foliageColor,
    roughness: 0.78,
    flatShading: true,
  });

  const crown1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 0), leafMat);
  crown1.position.y = 2.9;
  crown1.castShadow = true;
  tree.add(crown1);

  const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 0), leafMat);
  crown2.position.set(0.65, 2.4, 0.45);
  crown2.castShadow = true;
  tree.add(crown2);

  const crown3 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 0), leafMat);
  crown3.position.set(-0.65, 2.5, -0.35);
  crown3.castShadow = true;
  tree.add(crown3);

  tree.scale.setScalar(scale);
  return tree;
}

export function createFlowerBush(blossomColor = 0xf472b6): THREE.Group {
  const bush = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.8,
    flatShading: true,
  });
  const base = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), leafMat);
  base.position.y = 0.4;
  base.scale.set(1.2, 0.8, 1.2);
  base.castShadow = true;
  bush.add(base);

  const flowerMat = new THREE.MeshStandardMaterial({
    color: blossomColor,
    roughness: 0.55,
  });
  for (const [fx, fy, fz] of [
    [-0.28, 0.65, 0.24],
    [0.26, 0.6, 0.18],
    [0.05, 0.72, -0.22],
  ]) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), flowerMat);
    fl.position.set(fx, fy, fz);
    bush.add(fl);
  }
  return bush;
}

export function createStreetLamp(mats: NightAwareMaterials): {
  group: THREE.Group;
  lightPool: THREE.Mesh;
} {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.75,
  });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.4, 8), poleMat);
  post.position.y = 2.2;
  post.castShadow = true;
  group.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.1, 0.1), poleMat);
  arm.position.set(0.38, 4.35, 0);
  group.add(arm);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.2, 8), poleMat);
  cap.position.set(0.75, 4.32, 0);
  group.add(cap);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 10),
    mats.warmLampBulbMat,
  );
  bulb.position.set(0.75, 4.1, 0);
  group.add(bulb);

  const lightPool = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 7.2),
    mats.groundLightPoolMat,
  );
  lightPool.rotation.x = -Math.PI / 2;
  lightPool.position.set(0.75, 0.06, 0);
  group.add(lightPool);

  return { group, lightPool };
}
