import * as THREE from 'three';
import { LandmarkType, StructureType } from './types';

export interface ModelMaterials {
  gold: THREE.MeshStandardMaterial;
  goldDark: THREE.MeshStandardMaterial;
  templeRed: THREE.MeshStandardMaterial;
  templeGreen: THREE.MeshStandardMaterial;
  marbleWhite: THREE.MeshStandardMaterial;
  sandstone: THREE.MeshStandardMaterial;
  glassBlue: THREE.MeshPhysicalMaterial;
  concrete: THREE.MeshStandardMaterial;
  concreteDark: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  foliage1: THREE.MeshStandardMaterial;
  foliage2: THREE.MeshStandardMaterial;
  pumpRed: THREE.MeshStandardMaterial;
  canalWater: THREE.MeshStandardMaterial;
  basinWater: THREE.MeshStandardMaterial;
  safetyYellow: THREE.MeshStandardMaterial;
  facadeWarm: THREE.MeshStandardMaterial;
  facadeCool: THREE.MeshStandardMaterial;
}

export function buildGrandPalace(m: ModelMaterials): THREE.Group {
  const g = new THREE.Group();

  // 1. Stepped marble plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.2, 1.75), m.marbleWhite);
  base.position.y = 0.1;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // 2. Perimeter courtyard wall
  const wallN = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.16, 0.08), m.marbleWhite);
  wallN.position.set(0, 0.26, -0.82);
  g.add(wallN);
  const wallS = wallN.clone();
  wallS.position.z = 0.82;
  g.add(wallS);
  const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 1.72), m.marbleWhite);
  wallW.position.set(-0.82, 0.26, 0);
  g.add(wallW);
  const wallE = wallW.clone();
  wallE.position.x = 0.82;
  g.add(wallE);

  // 3. Main Phra Thinang Hall
  const hall = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.42, 0.72), m.marbleWhite);
  hall.position.set(0, 0.41, 0.18);
  hall.castShadow = true;
  g.add(hall);

  // 4. Layered Thai gable roofs (emerald & crimson trim)
  const roofLower = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.84), m.templeGreen);
  roofLower.position.set(0, 0.64, 0.18);
  roofLower.castShadow = true;
  g.add(roofLower);

  const roofUpper = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.42, 4), m.templeRed);
  roofUpper.position.set(0, 0.89, 0.18);
  roofUpper.rotation.y = Math.PI / 4;
  roofUpper.scale.set(1.22, 1, 0.85);
  roofUpper.castShadow = true;
  g.add(roofUpper);

  // 5. Golden Phra Sri Ratana Chedi (Lathe silhouette)
  const chediPts = [
    new THREE.Vector2(0.28, 0),
    new THREE.Vector2(0.24, 0.2),
    new THREE.Vector2(0.27, 0.35),
    new THREE.Vector2(0.18, 0.56),
    new THREE.Vector2(0.09, 0.78),
    new THREE.Vector2(0.03, 1.15),
    new THREE.Vector2(0.005, 1.48),
  ];
  const chedi = new THREE.Mesh(new THREE.LatheGeometry(chediPts, 16), m.gold);
  chedi.position.set(-0.34, 0.2, -0.34);
  chedi.castShadow = true;
  g.add(chedi);

  // 6. Corner miniature spires
  const miniGeo = new THREE.ConeGeometry(0.1, 0.38, 8);
  const spire1 = new THREE.Mesh(miniGeo, m.goldDark);
  spire1.position.set(0.45, 0.39, -0.36);
  g.add(spire1);
  const spire2 = spire1.clone();
  spire2.position.set(0.62, 0.39, -0.2);
  g.add(spire2);

  return g;
}

