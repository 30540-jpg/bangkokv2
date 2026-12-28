import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildCityCluster,
  buildLandmarkMesh,
  buildParkDecor,
  buildRama8BridgeSpan,
  buildStructureMesh,
  ModelMaterials,
} from './models';
import {
  createBuildingFacadeTexture,
  createCityGroundTexture,
  createConcreteBumpTexture,
  createWaterBumpTexture,
} from './textures';
import { GRID_HEIGHT, GRID_WIDTH, SimSnapshot, StructureType, TileState, ToolType } from './types';

export const TILE_SIZE = 2.0;
const HALF_W = (GRID_WIDTH * TILE_SIZE) / 2;
const HALF_H = (GRID_HEIGHT * TILE_SIZE) / 2;

export function tileToWorld(x: number, z: number): { wx: number; wz: number } {
  return {
    wx: x * TILE_SIZE - HALF_W + TILE_SIZE / 2,
    wz: z * TILE_SIZE - HALF_H + TILE_SIZE / 2,
  };
}

interface TileVisual {
  tile: TileState;
  terrainMesh: THREE.Mesh;
  waterMesh: THREE.Mesh;
  baseGroup: THREE.Group;
  structureGroup: THREE.Group | null;
  structureType: StructureType;
  buildPop: number;
  hitMesh: THREE.Mesh;
}

export interface BangkokSceneCallbacks {
  onTileClick: (x: number, z: number, rightClick: boolean) => void;
  onTileHover: (tile: TileState | null) => void;
  onStep: (dt: number) => void;
  getSnapshot: () => SimSnapshot;
  getActiveTool: () => ToolType;
  canBuildOn: (x: number, z: number, tool: ToolType) => boolean;
}

export class BangkokScene {
  private container: HTMLElement;
  private callbacks: BangkokSceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private materials: ModelMaterials;
  private tileVisuals: TileVisual[] = [];
  private hitTargets: THREE.Mesh[] = [];
  private riverWaterMat: THREE.MeshStandardMaterial;
  private floodWaterMat: THREE.MeshStandardMaterial;
  private waterBumpTex: THREE.CanvasTexture;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;
  private hoverCursor: THREE.Mesh;
  private hoverMat: THREE.MeshBasicMaterial;
  private rainLines: THREE.LineSegments;
  private rainPositions: Float32Array;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private keys = new Set<string>();
  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private elapsed = 0;
  private lastPointerMove = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private cameraGoalPos: THREE.Vector3 | null = null;
  private cameraGoalTarget: THREE.Vector3 | null = null;
  private resizeObserver: ResizeObserver;
  private hoveredCoord: { x: number; z: number } | null = null;
  private readonly _panVec = new THREE.Vector3();
  private readonly _forward = new THREE.Vector3();
  private readonly _right = new THREE.Vector3();
  private readonly _skyWarm = new THREE.Color('#9fc4df');
  private readonly _skyStorm = new THREE.Color('#344658');
  private readonly _skyColor = new THREE.Color();
  private readonly _sunWarm = new THREE.Color('#ffdfb0');
  private readonly _sunStorm = new THREE.Color('#8ea3ba');

  constructor(container: HTMLElement, callbacks: BangkokSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    // Detect software WebGL via renderer string
    this.isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);