export function buildWatArun(m: ModelMaterials): THREE.Group {
  const g = new THREE.Group();

  // 1. Terraced dark stone riverside platform so white prang gleams
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.24, 1.78), m.concreteDark);
  deck.position.y = 0.12;
  deck.receiveShadow = true;
  g.add(deck);

  // Inner warm sandstone court
  const inner = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 1.5), m.sandstone);
  inner.position.y = 0.14;
  g.add(inner);

  // 2. Stepped central square plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.26, 1.08), m.marbleWhite);
  plinth.position.y = 0.38;
  plinth.castShadow = true;
  g.add(plinth);

  // 3. Central Phra Prang (iconic Wat Arun tower)
  const prangPts = [
    new THREE.Vector2(0.32, 0),
    new THREE.Vector2(0.28, 0.26),
    new THREE.Vector2(0.25, 0.56),
    new THREE.Vector2(0.21, 0.85),
    new THREE.Vector2(0.15, 1.12),
    new THREE.Vector2(0.08, 1.38),
    new THREE.Vector2(0.03, 1.62),
    new THREE.Vector2(0.008, 1.78),
  ];
  const mainPrang = new THREE.Mesh(new THREE.LatheGeometry(prangPts, 10), m.marbleWhite);
  mainPrang.position.y = 0.48;
  mainPrang.castShadow = true;
  g.add(mainPrang);

  // 4. Golden finial crown on central prang
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.26, 8), m.gold);
  crown.position.y = 2.26;
  g.add(crown);

  // 5. Four flanking satellite prangs
  const subGeo = new THREE.ConeGeometry(0.15, 0.62, 8);
  const offsets: Array<[number, number]> = [
    [-0.44, -0.44],
    [0.44, -0.44],
    [-0.44, 0.44],
    [0.44, 0.44],
  ];
  for (const [ox, oz] of offsets) {
    const sub = new THREE.Mesh(subGeo, m.marbleWhite);
    sub.position.set(ox, 0.78, oz);
    sub.castShadow = true;
    g.add(sub);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 6), m.goldDark);
    tip.position.set(ox, 1.13, oz);
    g.add(tip);
  }

  return g;
}

export function buildSilomTowers(m: ModelMaterials): THREE.Group {
  const g = new THREE.Group();

  // 1. Granite podium
  const podium = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.26, 1.72), m.concreteDark);
  podium.position.y = 0.13;
  podium.receiveShadow = true;
  g.add(podium);

  // 2. Primary glass tower
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.75, 0.72), m.glassBlue);
  t1.position.set(-0.34, 1.13, -0.22);
  t1.castShadow = true;
  g.add(t1);

  // 3. Structural brass crown ring on tower 1
  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.1, 0.78), m.goldDark);
  crown.position.set(-0.34, 1.98, -0.22);
  g.add(crown);

  // 4. Secondary setback tower
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.25, 0.66), m.facadeCool);
  t2.position.set(0.38, 0.88, 0.28);
  t2.castShadow = true;
  g.add(t2);

  // 5. Skybridge connector
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.24), m.steel);
  bridge.position.set(0.05, 0.96, 0.04);
  g.add(bridge);

  // 6. Spire antenna & rooftop helipad
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.045, 0.48, 8), m.steel);
  antenna.position.set(-0.34, 2.26, -0.22);
  g.add(antenna);

  const helipad = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 16), m.safetyYellow);
  helipad.position.set(0.38, 1.53, 0.28);
  g.add(helipad);

  return g;
}

export function buildSiamDistrict(m: ModelMaterials): THREE.Group {
  const g = new THREE.Group();

  // 1. Wide modern retail podium
  const podium = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.34, 1.68), m.marbleWhite);
  podium.position.y = 0.17;
  podium.castShadow = true;
  podium.receiveShadow = true;
  g.add(podium);

  // 2. Curved skylight glass atrium
  const atrium = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 0.22, 16), m.glassBlue);
  atrium.position.set(0, 0.44, 0.15);
  g.add(atrium);

  // 3. Sleek twin condo towers at back
  const towerL = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.28, 0.52), m.facadeWarm);
  towerL.position.set(-0.42, 0.98, -0.34);
  towerL.castShadow = true;
  g.add(towerL);

  const towerR = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.04, 0.48), m.glassBlue);
  towerR.position.set(0.42, 0.86, -0.34);
  towerR.castShadow = true;
  g.add(towerR);

  // 4. Rooftop garden canopy strips
  const garden = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 0.36), m.foliage1);
  garden.position.set(0, 0.37, 0.54);
  g.add(garden);

  // 5. Golden trim cornice
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.06, 0.08), m.gold);
  cornice.position.set(0, 0.32, 0.82);
  g.add(cornice);

  return g;
}