    this.scene = new THREE.Scene();
    this.scene.background = this._skyWarm.clone();
    this.fog = new THREE.FogExp2('#9fc4df', 0.0052);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.5, 220);
    this.camera.position.set(16, 21, 24);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'bangkok-canvas');
    container.appendChild(this.renderer.domElement);

    // Mandatory studio environment map for crisp metallic gold & glass reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Warm/cool 3-point outdoor lighting rig
    this.hemiLight = new THREE.HemisphereLight('#a8d0ee', '#5b4c3d', 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#ffe8c0', 2.05);
    this.sunLight.position.set(22, 32, 18);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    const d = 22;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 85;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    const rimLight = new THREE.DirectionalLight('#7ea8cf', 0.6);
    rimLight.position.set(-22, 14, -20);
    this.scene.add(rimLight);

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 48;
    this.controls.target.set(0.5, 0.5, 0.2);
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.cameraGoalPos = null;
      this.cameraGoalTarget = null;
    });

    // Procedural materials
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const concreteBump = createConcreteBumpTexture(maxAniso);
    const groundTex = createCityGroundTexture(maxAniso);
    const facadeWarmTex = createBuildingFacadeTexture(maxAniso, '#ded4c2', '#4c6578');
    const facadeCoolTex = createBuildingFacadeTexture(maxAniso, '#c6cfd6', '#334d66');
    this.waterBumpTex = createWaterBumpTexture(maxAniso);

    this.materials = {
      gold: new THREE.MeshStandardMaterial({ color: '#e2b24a', metalness: 0.85, roughness: 0.22 }),
      goldDark: new THREE.MeshStandardMaterial({ color: '#b5862e', metalness: 0.8, roughness: 0.34 }),
      templeRed: new THREE.MeshStandardMaterial({ color: '#9c2f24', roughness: 0.65, metalness: 0.05 }),
      templeGreen: new THREE.MeshStandardMaterial({ color: '#276a4f', roughness: 0.6, metalness: 0.05 }),
      marbleWhite: new THREE.MeshStandardMaterial({ color: '#f0ece1', roughness: 0.55, metalness: 0.05 }),
      sandstone: new THREE.MeshStandardMaterial({
        color: '#bfb29c',
        roughness: 0.85,
        bumpMap: concreteBump,
        bumpScale: 0.03,
      }),
      glassBlue: new THREE.MeshPhysicalMaterial({
        color: '#4e7c9e',
        metalness: 0.25,
        roughness: 0.14,
        clearcoat: 0.8,
      }),
      concrete: new THREE.MeshStandardMaterial({
        color: '#d4cfc6',
        roughness: 0.84,
        bumpMap: concreteBump,
        bumpScale: 0.04,
      }),
      concreteDark: new THREE.MeshStandardMaterial({ color: '#6b727a', roughness: 0.88 }),
      steel: new THREE.MeshStandardMaterial({ color: '#455464', metalness: 0.72, roughness: 0.32 }),
      asphalt: new THREE.MeshStandardMaterial({ color: '#3b4147', roughness: 0.9 }),
      wood: new THREE.MeshStandardMaterial({ color: '#704b32', roughness: 0.86 }),
      foliage1: new THREE.MeshStandardMaterial({ color: '#3f7d4c', roughness: 0.82 }),
      foliage2: new THREE.MeshStandardMaterial({ color: '#538f54', roughness: 0.8 }),
      pumpRed: new THREE.MeshStandardMaterial({ color: '#d05b42', roughness: 0.42, metalness: 0.2 }),
      canalWater: new THREE.MeshStandardMaterial({
        color: '#2c9cb8',
        roughness: 0.18,
        metalness: 0.15,
        transparent: true,
        opacity: 0.88,
      }),
      basinWater: new THREE.MeshStandardMaterial({
        color: '#2f8ca3',
        roughness: 0.15,
        metalness: 0.12,
        transparent: true,
        opacity: 0.86,
      }),
      safetyYellow: new THREE.MeshStandardMaterial({ color: '#dfaa38', roughness: 0.45, metalness: 0.2 }),
      facadeWarm: new THREE.MeshStandardMaterial({ color: '#ffffff', map: facadeWarmTex, roughness: 0.7 }),
      facadeCool: new THREE.MeshStandardMaterial({ color: '#ffffff', map: facadeCoolTex, roughness: 0.58 }),
    };

    this.riverWaterMat = new THREE.MeshStandardMaterial({
      color: '#1b5f73',
      roughness: 0.14,
      metalness: 0.28,
      bumpMap: this.waterBumpTex,
      bumpScale: 0.06,
      transparent: true,
      opacity: 0.92,
    });

    this.floodWaterMat = new THREE.MeshStandardMaterial({
      color: '#2d8299',
      roughness: 0.16,
      metalness: 0.2,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });

    // Extended surrounding horizon apron so the diorama never floats in void
    this.buildExtendedSurroundings();

    // Hover tile cursor
    this.hoverMat = new THREE.MeshBasicMaterial({
      color: '#e2ad42',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.hoverCursor = new THREE.Mesh(
      new THREE.RingGeometry(0.76, 0.96, 4),
      this.hoverMat,
    );
    this.hoverCursor.rotation.x = -Math.PI / 2;
    this.hoverCursor.rotation.z = Math.PI / 4;
    this.hoverCursor.visible = false;
    this.scene.add(this.hoverCursor);

    // Pooled rain streaks
    const rainCount = 360;
    this.rainPositions = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 44;
      const ry = Math.random() * 22;
      const rz = (Math.random() - 0.5) * 34;
      const base = i * 6;
      this.rainPositions[base] = rx;
      this.rainPositions[base + 1] = ry;
      this.rainPositions[base + 2] = rz;
      this.rainPositions[base + 3] = rx - 0.25;
      this.rainPositions[base + 4] = ry - 1.25;
      this.rainPositions[base + 5] = rz;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: '#d4e6f5',
      transparent: true,
      opacity: 0,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.frustumCulled = false;
    this.scene.add(this.rainLines);

    // Build initial board tiles
    this.buildBoard(callbacks.getSnapshot(), groundTex);

    // Bind events
    this.bindEvents();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.tick();
  }

  private buildExtendedSurroundings(): void {
    // Rich deep-slate delta floodplain grounding the diorama table
    const outerPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(260, 260),
      new THREE.MeshStandardMaterial({ color: '#475c52', roughness: 0.96 }),
    );
    outerPlane.rotation.x = -Math.PI / 2;
    outerPlane.position.y = -1.25;
    outerPlane.receiveShadow = true;
    this.scene.add(outerPlane);

    // Architectural diorama plinth bevel cleanly framing the Bangkok grid
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(GRID_WIDTH * TILE_SIZE + 1.5, 1.35, GRID_HEIGHT * TILE_SIZE + 1.5),
      new THREE.MeshStandardMaterial({ color: '#242f3b', roughness: 0.72 }),
    );
    plinth.position.y = -0.62;
    plinth.receiveShadow = true;
    this.scene.add(plinth);

    // Brass trim inlay around the tactical planning table
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(GRID_WIDTH * TILE_SIZE + 1.68, 0.1, GRID_HEIGHT * TILE_SIZE + 1.68),
      new THREE.MeshStandardMaterial({ color: '#cf9e3c', metalness: 0.78, roughness: 0.28 }),
    );
    trim.position.y = 0.02;
    this.scene.add(trim);

    // Grounded subtle river mouth cap at north/south edges inside plinth trim
    const riverWallMat = new THREE.MeshStandardMaterial({ color: '#1b3d4a', roughness: 0.85 });
    const capN = new THREE.Mesh(new THREE.BoxGeometry(GRID_WIDTH * TILE_SIZE + 0.1, 0.6, 0.4), riverWallMat);
    capN.position.set(0, -0.1, -HALF_H - 0.18);
    this.scene.add(capN);
    const capS = capN.clone();
    capS.position.z = HALF_H + 0.18;
    this.scene.add(capS);

    // Soft instanced distant tree/hill clusters grounded flush on outer plane
    const groveCount = 42;
    const groveGeo = new THREE.DodecahedronGeometry(1.4, 0);
    const groveMat = new THREE.MeshStandardMaterial({ color: '#395244', roughness: 0.9 });
    const groveMesh = new THREE.InstancedMesh(groveGeo, groveMat, groveCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < groveCount; i++) {
      const angle = (i / groveCount) * Math.PI * 2;
      const dist = 22 + (i % 4) * 5.5;
      const bx = Math.cos(angle) * dist * 1.15;
      const bz = Math.sin(angle) * dist * 0.88;
      const s = 0.85 + (i % 3) * 0.45;
      dummy.position.set(bx, -0.9, bz);
      dummy.scale.set(s * 1.4, s * 0.85, s * 1.3);
      dummy.updateMatrix();
      groveMesh.setMatrixAt(i, dummy.matrix);
    }
    groveMesh.instanceMatrix.needsUpdate = true;
    groveMesh.computeBoundingSphere();
    this.scene.add(groveMesh);
  }

  private buildBoard(snapshot: SimSnapshot, groundTex: THREE.CanvasTexture): void {
    const cityMatBase = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: groundTex,
      roughness: 0.88,
    });
    const parkMatBase = new THREE.MeshStandardMaterial({ color: '#588c5d', roughness: 0.92 });
    const riverBedMat = new THREE.MeshStandardMaterial({ color: '#39555e', roughness: 0.95 });

    const waterPlaneGeo = new THREE.BoxGeometry(TILE_SIZE - 0.02, 1, TILE_SIZE - 0.02);

    // Rama VIII bridge spans river columns at z=4
    const bridgeCenter = tileToWorld(6.5, 4);
    const bridgeGroup = buildRama8BridgeSpan(this.materials);
    bridgeGroup.position.set(bridgeCenter.wx, 0.2, bridgeCenter.wz);
    this.scene.add(bridgeGroup);

    for (const tile of snapshot.tiles) {
      const { wx, wz } = tileToWorld(tile.x, tile.z);
      const isRiver = tile.kind === 'river' || tile.kind === 'bridge';
      const tileH = isRiver ? 0.2 : Math.max(0.4, tile.elevation + 0.35);

      const terrainMat = isRiver
        ? riverBedMat
        : tile.kind === 'park'
          ? parkMatBase
          : cityMatBase;
      const terrainMesh = new THREE.Mesh(
        new THREE.BoxGeometry(TILE_SIZE - 0.04, tileH, TILE_SIZE - 0.04),
        terrainMat,
      );
      const topY = isRiver ? -0.25 : tile.elevation;
      terrainMesh.position.set(wx, topY - tileH / 2, wz);
      terrainMesh.receiveShadow = true;
      this.scene.add(terrainMesh);

      // Dynamic water box for river & floodable land
      const waterMesh = new THREE.Mesh(
        waterPlaneGeo,
        isRiver ? this.riverWaterMat : this.floodWaterMat,
      );
      waterMesh.position.set(wx, topY, wz);
      waterMesh.visible = isRiver || tile.water > 0.04;
      this.scene.add(waterMesh);

      // Static base scenery (landmarks, parks, subtle city blocks)
      const baseGroup = new THREE.Group();
      baseGroup.position.set(wx, topY, wz);
      if (tile.kind === 'landmark') {
        baseGroup.add(buildLandmarkMesh(tile.landmark, this.materials));
      } else if (tile.kind === 'park') {
        baseGroup.add(buildParkDecor(tile.buildingSeed, this.materials));
      } else if (tile.kind === 'city' && tile.structure === 'none') {
        baseGroup.add(buildCityCluster(tile.buildingSeed, this.materials));
      }
      this.scene.add(baseGroup);

      // Invisible hit target proxy for fast raycasting
      const hitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(TILE_SIZE, 0.3, TILE_SIZE),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitMesh.position.set(wx, topY + 0.15, wz);
      hitMesh.userData = { tx: tile.x, tz: tile.z };
      this.scene.add(hitMesh);
      this.hitTargets.push(hitMesh);

      const vis: TileVisual = {
        tile,
        terrainMesh,
        waterMesh,
        baseGroup,
        structureGroup: null,
        structureType: 'none',
        buildPop: 1,
        hitMesh,
      };

      if (tile.structure !== 'none') {
        this.syncTileStructure(vis, tile.structure, false);
      }
      this.tileVisuals.push(vis);
    }
  }

  private syncTileStructure(vis: TileVisual, type: StructureType, animatePop: boolean): void {
    if (vis.structureType === type) return;

    if (vis.structureGroup) {
      this.scene.remove(vis.structureGroup);
      vis.structureGroup = null;
    }

    vis.structureType = type;
    if (type !== 'none') {
      // Hide default city buildings when player installs infrastructure on that tile
      if (vis.tile.kind === 'city' || vis.tile.kind === 'park') {
        vis.baseGroup.visible = false;
      }
      const { wx, wz } = tileToWorld(vis.tile.x, vis.tile.z);
      const group = buildStructureMesh(type, this.materials);
      group.position.set(wx, vis.tile.elevation, wz);
      if (animatePop) {
        vis.buildPop = 0.2;
        group.scale.set(1, 0.2, 1);
      } else {
        vis.buildPop = 1;
      }
      this.scene.add(group);
      vis.structureGroup = group;
    } else if (vis.tile.kind === 'city' || vis.tile.kind === 'park') {
      vis.baseGroup.visible = true;
    }
  }

  public syncFromSnapshot(snapshot: SimSnapshot): void {
    for (let i = 0; i < this.tileVisuals.length; i++) {
      const vis = this.tileVisuals[i];
      const fresh = snapshot.tiles[i];
      if (!fresh) continue;
      vis.tile = fresh;
      if (vis.structureType !== fresh.structure) {
        this.syncTileStructure(vis, fresh.structure, true);
      }
    }
  }

  public resetCamera(): void {
    this.cameraGoalPos = new THREE.Vector3(16, 21, 24);
    this.cameraGoalTarget = new THREE.Vector3(0.5, 0.5, 0.2);
  }

  public setTopDownPreset(): void {
    this.cameraGoalPos = new THREE.Vector3(0, 34, 10);
    this.cameraGoalTarget = new THREE.Vector3(0, 0, 0);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onWindowBlur = (): void => {
    this.keys.clear();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    this.keys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private updatePointer(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerMove = (e: PointerEvent): void => {
    const now = performance.now();
    if (now - this.lastPointerMove < 40) return;
    this.lastPointerMove = now;

    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitTargets, false);
    if (hits.length > 0) {
      const { tx, tz } = hits[0].object.userData as { tx: number; tz: number };
      this.hoveredCoord = { x: tx, z: tz };
      const snap = this.callbacks.getSnapshot();
      const vis = this.tileVisuals[tz * GRID_WIDTH + tx];
      if (vis && (snap.phase === 'planning' || snap.phase === 'wave')) {
        const { wx, wz } = tileToWorld(tx, tz);
        this.hoverCursor.position.set(wx, vis.tile.elevation + 0.06, wz);
        this.hoverCursor.visible = true;
        const ok = this.callbacks.canBuildOn(tx, tz, this.callbacks.getActiveTool());
        this.hoverMat.color.set(ok ? '#e2ad42' : '#d65a47');
        this.callbacks.onTileHover(vis.tile);
        return;
      }
    }
    this.hoveredCoord = null;
    this.hoverCursor.visible = false;
    this.callbacks.onTileHover(null);
  };

  private onPointerUp = (e: PointerEvent): void => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    // Ignore orbit drags
    if (Math.hypot(dx, dy) > 8) return;

    const snap = this.callbacks.getSnapshot();
    if (snap.phase !== 'planning' && snap.phase !== 'wave') return;

    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitTargets, false);
    if (hits.length > 0) {
      const { tx, tz } = hits[0].object.userData as { tx: number; tz: number };
      this.callbacks.onTileClick(tx, tz, e.button === 2);
    }
  };

  private handleResize(): void {
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private scheduleSoftwareNext(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 90);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    // Advance gameplay simulation
    this.callbacks.onStep(dt);
    const snap = this.callbacks.getSnapshot();

    // Subtle title camera turntable flyover
    if (snap.phase === 'title') {
      const angle = this.elapsed * 0.14;
      this.camera.position.set(Math.sin(angle) * 26, 17.5 + Math.sin(angle * 1.4) * 1.2, Math.cos(angle) * 25);
      this.camera.lookAt(0, 0.6, 0);
      this.hoverCursor.visible = false;
    } else {
      // Smooth preset camera transitions
      if (this.cameraGoalPos && this.cameraGoalTarget) {
        const k = 1 - Math.exp(-5.5 * dt);
        this.camera.position.lerp(this.cameraGoalPos, k);
        this.controls.target.lerp(this.cameraGoalTarget, k);
        if (this.camera.position.distanceTo(this.cameraGoalPos) < 0.08) {
          this.cameraGoalPos = null;
          this.cameraGoalTarget = null;
        }
      }

      // WASD / Arrow camera pan
      let moveX = 0;
      let moveZ = 0;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ -= 1;

      if ((moveX !== 0 || moveZ !== 0) && snap.phase !== 'paused') {
        this.camera.getWorldDirection(this._forward);
        this._forward.y = 0;
        this._forward.normalize();
        this._right.crossVectors(this._forward, this.camera.up).normalize();
        this._panVec
          .set(0, 0, 0)
          .addScaledVector(this._right, moveX)
          .addScaledVector(this._forward, moveZ)
          .normalize()
          .multiplyScalar(14 * dt);
        this.camera.position.add(this._panVec);
        this.controls.target.add(this._panVec);
        // Keep target within sensible Bangkok diorama bounds
        this.controls.target.x = THREE.MathUtils.clamp(this.controls.target.x, -12, 12);
        this.controls.target.z = THREE.MathUtils.clamp(this.controls.target.z, -9, 9);
      }

      this.controls.update();
    }

    // Atmosphere shifts smoothly with monsoon rain intensity
    const storm = snap.rainIntensity;
    this._skyColor.copy(this._skyWarm).lerp(this._skyStorm, storm * 0.85);
    this.scene.background = this._skyColor;
    this.fog.color.copy(this._skyColor);
    this.fog.density = 0.0052 + storm * 0.0095;
    this.sunLight.color.copy(this._sunWarm).lerp(this._sunStorm, storm * 0.72);
    this.sunLight.intensity = 2.2 - storm * 0.8;
    this.hemiLight.intensity = 0.72 - storm * 0.14;

    // Animated Chao Phraya river texture scroll
    this.waterBumpTex.offset.y = (this.elapsed * 0.14) % 1;
    this.waterBumpTex.offset.x = Math.sin(this.elapsed * 0.4) * 0.08;

    // Rain particle update (zero allocations)
    const rainMat = this.rainLines.material as THREE.LineBasicMaterial;
    rainMat.opacity = storm > 0.08 ? Math.min(0.62, storm * 0.65) : 0;
    if (rainMat.opacity > 0) {
      const fallSpeed = 24 * dt;
      for (let i = 0; i < this.rainPositions.length; i += 6) {
        this.rainPositions[i + 1] -= fallSpeed;
        this.rainPositions[i + 4] -= fallSpeed;
        if (this.rainPositions[i + 1] < 0) {
          const ny = 20 + Math.random() * 6;
          this.rainPositions[i + 1] = ny;
          this.rainPositions[i + 4] = ny - 1.25;
        }
      }
      this.rainLines.geometry.attributes.position.needsUpdate = true;
    }

    // Sync tile water heights, pop-in build springs, and pump impeller rotation
    const wavePulse = Math.sin(this.elapsed * 2.4) * 0.025;
    for (let i = 0; i < this.tileVisuals.length; i++) {
      const vis = this.tileVisuals[i];
      const t = snap.tiles[i];
      if (!t) continue;

      if (vis.structureType !== t.structure) {
        this.syncTileStructure(vis, t.structure, true);
      }

      const isRiver = t.kind === 'river' || t.kind === 'bridge';
      if (isRiver) {
        const riverH = Math.max(0.2, t.water * 0.52);
        vis.waterMesh.scale.y = riverH;
        vis.waterMesh.position.y = -0.25 + riverH / 2 + wavePulse;
      } else {
        const showWater = t.structure !== 'basin' && t.water > 0.04;
        vis.waterMesh.visible = showWater;
        if (showWater) {
          const wh = Math.min(1.4, t.water * 0.55);
          vis.waterMesh.scale.y = wh;
          vis.waterMesh.position.y = t.elevation + wh / 2;
        }
      }

      // Pop-in spring for newly built structures
      if (vis.structureGroup) {
        if (vis.buildPop < 1) {
          vis.buildPop = Math.min(1, vis.buildPop + dt * 5.2);
          const eased = 1 - Math.pow(1 - vis.buildPop, 3);
          vis.structureGroup.scale.set(1, 0.2 + 0.8 * eased, 1);
        }

        // Spin pump turbine rotor dynamically
        if (vis.structureType === 'pump') {
          const rotor = vis.structureGroup.getObjectByName('pumpRotor');
          if (rotor) {
            const spinSpeed = t.water > 0.05 || snap.phase === 'wave' ? 6.5 : 1.4;
            rotor.rotation.y += dt * spinSpeed;
          }
        }

        // Dynamic retention basin water surface height
        if (vis.structureType === 'basin') {
          const bw = vis.structureGroup.getObjectByName('basinWater');
          if (bw) {
            const fill = Math.min(1, t.water / 3.2);
            bw.scale.y = 0.6 + fill * 1.4;
            bw.position.y = 0.14 + fill * 0.12;
          }
        }
      }
    }

    // Keep hover highlight valid if budget changed
    if (this.hoveredCoord) {
      const ok = this.callbacks.canBuildOn(
        this.hoveredCoord.x,
        this.hoveredCoord.z,
        this.callbacks.getActiveTool(),
      );
      this.hoverMat.color.set(ok ? '#e2ad42' : '#d65a47');
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.scheduleSoftwareNext(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    this.controls.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