export function buildLandmarkMesh(type: LandmarkType, m: ModelMaterials): THREE.Group {
  switch (type) {
    case 'grand_palace':
      return buildGrandPalace(m);
    case 'wat_arun':
      return buildWatArun(m);
    case 'silom':
      return buildSilomTowers(m);
    case 'siam':
      return buildSiamDistrict(m);
    default:
      return new THREE.Group();
  }
}

export function buildRama8BridgeSpan(m: ModelMaterials): THREE.Group {
  const g = new THREE.Group();

  // Road deck spanning river and anchoring onto both banks
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 1.32), m.asphalt);
  deck.position.y = 0.64;
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // Concrete approach ramps at west/east bank edges
  const rampGeo = new THREE.BoxGeometry(0.95, 0.45, 1.24);
  const rampW = new THREE.Mesh(rampGeo, m.concrete);
  rampW.position.set(-2.45, 0.44, 0);
  rampW.rotation.z = 0.2;
  g.add(rampW);
  const rampE = new THREE.Mesh(rampGeo, m.concrete);
  rampE.position.set(2.45, 0.44, 0);
  rampE.rotation.z = -0.2;
  g.add(rampE);

  // Guardrails
  const railN = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.13, 0.09), m.concrete);
  railN.position.set(0, 0.76, -0.62);
  g.add(railN);
  const railS = railN.clone();
  railS.position.z = 0.62;
  g.add(railS);

  // River pier columns
  const pierL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.1, 1.05), m.concreteDark);
  pierL.position.set(-1.15, 0.05, 0);
  g.add(pierL);
  const pierR = pierL.clone();
  pierR.position.x = 1.15;
  g.add(pierR);

  // Iconic asymmetric golden A-frame pylon on West bank side
  const legGeo = new THREE.BoxGeometry(0.16, 2.75, 0.16);
  const legN = new THREE.Mesh(legGeo, m.gold);
  legN.position.set(-1.15, 1.85, -0.34);
  legN.rotation.x = 0.14;
  legN.rotation.z = -0.14;
  legN.castShadow = true;
  g.add(legN);

  const legS = new THREE.Mesh(legGeo, m.gold);
  legS.position.set(-1.15, 1.85, 0.34);
  legS.rotation.x = -0.14;
  legS.rotation.z = -0.14;
  legS.castShadow = true;
  g.add(legS);

  // Crossbeam cap at pylon peak
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.44), m.goldDark);
  cap.position.set(-0.96, 3.16, 0);
  g.add(cap);

  // Stay cables radiating from pylon crown to deck
  const cableMat = m.steel;
  const targets = [0.1, 0.65, 1.25, 1.85, -1.85];
  for (const tx of targets) {
    const start = new THREE.Vector3(-0.96, 3.08, 0);
    const end = new THREE.Vector3(tx, 0.72, 0);
    const dist = start.distanceTo(end);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, dist, 5), cableMat);
    cable.position.copy(start).add(end).multiplyScalar(0.5);
    cable.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      end.clone().sub(start).normalize(),
    );
    g.add(cable);
  }

  return g;
}

export function buildStructureMesh(type: StructureType, m: ModelMaterials): THREE.Group {
  const g = new THREE.Group();
  if (type === 'none') return g;

  if (type === 'wall') {
    // Composite concrete floodwall / levee
    const apron = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.14, 1.88), m.sandstone);
    apron.position.y = 0.07;
    apron.receiveShadow = true;
    g.add(apron);

    const mainWall = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.78, 0.66), m.concrete);
    mainWall.position.y = 0.46;
    mainWall.castShadow = true;
    mainWall.receiveShadow = true;
    g.add(mainWall);

    const crossWall = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.72, 1.76), m.concrete);
    crossWall.position.y = 0.42;
    crossWall.castShadow = true;
    g.add(crossWall);

    // Steel/brass crest cap beam
    const cap1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.7), m.safetyYellow);
    cap1.position.y = 0.87;
    g.add(cap1);
    const cap2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 1.8), m.safetyYellow);
    cap2.position.y = 0.8;
    g.add(cap2);

    // Corner buttress pillars
    const buttressGeo = new THREE.BoxGeometry(0.24, 0.86, 0.24);
    for (const [bx, bz] of [
      [-0.78, -0.26],
      [0.78, 0.26],
      [-0.26, 0.78],
      [0.26, -0.78],
    ]) {
      const b = new THREE.Mesh(buttressGeo, m.concreteDark);
      b.position.set(bx, 0.46, bz);
      g.add(b);
    }
    return g;
  }

  if (type === 'canal') {
    // Drainage canal & sluice gate
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 1.88), m.concreteDark);
    slab.position.y = 0.04;
    slab.receiveShadow = true;
    g.add(slab);

    // Recessed turquoise drainage water channel
    const water = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.14, 1.86), m.canalWater);
    water.position.y = 0.08;
    water.name = 'animatedWater';
    g.add(water);

    // Side concrete embankments
    const bankL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 1.88), m.concrete);
    bankL.position.set(-0.74, 0.15, 0);
    bankL.castShadow = true;
    g.add(bankL);
    const bankR = bankL.clone();
    bankR.position.x = 0.74;
    g.add(bankR);

    // Steel sluice gate gantry across the middle
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.1), m.steel);
    postL.position.set(-0.56, 0.36, 0);
    g.add(postL);
    const postR = postL.clone();
    postR.position.x = 0.56;
    g.add(postR);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.12, 0.14), m.steel);
    beam.position.set(0, 0.66, 0);
    g.add(beam);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 12), m.safetyYellow);
    wheel.position.set(0, 0.76, 0.08);
    g.add(wheel);

    return g;
  }

  if (type === 'pump') {
    // High-power flood pumping station with animated turbine rotor
    const pad = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.16, 1.86), m.concreteDark);
    pad.position.y = 0.08;
    pad.receiveShadow = true;
    g.add(pad);

    const house = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.68, 1.06), m.marbleWhite);
    house.position.set(-0.1, 0.46, -0.1);
    house.castShadow = true;
    g.add(house);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.12, 1.16), m.pumpRed);
    roof.position.set(-0.1, 0.84, -0.1);
    roof.castShadow = true;
    g.add(roof);

    // Dual discharge pipes
    const pipeGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.78, 10);
    const pipe1 = new THREE.Mesh(pipeGeo, m.steel);
    pipe1.position.set(0.56, 0.36, -0.26);
    pipe1.rotation.z = Math.PI / 2;
    g.add(pipe1);
    const pipe2 = pipe1.clone();
    pipe2.position.z = 0.16;
    g.add(pipe2);

    // Animated turbine housing on top
    const rotorHub = new THREE.Group();
    rotorHub.name = 'pumpRotor';
    rotorHub.position.set(-0.1, 0.96, -0.1);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 10), m.steel);
    rotorHub.add(hub);
    const bladeGeo = new THREE.BoxGeometry(0.76, 0.04, 0.14);
    const b1 = new THREE.Mesh(bladeGeo, m.safetyYellow);
    rotorHub.add(b1);
    const b2 = new THREE.Mesh(bladeGeo, m.safetyYellow);
    b2.rotation.y = Math.PI / 2;
    rotorHub.add(b2);
    g.add(rotorHub);

    // Exhaust stack
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.48, 8), m.concreteDark);
    stack.position.set(-0.46, 1.06, -0.4);
    g.add(stack);

    return g;
  }

  if (type === 'basin') {
    // Thai "Monkey Cheek" (แก้มลิง) Retention Park Basin
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.18, 1.88), m.foliage1);
    rim.position.y = 0.09;
    rim.receiveShadow = true;
    g.add(rim);

    // Stone retaining terrace
    const innerRim = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.22, 1.56), m.sandstone);
    innerRim.position.y = 0.11;
    g.add(innerRim);

    // Variable-level basin water surface (scaled dynamically by water depth)
    const pool = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 1.36), m.basinWater);
    pool.position.y = 0.18;
    pool.name = 'basinWater';
    g.add(pool);

    // Miniature Thai Sala pavilion on corner embankment
    const salaDeck = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.38), m.wood);
    salaDeck.position.set(0.64, 0.26, 0.64);
    g.add(salaDeck);
    const salaRoof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 4), m.templeRed);
    salaRoof.position.set(0.64, 0.48, 0.64);
    salaRoof.rotation.y = Math.PI / 4;
    g.add(salaRoof);

    // Corner shade trees
    for (const [tx, tz] of [
      [-0.72, -0.72],
      [0.72, -0.72],
      [-0.72, 0.72],
    ]) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.24, 6), m.wood);
      trunk.position.set(tx, 0.28, tz);
      g.add(trunk);
      const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), m.foliage2);
      canopy.position.set(tx, 0.48, tz);
      canopy.castShadow = true;
      g.add(canopy);
    }

    return g;
  }

  return g;
}

export function buildCityCluster(seed: number, m: ModelMaterials): THREE.Group {
  const g = new THREE.Group();
  const count = seed > 0.58 ? 3 : 2;
  const roofMats = [m.templeRed, m.concreteDark, m.templeGreen, m.goldDark, m.pumpRed];

  for (let i = 0; i < count; i++) {
    const s = ((seed * 9301 + i * 49297) % 233280) / 233280;
    const h = 0.24 + s * 0.88;
    const w = 0.44 + (1 - s) * 0.28;
    const d = 0.42 + (s * 0.55) * 0.24;
    const mat = (i + Math.round(seed * 10)) % 2 === 0 ? m.facadeWarm : m.facadeCool;
    const rMat = roofMats[(Math.floor(seed * 17) + i * 2) % roofMats.length];

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    const ox =
      count === 2
        ? i === 0
          ? -0.36 + (s - 0.5) * 0.12
          : 0.36 + (s - 0.5) * 0.12
        : i === 0
          ? -0.44
          : i === 1
            ? 0.4
            : -0.02 + (s - 0.5) * 0.22;
    const oz =
      count === 2
        ? i === 0
          ? -0.26
          : 0.28
        : i === 0
          ? -0.34
          : i === 1
            ? -0.24
            : 0.42;
    body.position.set(ox, h / 2, oz);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Mix pitched Thai shophouse roofs and flat mid-rise roofs
    if (h < 0.52 && i % 2 === 0) {
      const pitched = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 0.22, 4), rMat);
      pitched.position.set(ox, h + 0.11, oz);
      pitched.rotation.y = Math.PI / 4;
      pitched.castShadow = true;
      g.add(pitched);
    } else {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.06, d + 0.05), rMat);
      roof.position.set(ox, h + 0.03, oz);
      g.add(roof);
    }

    if (h > 0.62) {
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), m.steel);
      tank.position.set(ox + w * 0.18, h + 0.12, oz - d * 0.15);
      g.add(tank);
    }
  }

  // Occasional tropical street tree accent inside block
  if (seed > 0.36) {
    const tx = seed > 0.7 ? -0.48 : 0.46;
    const tz = seed > 0.7 ? 0.48 : -0.46;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.18, 5), m.wood);
    trunk.position.set(tx, 0.09, tz);
    g.add(trunk);
    const canopy = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.16, 0),
      seed > 0.68 ? m.foliage1 : m.foliage2,
    );
    canopy.position.set(tx, 0.26, tz);
    g.add(canopy);
  }

  return g;
}

export function buildParkDecor(seed: number, m: ModelMaterials): THREE.Group {
  const g = new THREE.Group();
  const trees = 3;
  for (let i = 0; i < trees; i++) {
    const a = (i / trees) * Math.PI * 2 + seed * 4;
    const r = 0.42;
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.24, 6), m.wood);
    trunk.position.set(tx, 0.12, tz);
    g.add(trunk);
    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.22 + (i % 2) * 0.05, 0),
      i % 2 === 0 ? m.foliage1 : m.foliage2,
    );
    crown.position.set(tx, 0.36, tz);
    crown.castShadow = true;
    g.add(crown);
  }
  return g;
}
