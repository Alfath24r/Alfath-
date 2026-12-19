import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ACTOR_DEFS, ACTS, STORAGE_KEY, WALL_DEFAULTS } from './data';
import {
  buildClassicSofa,
  buildCustomObjectMesh,
  buildLushPlant,
  buildProseniumMask,
  buildSightlineCones,
  buildStyledActor,
  buildTBJTLightPlotOverlay,
  createSharedMaterials,
  createSoftBeamMaterial,
  makeBox,
  makeDetailedWall,
  makePleatedCurtain,
  makeRoundedCushion,
  makeTurnedLeg,
  type BuiltActor,
  type SharedMaterialSet,
} from './models';
import {
  degToRad,
  getD0Transform,
  getFloorHeightAt,
  radToDeg,
  snapAndClampPos,
  validateSerializedState,
} from './stageMath';
import {
  drawCalendarCanvas,
  drawJeparaPaintingCanvas,
  makeAndesiteTexture,
  makeBatikTexture,
  makeCalendarTexture,
  makeCertificateTexture,
  makeJeparaPaintingTexture,
  makeRadialGlowTexture,
  makeRugTexture,
  makeTVNewsTexture,
  makeTegelTextures,
  makeTerracottaTextures,
} from './textures';
import type {
  ActKey,
  AppMode,
  CustomKind,
  D0Layout,
  EditableItemSnapshot,
  PaintingId,
  SerializedStageState,
  StageEngineSnapshot,
  StagePresetCam,
  TruckOption,
  TruckPresetCam,
  VisualToggles,
  WallColors,
} from './types';

interface EditableEntry {
  id: string;
  name: string;
  meta: string;
  desc: string;
  group: 'set' | 'prop' | 'actor';
  obj: THREE.Object3D;
  colorMeshes: THREE.Mesh[];
  defaultColor: string;
  currentColor: string;
  lockedPos: boolean;
  isCustom: boolean;
  kind: string;
  defaultPos: THREE.Vector3;
  defaultRotY: number;
  defaultScale: number;
  defaultName: string;
  defaultDesc: string;
  defaultVisible: boolean;
}

interface LabelAnchor {
  obj: THREE.Object3D;
  el: HTMLDivElement;
  kind: 'actor' | 'mod';
  oy: number;
}

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class StageEngine {
  private container: HTMLDivElement;
  private labelsContainer: HTMLDivElement;
  private onSnapshot: (snap: StageEngineSnapshot) => void;
  private onToast: (msg: string, isErr?: boolean) => void;
  private onInspect: (item: EditableItemSnapshot | null) => void;
  private onStateChange?: (state: SerializedStageState) => void;

  private isSoftwareGl = false;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private pmremGenerator: THREE.PMREMGenerator | null = null;
  private envTex: THREE.Texture | null = null;

  private ambientLight!: THREE.AmbientLight;
  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;
  private porchLight!: THREE.PointLight;
  private profileSpot!: THREE.SpotLight;
  private stageWarmLight!: THREE.PointLight;
  private pendantLight!: THREE.PointLight;
  private gandokSpot!: THREE.SpotLight;
  private gandokSconceLight!: THREE.PointLight;

  private stageRoot!: THREE.Group;
  private truckRoot!: THREE.Group;
  private beamsGroup!: THREE.Group;
  private glowPoolsGroup!: THREE.Group;
  private seamsGroup!: THREE.Group;
  private spikesGroup!: THREE.Group;
  private lightPlotGroup!: THREE.Group;
  private sightlinesGroup!: THREE.Group;
  private proseniumMaskGroup!: THREE.Group;

  private d0Group!: THREE.Group;
  private d0CornerPost!: THREE.Mesh;
  private d0DoorPivot!: THREE.Group;
  private g1DoorPivot!: THREE.Group;
  private terasFloor!: THREE.Mesh;
  private wisuhGroup!: THREE.Group;
  private plantLeftGroup!: THREE.Group;
  private sketselGroup!: THREE.Group;
  private sketselBasePos = new THREE.Vector3();
  private sketselBaseRot = 0;
  private fanBlades!: THREE.Group;
  private endingBagsGroup!: THREE.Group;
  private certMesh!: THREE.Group;
  private tvMesh!: THREE.Mesh;
  private tvScreenMat!: THREE.MeshBasicMaterial;
  private tvOffMat!: THREE.MeshStandardMaterial;
  private calendarCanvas!: HTMLCanvasElement;
  private calendarTexture!: THREE.CanvasTexture;
  private calendarFrameHalo!: THREE.Mesh;
  private paintingCanvas!: HTMLCanvasElement;
  private paintingTexture!: THREE.CanvasTexture;
  private selectedBoxHelper!: THREE.Box3Helper;

  private sharedMats!: SharedMaterialSet;
  private beamUniformsList: Array<{
    uniforms: { uColor: { value: THREE.Color }; uOpacity: { value: number } };
    baseOpacity: number;
  }> = [];
  private glowPoolMats: Array<{ mat: THREE.MeshBasicMaterial; baseOp: number }> = [];
  private explodeTargets: Array<{
    obj: THREE.Object3D;
    base: THREE.Vector3;
    delta: THREE.Vector3;
  }> = [];
  private labelAnchors: LabelAnchor[] = [];

  private builtActors = new Map<string, BuiltActor>();
  private actorAnimData: Array<{ pivot: THREE.Group; phase: number }> = [];
  private truckLayersOpsiA: Array<{ g: THREE.Group; baseY: number; lift: number }> = [];
  private truckLayersOpsiB: Array<{ g: THREE.Group; baseY: number; lift: number }> = [];
  private truckGatePivot!: THREE.Group;

  private editableItems: EditableEntry[] = [];
  private selectableMeshes: THREE.Object3D[] = [];
  private customCounter = 1;

  // App state
  private act: ActKey = 'babak1';
  private mode: AppMode = 'stage';
  private d0Layout: D0Layout = 'serong';
  private paintingId: PaintingId = 'pesisir';
  private wallColors: WallColors = { ...WALL_DEFAULTS };
  private explode = 0;
  private d0Open = 0.25;
  private g1Open = 0.28;
  private sketsel = 0;
  private fanSpinning = true;
  private dragMode = true;
  private snapGrid = true;
  private selectedId: string | null = null;
  private truckOption: TruckOption = 'A';
  private truckExplode = 0;
  private truckGate = 0;
  private undoStack: string[] = [];
  private isRestoring = false;
  private readOnly = true;
  private webglError: string | null = null;
  private toggles: VisualToggles = {
    actorLabels: true,
    modLabels: false,
    beams: true,
    seams: false,
    actors: true,
    spikes: true,
    lightPlot: false,
    sightlines: false,
    proseniumMask: false,
  };

  // Smooth camera & pointer state (pre-allocated scratch math)
  private camTarget = new THREE.Vector3(0.05, 1.1, -1.15);
  private camDesiredTarget = new THREE.Vector3(0.05, 1.1, -1.15);
  private camTheta = 0.32;
  private camPhi = 1.14;
  private camRadius = 9.0;
  private camDesiredTheta = 0.32;
  private camDesiredPhi = 1.14;
  private camDesiredRadius = 9.0;

  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();
  private dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.1);
  private dragHit = new THREE.Vector3();
  private dragOffset = new THREE.Vector3();
  private projVec = new THREE.Vector3();

  private activePointers = new Map<number, { x: number; y: number }>();
  private isDraggingObj = false;
  private pointerDownInfo: { x: number; y: number; time: number } | null = null;
  private pinchStartDist = 0;
  private pinchStartRadius = 9.0;

  // Frame loop control
  private disposed = false;
  private frameId = 0;
  private timeoutId = 0;
  private lastTs = 0;
  private elapsed = 0;
  private renderBusy = false;
  private renderDirty = false;
  private canvasEl!: HTMLCanvasElement;

  private boundResize = () => this.handleResize();
  private boundKeyDown = (e: KeyboardEvent) => this.handleKeyDown(e);

  constructor(
    container: HTMLDivElement,
    labelsContainer: HTMLDivElement,
    callbacks: {
      onSnapshot: (snap: StageEngineSnapshot) => void;
      onToast: (msg: string, isErr?: boolean) => void;
      onInspect: (item: EditableItemSnapshot | null) => void;
      onStateChange?: (state: SerializedStageState) => void;
    },
  ) {
    this.container = container;
    this.labelsContainer = labelsContainer;
    this.onSnapshot = callbacks.onSnapshot;
    this.onToast = callbacks.onToast;
    this.onInspect = callbacks.onInspect;
    this.onStateChange = callbacks.onStateChange;

    try {
      this.init();
      this.applyAct('babak1', false);
      this.loadSavedState();
      this.emitSnapshot();
      this.startLoop();
    } catch (err) {
      this.webglError =
        err instanceof Error ? err.message : 'Gagal menginisialisasi WebGL 3D.';
      this.emitSnapshot();
    }
  }

  private init() {
    this.isSoftwareGl = detectSoftwareGl();

    this.canvasEl = document.createElement('canvas');
    this.canvasEl.className = 'block w-full h-full touch-none cursor-grab active:cursor-grabbing';
    this.canvasEl.setAttribute('data-testid', 'stage-canvas');
    this.container.appendChild(this.canvasEl);

    this.canvasEl.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.webglError = 'Konteks WebGL terputus. Sedang memulihkan layar 3D...';
      this.emitSnapshot();
    });
    this.canvasEl.addEventListener('webglcontextrestored', () => {
      this.webglError = null;
      this.emitSnapshot();
      this.requestRender();
    });

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvasEl,
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy?.() || 1;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090d16);
    this.scene.fog = new THREE.FogExp2(0x090d16, 0.025);

    // Zero-dependency procedural studio reflection environment
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envTex = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTex;
    this.pmremGenerator.dispose();
    this.pmremGenerator = null;

    this.camera = new THREE.PerspectiveCamera(44, 1, 0.1, 80);

    // Balanced warm/cool theatre lighting rig (1 shadow caster)
    this.ambientLight = new THREE.AmbientLight(0xffebd1, 0.3);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xffe8c2, 0x2a2019, 0.52);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffd292, 1.38);
    this.keyLight.position.set(2.6, 7.6, 5.4);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 20;
    this.keyLight.shadow.camera.left = -5.8;
    this.keyLight.shadow.camera.right = 5.8;
    this.keyLight.shadow.camera.top = 5.8;
    this.keyLight.shadow.camera.bottom = -4.8;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(0x95bbe6, 0.38);
    this.fillLight.position.set(-4.8, 3.8, 2.8);
    this.scene.add(this.fillLight);

    this.profileSpot = new THREE.SpotLight(0xffd27a, 1.85, 11, Math.PI / 7.2, 0.62, 1.4);
    this.profileSpot.position.set(-2.35, 4.7, 0.85);
    this.profileSpot.target.position.set(-0.62, 1.48, -3.02);
    this.scene.add(this.profileSpot, this.profileSpot.target);

    this.stageWarmLight = new THREE.PointLight(0xffcb80, 1.05, 9, 1.6);
    this.stageWarmLight.position.set(-0.55, 2.95, -0.95);
    this.scene.add(this.stageWarmLight);

    this.pendantLight = new THREE.PointLight(0xffb85c, 1.4, 6.2, 1.7);
    this.pendantLight.position.set(-0.55, 3.16, -0.98);
    this.scene.add(this.pendantLight);

    this.gandokSpot = new THREE.SpotLight(0xffc682, 1.2, 10, Math.PI / 5.2, 0.68, 1.4);
    this.gandokSpot.position.set(2.75, 4.7, -0.45);
    this.gandokSpot.target.position.set(2.05, 0.35, -1.35);
    this.scene.add(this.gandokSpot, this.gandokSpot.target);

    this.gandokSconceLight = new THREE.PointLight(0xfbbf24, 0.95, 5.2, 1.8);
    this.gandokSconceLight.position.set(2.7, 2.15, -2.72);
    this.scene.add(this.gandokSconceLight);

    this.porchLight = new THREE.PointLight(0xbae6fd, 0.45, 5.5, 1.8);
    this.porchLight.position.set(-3.28, 2.25, -3.15);
    this.scene.add(this.porchLight);

    this.stageRoot = new THREE.Group();
    this.scene.add(this.stageRoot);

    this.sharedMats = createSharedMaterials(this.wallColors, maxAniso);

    this.buildTBJTArenaShell();
    this.buildFloors(maxAniso);
    this.buildWallsAndDoors(maxAniso);
    this.buildFurnitureAndProps(maxAniso);
    this.buildActors();
    this.selectedBoxHelper = new THREE.Box3Helper(
      new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 1, 0.5)),
      0xf59e0b,
    );
    this.selectedBoxHelper.visible = false;
    this.scene.add(this.selectedBoxHelper);

    this.applyD0Layout('serong', false);
    this.buildTruck();

    this.bindPointers();
    this.handleResize();
    this.setCameraPreset('arena');
    this.applyCameraInstant();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.boundResize);
    window.addEventListener('keydown', this.boundKeyDown);
  }

  private buildTBJTArenaShell() {
    // Matte charcoal theatre floor matching TBJT 9m x 14m footprint
    const baseFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ color: 0x0c0f15, roughness: 0.96, metalness: 0.0 }),
    );
    baseFloor.rotation.x = -Math.PI / 2;
    baseFloor.position.y = -0.02;
    baseFloor.receiveShadow = true;
    this.stageRoot.add(baseFloor);

    // Quiet architectural hairline grid (never distracts from the warm stage diorama)
    const grid = new THREE.GridHelper(16, 16, 0x1e2532, 0x141923);
    grid.position.y = -0.015;
    this.stageRoot.add(grid);

    // Subtle 9m x 14m TBJT boundary frame mark
    const tbjtOutline = new THREE.MeshBasicMaterial({
      color: 0x334155,
      transparent: true,
      opacity: 0.45,
    });
    this.stageRoot.add(makeBox(9.0, 0.01, 0.03, tbjtOutline, 0, -0.008, -3.55, false));
    this.stageRoot.add(makeBox(0.03, 0.01, 9.0, tbjtOutline, -4.5, -0.008, 0.95, false));
    this.stageRoot.add(makeBox(0.03, 0.01, 9.0, tbjtOutline, 4.5, -0.008, 0.95, false));

    // Tiered 3-sided TBJT Arena bleachers with subtle wooden seat strips & aisle amber markers
    const tribMat = new THREE.MeshStandardMaterial({ color: 0x151923, roughness: 0.92 });
    const seatWood = new THREE.MeshStandardMaterial({ color: 0x2d241e, roughness: 0.85 });
    const stepLed = new THREE.MeshBasicMaterial({ color: 0xb45309 });

    for (let i = 0; i < 3; i++) {
      const h = 0.34 * (i + 1);
      // Left & Right side bleachers
      this.stageRoot.add(
        makeBox(0.84, h, 5.8, tribMat, -5.25 - i * 0.9, h / 2, -0.5, false),
      );
      this.stageRoot.add(
        makeBox(0.84, h, 5.8, tribMat, 5.25 + i * 0.9, h / 2, -0.5, false),
      );
      this.stageRoot.add(
        makeBox(0.42, 0.05, 5.4, seatWood, -5.18 - i * 0.9, h + 0.025, -0.5, false),
      );
      this.stageRoot.add(
        makeBox(0.42, 0.05, 5.4, seatWood, 5.18 + i * 0.9, h + 0.025, -0.5, false),
      );
      // Front bleachers
      const fh = 0.28 * (i + 1);
      this.stageRoot.add(
        makeBox(6.8, fh, 0.76, tribMat, 0, fh / 2, 4.05 + i * 0.84, false),
      );
      this.stageRoot.add(
        makeBox(6.4, 0.05, 0.36, seatWood, 0, fh + 0.025, 3.96 + i * 0.84, false),
      );
      // Amber aisle marker lights
      this.stageRoot.add(
        makeBox(0.03, 0.025, 0.24, stepLed, -4.82 - i * 0.9, h + 0.015, -2.0, false),
      );
      this.stageRoot.add(
        makeBox(0.03, 0.025, 0.24, stepLed, 4.82 + i * 0.9, h + 0.015, -2.0, false),
      );
    }

    // Diagonal corner vomitory cues (Pintu Keluar Masuk Penonton from PDF plan)
    const vomMat = new THREE.MeshStandardMaterial({ color: 0x10141c, roughness: 0.95 });
    [-1, 1].forEach((side) => {
      const vom = makeBox(1.85, 0.16, 0.95, vomMat, side * 4.15, 0.08, 3.35, false);
      vom.rotation.y = side * -Math.PI * 0.25;
      this.stageRoot.add(vom);
    });

    // Overhead main rigging trusses + volumetric beams
    this.beamsGroup = new THREE.Group();
    const trussMat = new THREE.MeshStandardMaterial({
      color: 0x202633,
      roughness: 0.5,
      metalness: 0.8,
    });
    [0.85, -1.85].forEach((bz) => {
      this.beamsGroup.add(makeBox(8.8, 0.05, 0.05, trussMat, 0, 5.15, bz, false));
      this.beamsGroup.add(makeBox(8.8, 0.05, 0.05, trussMat, 0, 4.92, bz, false));
      for (let tx = -4.2; tx <= 4.2; tx += 0.65) {
        this.beamsGroup.add(makeBox(0.025, 0.24, 0.025, trussMat, tx, 5.035, bz, false));
      }
    });

    const lampConfigs = [
      { from: [-2.4, 4.86, 0.85], to: [-0.62, 1.48, -3.02], color: 0xffd27a, rTop: 0.08, rBot: 0.86, op: 0.16 },
      { from: [-0.1, 4.86, 0.85], to: [-0.55, 0.12, -1.02], color: 0xffe4b5, rTop: 0.1, rBot: 1.85, op: 0.09 },
      { from: [2.75, 4.86, -0.55], to: [2.05, 0.22, -1.35], color: 0xffc682, rTop: 0.09, rBot: 1.5, op: 0.09 },
      { from: [-3.6, 4.86, -1.2], to: [-2.85, 0.25, -2.45], color: 0xbae6fd, rTop: 0.08, rBot: 1.15, op: 0.075 },
    ];
    const housingMat = new THREE.MeshStandardMaterial({
      color: 0x131922,
      roughness: 0.36,
      metalness: 0.84,
    });

    lampConfigs.forEach((cfg) => {
      const pFrom = new THREE.Vector3(cfg.from[0], cfg.from[1], cfg.from[2]);
      const pTo = new THREE.Vector3(cfg.to[0], cfg.to[1], cfg.to[2]);
      const dir = new THREE.Vector3().subVectors(pTo, pFrom);
      const len = dir.length();
      const mid = new THREE.Vector3().addVectors(pFrom, pTo).multiplyScalar(0.5);

      const lamp = new THREE.Group();
      lamp.position.copy(pFrom);
      lamp.lookAt(pTo);
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.11, 0.26, 12),
        housingMat,
      );
      body.rotation.x = Math.PI / 2;
      const lens = new THREE.Mesh(
        new THREE.CircleGeometry(0.088, 12),
        new THREE.MeshBasicMaterial({ color: cfg.color }),
      );
      lens.position.z = 0.132;
      lamp.add(body, lens);
      this.beamsGroup.add(lamp);

      const beam = createSoftBeamMaterial(cfg.color, cfg.op);
      this.beamUniformsList.push(beam);
      const cone = new THREE.Mesh(
        new THREE.CylinderGeometry(cfg.rTop, cfg.rBot, len, 28, 1, true),
        beam.mat,
      );
      cone.position.copy(mid);
      cone.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, -1, 0),
        dir.clone().normalize(),
      );
      cone.userData.nonSelectable = true;
      this.beamsGroup.add(cone);
    });
    this.stageRoot.add(this.beamsGroup);

    // Toggleable TBJT Light Plot bars (1-10), Sightlines, and Prosenium Masking
    this.lightPlotGroup = buildTBJTLightPlotOverlay();
    this.stageRoot.add(this.lightPlotGroup);

    this.sightlinesGroup = buildSightlineCones();
    this.stageRoot.add(this.sightlinesGroup);

    this.proseniumMaskGroup = buildProseniumMask();
    this.stageRoot.add(this.proseniumMaskGroup);

    // Floor glow pools (offset >= 0.02 on Y to prevent Z-fighting)
    this.glowPoolsGroup = new THREE.Group();
    const gTex = makeRadialGlowTexture();
    const addGlowPool = (
      x: number,
      y: number,
      z: number,
      sx: number,
      sz: number,
      col: number,
      op: number,
    ) => {
      const mat = new THREE.MeshBasicMaterial({
        map: gTex,
        color: col,
        transparent: true,
        opacity: op,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      this.glowPoolMats.push({ mat, baseOp: op });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), mat);
      p.rotation.x = -Math.PI / 2;
      p.position.set(x, y, z);
      p.userData.nonSelectable = true;
      this.glowPoolsGroup.add(p);
    };
    addGlowPool(-0.55, 0.125, -1.05, 4.4, 3.8, 0xffc970, 0.22);
    addGlowPool(-0.62, 0.126, -2.55, 2.2, 1.4, 0xffd27a, 0.24);
    addGlowPool(2.05, 0.225, -1.35, 2.8, 2.8, 0xffae66, 0.22);
    addGlowPool(-3.0, 0.125, -2.35, 2.1, 2.1, 0x93c5fd, 0.13);
    this.stageRoot.add(this.glowPoolsGroup);
  }

  private buildFloors(aniso: number) {
    const tegel = makeTegelTextures(aniso);
    const livingMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tegel.diff,
      bumpMap: tegel.bump,
      bumpScale: 0.008,
      roughness: 0.56,
      metalness: 0.05,
    });
    const livingFloor = makeBox(4.8, 0.1, 4.5, livingMat, -1.2, 0.05, -0.85, false);
    livingFloor.userData.nonSelectable = true;
    this.stageRoot.add(livingFloor);

    // Timber riser fascia trim
    this.stageRoot.add(
      makeBox(4.84, 0.105, 0.045, this.sharedMats.teakDark, -1.2, 0.052, 1.41, false),
    );
    this.stageRoot.add(
      makeBox(0.045, 0.105, 4.54, this.sharedMats.teakDark, -3.61, 0.052, -0.85, false),
    );

    // Omah Gandok (+20 cm level riser) terracotta floor
    const terra = makeTerracottaTextures(aniso);
    const gandokMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: terra.diff,
      bumpMap: terra.bump,
      bumpScale: 0.01,
      roughness: 0.62,
      metalness: 0.04,
    });
    const gandokFloor = makeBox(2.0, 0.2, 4.0, gandokMat, 2.2, 0.1, -1.1, false);
    gandokFloor.userData.nonSelectable = true;
    this.stageRoot.add(gandokFloor);
    this.stageRoot.add(
      makeBox(0.045, 0.205, 4.04, this.sharedMats.teakDark, 1.19, 0.102, -1.1, false),
    );
    this.stageRoot.add(
      makeBox(2.04, 0.205, 0.045, this.sharedMats.teakDark, 2.2, 0.102, 0.91, false),
    );

    // Stage spike marks
    this.spikesGroup = new THREE.Group();
    const spkLiving = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.65,
    });
    this.spikesGroup.add(makeBox(4.8, 0.012, 0.022, spkLiving, -1.2, 0.108, 1.39, false));
    this.spikesGroup.add(makeBox(0.022, 0.012, 4.5, spkLiving, -3.59, 0.108, -0.85, false));
    this.spikesGroup.add(makeBox(2.02, 0.012, 0.022, spkLiving, 2.2, 0.208, 0.89, false));
    this.spikesGroup.add(makeBox(0.022, 0.012, 4.02, spkLiving, 1.21, 0.208, -1.1, false));
    this.stageRoot.add(this.spikesGroup);

    // Classic rug under coffee table (offset >= 0.02 from floor via thin height)
    const rugMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: makeRugTexture(aniso),
      roughness: 0.96,
      metalness: 0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const rug = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.016, 1.85), rugMat);
    rug.position.set(-0.56, 0.108, -1.18);
    rug.receiveShadow = true;
    rug.userData.nonSelectable = true;
    this.stageRoot.add(rug);

    const gandokAnchor = new THREE.Object3D();
    gandokAnchor.position.set(2.3, 0.22, 0.85);
    this.stageRoot.add(gandokAnchor);
    this.addLabel(gandokAnchor, 'Gandok (+20 cm)', 'mod', 0.25);

    this.terasFloor = makeBox(
      1.36,
      0.08,
      0.88,
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: makeAndesiteTexture(aniso),
        roughness: 0.9,
      }),
      0,
      -0.06,
      -0.49,
      false,
    );
    this.terasFloor.userData.nonSelectable = true;
  }

  private buildWallsAndDoors(aniso: number) {
    this.seamsGroup = new THREE.Group();
    this.seamsGroup.visible = this.toggles.seams;
    this.stageRoot.add(this.seamsGroup);

    // D1: Window wall + pleated curtains
    const d1Group = new THREE.Group();
    d1Group.position.set(-1.8, 0.1, -3.1);
    d1Group.add(makeBox(0.16, 2.4, 0.09, this.sharedMats.wallTop, -0.52, 1.2, 0));
    d1Group.add(makeBox(0.16, 2.4, 0.09, this.sharedMats.wallTop, 0.52, 1.2, 0));
    d1Group.add(makeBox(0.88, 0.72, 0.09, this.sharedMats.wallBot, 0, 0.36, 0));
    d1Group.add(makeBox(0.88, 0.4, 0.09, this.sharedMats.wallTop, 0, 2.2, 0));
    d1Group.add(makeBox(1.22, 0.075, 0.13, this.sharedMats.teakDark, 0, 2.362, 0.012, false));
    d1Group.add(makeBox(1.22, 0.1, 0.125, this.sharedMats.teakDark, 0, 0.05, 0.01, false));
    d1Group.add(makeBox(0.18, 0.055, 0.135, this.sharedMats.teak, -0.51, 0.91, 0.014, false));
    d1Group.add(makeBox(0.18, 0.055, 0.135, this.sharedMats.teak, 0.51, 0.91, 0.014, false));
    d1Group.add(makeBox(0.98, 0.055, 0.18, this.sharedMats.teak, 0, 0.73, 0.04));
    d1Group.add(makeBox(0.96, 0.06, 0.14, this.sharedMats.teakDark, 0, 2.0, 0.01));
    d1Group.add(makeBox(0.06, 1.3, 0.14, this.sharedMats.teakDark, -0.44, 1.36, 0.01));
    d1Group.add(makeBox(0.06, 1.3, 0.14, this.sharedMats.teakDark, 0.44, 1.36, 0.01));
    d1Group.add(makeBox(0.035, 1.24, 0.06, this.sharedMats.teak, 0, 1.36, 0.015));
    d1Group.add(makeBox(0.84, 0.035, 0.06, this.sharedMats.teak, 0, 1.38, 0.015));
    d1Group.add(makeBox(0.84, 0.025, 0.04, this.sharedMats.teak, 0, 1.72, 0.015));
    d1Group.add(makeBox(0.84, 1.22, 0.02, this.sharedMats.glassGlow, 0, 1.36, -0.025, false));

    const curtMat = new THREE.MeshStandardMaterial({
      color: '#9c7c5c',
      map: this.sharedMats.fabricTex,
      bumpMap: this.sharedMats.fabricBump,
      bumpScale: 0.008,
      roughness: 0.94,
    });
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 1.18, 10),
      this.sharedMats.brass,
    );
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, 2.1, 0.105);
    d1Group.add(rod);
    const fL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), this.sharedMats.brass);
    fL.position.set(-0.6, 2.1, 0.105);
    const fR = fL.clone();
    fR.position.x = 0.6;
    d1Group.add(fL, fR);
    const cL = makePleatedCurtain(0.28, 1.48, 4, curtMat);
    cL.position.set(-0.36, 1.33, 0.1);
    const cR = makePleatedCurtain(0.28, 1.48, 4, curtMat);
    cR.position.set(0.36, 1.33, 0.1);
    d1Group.add(cL, cR);
    this.stageRoot.add(d1Group);
    this.addExplodeTarget(d1Group, -0.35, 0, -0.55);
    this.addLabel(d1Group, 'D1 · Jendela & Korden (10 kg)', 'mod', 2.65);
    this.registerEditable({
      id: 'd1',
      name: 'D1 — Dinding Jendela & Korden',
      meta: '120×240 cm · ~10 kg',
      desc: 'Dinding acian dua-warna dengan jendela klasik, ambang kayu, dan korden lipit pada batang kuningan.',
      group: 'set',
      obj: d1Group,
      colorMeshes: [],
      defaultColor: this.wallColors.wallTop,
      lockedPos: true,
    });

    // D2: Dynamic Calendar 2020 + Flashback Halo + Clock + Faded Photo Trace
    const d2Group = new THREE.Group();
    d2Group.position.set(-0.6, 0.1, -3.1);
    d2Group.add(makeDetailedWall(1.2, 2.4, 0.09, false, this.sharedMats));
    d2Group.add(
      makeBox(
        0.38,
        0.26,
        0.008,
        new THREE.MeshStandardMaterial({ color: '#d4c6ab', roughness: 0.96 }),
        0.35,
        1.48,
        0.048,
        false,
      ),
    );

    const calData = makeCalendarTexture(ACTS.babak1.calendar, aniso);
    this.calendarCanvas = calData.canvas;
    this.calendarTexture = calData.texture;
    const calBack = makeBox(0.5, 0.62, 0.014, this.sharedMats.teakDark, -0.06, 1.5, 0.052, false);
    const calMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.58),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: this.calendarTexture, roughness: 0.48 }),
    );
    calMesh.position.set(-0.06, 1.5, 0.062);

    this.calendarFrameHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 0.7),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide,
      }),
    );
    this.calendarFrameHalo.position.set(-0.06, 1.5, 0.05);
    this.calendarFrameHalo.visible = false;
    d2Group.add(this.calendarFrameHalo, calBack, calMesh);

    const clkRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.016, 8, 20),
      this.sharedMats.teakDark,
    );
    clkRim.position.set(0.37, 2.12, 0.056);
    const clkFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.102, 20),
      new THREE.MeshStandardMaterial({ color: '#f8f0dc', roughness: 0.55 }),
    );
    clkFace.position.set(0.37, 2.12, 0.058);
    d2Group.add(
      clkRim,
      clkFace,
      makeBox(0.012, 0.065, 0.006, this.sharedMats.metalDark, 0.37, 2.14, 0.063, false),
      makeBox(0.055, 0.01, 0.006, this.sharedMats.metalDark, 0.39, 2.12, 0.063, false),
      makeBox(
        0.06,
        0.09,
        0.02,
        new THREE.MeshStandardMaterial({ color: '#e7e0d2', roughness: 0.4 }),
        -0.46,
        1.18,
        0.054,
        false,
      ),
    );
    this.stageRoot.add(d2Group);
    this.addExplodeTarget(d2Group, 0, 0, -0.65);
    this.addLabel(d2Group, 'D2 · Kalender 2020 (11 kg)', 'mod', 2.65);
    this.registerEditable({
      id: 'd2',
      name: 'D2 — Dinding Kalender 2020',
      meta: '120×240 cm · ~11 kg',
      desc: 'Fokus Profile Special TBJT. Halaman kalender ikut berganti antar babak sebagai penanda flashback 3 bulan!',
      group: 'set',
      obj: d2Group,
      colorMeshes: [],
      defaultColor: this.wallColors.wallTop,
      lockedPos: true,
    });

    // D3: Jepara Painting with ornate carved teak corner medallions
    const d3Group = new THREE.Group();
    d3Group.position.set(0.6, 0.1, -3.1);
    d3Group.add(makeDetailedWall(1.2, 2.4, 0.09, false, this.sharedMats));
    const frameGroup = new THREE.Group();
    frameGroup.position.set(0, 1.6, 0.068);
    frameGroup.add(makeBox(1.08, 0.74, 0.045, this.sharedMats.teakDark, 0, 0, 0));
    frameGroup.add(makeBox(0.98, 0.64, 0.032, this.sharedMats.brass, 0, 0, 0.012, false));
    // 4 carved corner medallions (Jepara ukiran accent)
    [
      [-0.51, 0.34],
      [0.51, 0.34],
      [-0.51, -0.34],
      [0.51, -0.34],
    ].forEach(([cx, cy]) => {
      const med = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.036, 12),
        this.sharedMats.brass,
      );
      med.rotation.x = Math.PI / 2;
      med.position.set(cx, cy, 0.02);
      frameGroup.add(med);
    });
    const pData = makeJeparaPaintingTexture(this.paintingId, aniso);
    this.paintingCanvas = pData.canvas;
    this.paintingTexture = pData.texture;
    const artPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.58),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: this.paintingTexture, roughness: 0.58 }),
    );
    artPlane.position.z = 0.029;
    frameGroup.add(artPlane);
    d3Group.add(frameGroup);
    this.stageRoot.add(d3Group);
    this.addExplodeTarget(d3Group, 0.35, 0, -0.55);
    this.addLabel(d3Group, 'D3 · Lukisan Jepara (11 kg)', 'mod', 2.65);
    this.registerEditable({
      id: 'd3',
      name: 'D3 — Dinding Lukisan Jepara',
      meta: '120×240 cm · ~11 kg',
      desc: 'Identitas khas Jepara dengan bingkai jati ukir & list kuningan. Ganti antara 3 opsi lukisan di panel Kontrol.',
      group: 'set',
      obj: d3Group,
      colorMeshes: [],
      defaultColor: this.wallColors.wallTop,
      lockedPos: true,
    });

    // D0: Entrance door (Serong 45° default)
    this.d0Group = new THREE.Group();
    this.d0Group.add(this.terasFloor);
    this.d0Group.add(makeBox(0.11, 2.4, 0.09, this.sharedMats.wallTop, -0.545, 1.2, 0));
    this.d0Group.add(makeBox(0.11, 2.4, 0.09, this.sharedMats.wallTop, 0.545, 1.2, 0));
    this.d0Group.add(makeBox(1.0, 0.34, 0.09, this.sharedMats.wallTop, 0, 2.23, 0));
    this.d0Group.add(makeBox(1.22, 0.075, 0.13, this.sharedMats.teakDark, 0, 2.362, 0.012, false));
    this.d0Group.add(makeBox(1.08, 0.065, 0.15, this.sharedMats.teakDark, 0, 2.04, 0.01));
    this.d0Group.add(makeBox(0.065, 2.07, 0.15, this.sharedMats.teakDark, -0.52, 1.035, 0.01));
    this.d0Group.add(makeBox(0.065, 2.07, 0.15, this.sharedMats.teakDark, 0.52, 1.035, 0.01));
    this.d0Group.add(makeBox(0.96, 0.21, 0.02, this.sharedMats.glassGlow, 0, 2.2, -0.01, false));
    this.d0Group.add(makeBox(0.03, 0.21, 0.05, this.sharedMats.teakDark, -0.16, 2.2, 0.01, false));
    this.d0Group.add(makeBox(0.03, 0.21, 0.05, this.sharedMats.teakDark, 0.22, 2.2, 0.01, false));
    this.d0Group.add(makeBox(0.045, 2.0, 0.1, this.sharedMats.teakDark, 0.29, 1.0, 0.01));
    this.d0Group.add(makeBox(0.2, 1.02, 0.02, this.sharedMats.glassGlow, 0.4, 1.48, 0, false));
    this.d0Group.add(makeBox(0.2, 0.025, 0.045, this.sharedMats.teakDark, 0.4, 1.48, 0.01, false));
    this.d0Group.add(makeBox(0.2, 0.025, 0.045, this.sharedMats.teakDark, 0.4, 1.74, 0.01, false));
    this.d0Group.add(makeBox(0.2, 0.94, 0.055, this.sharedMats.wallBot, 0.4, 0.47, 0));

    this.d0DoorPivot = new THREE.Group();
    this.d0DoorPivot.position.set(-0.49, 0, 0.02);
    const d0Leaf = makeBox(0.76, 1.98, 0.055, this.sharedMats.teak, 0.38, 0.99, 0);
    this.d0DoorPivot.add(d0Leaf);
    [1.46, 0.56].forEach((py) => {
      this.d0DoorPivot.add(makeBox(0.56, 0.64, 0.018, this.sharedMats.teakDark, 0.38, py, 0.024, false));
      this.d0DoorPivot.add(makeBox(0.48, 0.56, 0.014, this.sharedMats.teak, 0.38, py, 0.032, false));
    });
    this.d0DoorPivot.add(makeBox(0.045, 0.18, 0.01, this.sharedMats.brass, 0.67, 0.98, 0.034, false));
    const hKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), this.sharedMats.brass);
    hKnob.position.set(0.67, 1.0, 0.058);
    this.d0DoorPivot.add(hKnob);
    this.d0Group.add(this.d0DoorPivot);

    const d0Canopy = makeBox(1.34, 0.045, 0.54, this.sharedMats.canopy, 0, 2.42, -0.26);
    d0Canopy.rotation.x = -0.18;
    this.d0Group.add(d0Canopy);
    const pBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
    );
    pBulb.position.set(0, 2.3, -0.28);
    this.d0Group.add(pBulb);

    const matSabut = makeBox(
      0.66,
      0.018,
      0.38,
      new THREE.MeshStandardMaterial({ color: '#78552b', roughness: 0.98 }),
      -0.05,
      0.009,
      0.28,
      false,
    );
    const s1 = makeBox(
      0.09,
      0.018,
      0.22,
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.85 }),
      -0.2,
      0.024,
      0.26,
      false,
    );
    s1.rotation.y = 0.25;
    const s2 = s1.clone();
    s2.position.set(-0.08, 0.024, 0.3);
    s2.rotation.y = -0.12;
    this.d0Group.add(matSabut, s1, s2);
    this.stageRoot.add(this.d0Group);

    this.d0CornerPost = makeBox(0.12, 2.44, 0.12, this.sharedMats.teakDark, -2.4, 1.32, -3.1);
    this.stageRoot.add(this.d0CornerPost);
    this.addLabel(this.d0Group, 'D0 · Pintu Masuk (14 kg)', 'mod', 2.72);
    this.registerEditable({
      id: 'd0',
      name: 'D0 — Pintu Masuk 1 Daun',
      meta: '120×240 cm · ~14 kg',
      desc: 'Default serong 45° agar berbeda orientasi dari G1. Lengkap side-lite kaca, kanopi luar, keset & sandal.',
      group: 'set',
      obj: this.d0Group,
      colorMeshes: [d0Leaf],
      defaultColor: this.wallColors.wood,
      lockedPos: true,
    });

    // Meja Baskom Wisuh + Hand Sanitizer (protokol pandemi 2020)
    this.wisuhGroup = new THREE.Group();
    this.wisuhGroup.position.set(-3.36, 0.1, -1.96);
    this.wisuhGroup.add(makeBox(0.46, 0.035, 0.34, this.sharedMats.teak, 0, 0.5, 0));
    [
      [-0.19, -0.13],
      [0.19, -0.13],
      [-0.19, 0.13],
      [0.19, 0.13],
    ].forEach(([lx, lz]) => {
      const leg = makeTurnedLeg(0.49, 0.024, 0.018, this.sharedMats.teakDark);
      leg.position.set(lx, 0, lz);
      this.wisuhGroup.add(leg);
    });
    const bPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.11, 0),
      new THREE.Vector2(0.16, 0.1),
      new THREE.Vector2(0.18, 0.11),
      new THREE.Vector2(0.16, 0.12),
      new THREE.Vector2(0.145, 0.1),
      new THREE.Vector2(0.1, 0.02),
      new THREE.Vector2(0, 0.02),
    ];
    const basin = new THREE.Mesh(
      new THREE.LatheGeometry(bPts, 20),
      new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.25, metalness: 0.2 }),
    );
    basin.position.set(-0.04, 0.52, 0);
    basin.castShadow = true;
    this.wisuhGroup.add(basin);
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(0.135, 16),
      new THREE.MeshStandardMaterial({
        color: '#7dd3fc',
        transparent: true,
        opacity: 0.72,
        roughness: 0.12,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(-0.04, 0.59, 0);
    this.wisuhGroup.add(water);
    const sb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.034, 0.12, 12),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }),
    );
    sb.position.set(0.15, 0.58, 0.04);
    const pump = makeBox(0.018, 0.035, 0.04, this.sharedMats.metalDark, 0.15, 0.65, 0.05, false);
    this.wisuhGroup.add(sb, pump);
    this.stageRoot.add(this.wisuhGroup);
    this.registerEditable({
      id: 'wisuh',
      name: 'Baskom Wisuh & Sabun',
      meta: 'Penanda Pandemi 2020',
      desc: 'Baskom enamel biru berisi air + botol sabun pompa di samping D0 (disebut Tatik pada naskah hal. 1).',
      group: 'prop',
      obj: this.wisuhGroup,
      colorMeshes: [basin],
      defaultColor: '#0369a1',
    });

    // G1: Inner door (no exterior roof!) + warm lit hallway + Batik Kawung curtain
    const g1Group = new THREE.Group();
    g1Group.position.set(1.7, 0.2, -3.1);
    g1Group.add(makeBox(0.14, 2.4, 0.09, this.sharedMats.wallGandokTop, -0.43, 1.2, 0));
    g1Group.add(makeBox(0.14, 2.4, 0.09, this.sharedMats.wallGandokTop, 0.43, 1.2, 0));
    g1Group.add(makeBox(0.76, 0.22, 0.09, this.sharedMats.wallGandokTop, 0, 2.29, 0));
    g1Group.add(makeBox(0.88, 0.065, 0.14, this.sharedMats.teakDark, 0, 1.93, 0.02));
    g1Group.add(makeBox(0.065, 1.96, 0.14, this.sharedMats.teakDark, -0.4, 0.98, 0.02));
    g1Group.add(makeBox(0.065, 1.96, 0.14, this.sharedMats.teakDark, 0.4, 0.98, 0.02));
    g1Group.add(makeBox(0.74, 0.24, 0.03, this.sharedMats.rosterGlow, 0, 2.08, -0.02, false));
    for (let i = -3; i <= 3; i++) {
      g1Group.add(
        makeBox(0.025, 0.24, 0.065, this.sharedMats.teakDark, i * 0.105, 2.08, 0.02, false),
      );
    }
    const hallMat = new THREE.MeshStandardMaterial({
      color: '#472d1c',
      emissive: '#92400e',
      emissiveIntensity: 0.35,
      roughness: 0.92,
      side: THREE.BackSide,
    });
    const hallBox = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.2, 0.85), hallMat);
    hallBox.position.set(0, 1.1, -0.46);
    hallBox.userData.nonSelectable = true;
    g1Group.add(hallBox);

    this.g1DoorPivot = new THREE.Group();
    this.g1DoorPivot.position.set(-0.37, 0, 0.01);
    const g1Leaf = makeBox(0.74, 1.9, 0.05, this.sharedMats.teak, 0.37, 0.95, 0);
    this.g1DoorPivot.add(g1Leaf);
    this.g1DoorPivot.add(makeBox(0.56, 0.52, 0.018, this.sharedMats.teakDark, 0.37, 0.42, 0.022, false));
    for (let l = 0; l < 8; l++) {
      const slat = makeBox(
        0.54,
        0.024,
        0.045,
        this.sharedMats.teakDark,
        0.37,
        0.96 + l * 0.095,
        0.018,
        false,
      );
      slat.rotation.x = 0.45;
      this.g1DoorPivot.add(slat);
    }
    const gKnob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), this.sharedMats.brass);
    gKnob.position.set(0.66, 0.94, 0.052);
    this.g1DoorPivot.add(gKnob);
    g1Group.add(this.g1DoorPivot);

    const batikRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.86, 8),
      this.sharedMats.brass,
    );
    batikRod.rotation.z = Math.PI / 2;
    batikRod.position.set(0, 1.94, 0.11);
    g1Group.add(batikRod);
    const batikCurt = makePleatedCurtain(
      0.32,
      1.84,
      5,
      new THREE.MeshStandardMaterial({
        map: makeBatikTexture('#471f12', '#d9a45c', aniso),
        roughness: 0.9,
      }),
    );
    batikCurt.position.set(-0.26, 0.99, 0.11);
    g1Group.add(batikCurt);
    this.stageRoot.add(g1Group);
    this.addExplodeTarget(g1Group, 0.55, 0, -0.35);
    this.addLabel(g1Group, 'G1 · Pintu Dalam (13 kg)', 'mod', 2.48);
    this.registerEditable({
      id: 'g1',
      name: 'G1 — Pintu Dalam + Lorong + Roster',
      meta: '100×240 cm · ~13 kg',
      desc: 'Pintu ruang dalam menuju kamar/dapur tanpa atap genteng luar. Lengkap lorong hangat, roster kayu & tirai batik.',
      group: 'set',
      obj: g1Group,
      colorMeshes: [g1Leaf],
      defaultColor: this.wallColors.wood,
      lockedPos: true,
    });

    // G2: Gandok side wall + brass sconce + timber shelf
    const g2Group = new THREE.Group();
    g2Group.position.set(2.7, 0.2, -3.1);
    g2Group.add(makeDetailedWall(1.0, 2.4, 0.09, true, this.sharedMats));
    g2Group.add(makeBox(0.09, 0.14, 0.04, this.sharedMats.brass, 0, 1.92, 0.06, false));
    g2Group.add(makeBox(0.025, 0.025, 0.12, this.sharedMats.brass, 0, 1.92, 0.1, false));
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.11, 12, 1, true),
      new THREE.MeshStandardMaterial({
        color: '#fef3c7',
        emissive: 0xf59e0b,
        emissiveIntensity: 0.85,
        side: THREE.DoubleSide,
      }),
    );
    shade.position.set(0, 1.99, 0.14);
    g2Group.add(shade);
    g2Group.add(makeBox(0.62, 0.032, 0.16, this.sharedMats.teak, 0, 1.38, 0.12));
    const tin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.13, 12),
      new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.4, metalness: 0.3 }),
    );
    tin.position.set(-0.16, 1.46, 0.12);
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.1, 10),
      new THREE.MeshStandardMaterial({ color: '#fef9c3', transparent: true, opacity: 0.8 }),
    );
    jar.position.set(0.12, 1.445, 0.12);
    g2Group.add(tin, jar);
    this.stageRoot.add(g2Group);
    this.addExplodeTarget(g2Group, 0.78, 0, -0.35);
    this.addLabel(g2Group, 'G2 · Gandok (9 kg)', 'mod', 2.48);
    this.registerEditable({
      id: 'g2',
      name: 'G2 — Dinding Samping Gandok',
      meta: '100×240 cm · ~9 kg',
      desc: 'Dinding interior kanan dengan lampu dinding sconce kuningan & rak ambalan kecil.',
      group: 'set',
      obj: g2Group,
      colorMeshes: [],
      defaultColor: '#d7c6a8',
      lockedPos: true,
    });

    // LM: Interior Crown Molding
    const crownGroup = new THREE.Group();
    crownGroup.position.set(2.2, 2.66, -3.02);
    crownGroup.add(makeBox(2.08, 0.1, 0.18, this.sharedMats.teakDark, 0, 0.01, 0));
    crownGroup.add(makeBox(2.14, 0.055, 0.24, this.sharedMats.teak, 0, 0.085, 0.03));
    [-0.86, 0, 0.86].forEach((cx) => {
      crownGroup.add(makeBox(0.075, 0.11, 0.14, this.sharedMats.teak, cx, -0.06, 0.02, false));
    });
    this.stageRoot.add(crownGroup);
    this.addExplodeTarget(crownGroup, 0.65, 0.5, -0.35);
    this.registerEditable({
      id: 'lm',
      name: 'LM — Lis Mahkota Plafon Dalam',
      meta: '200×18 cm · ~4 kg',
      desc: 'Bingkai plafon interior berundak di atas G1–G2 pengganti atap genteng luar (hemat ~17 kg).',
      group: 'set',
      obj: crownGroup,
      colorMeshes: [],
      defaultColor: this.wallColors.wood,
      lockedPos: true,
    });

    const seamMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    [-2.4, -1.2, 0.0, 1.2, 2.2, 3.2].forEach((sx) => {
      this.seamsGroup.add(makeBox(0.015, 2.48, 0.015, seamMat, sx, 1.38, -3.03, false));
    });
  }

  private buildFurnitureAndProps(aniso: number) {
    // 1. Sofa 3-seater
    const sofaBuilt = buildClassicSofa(3, 1.94, this.sharedMats);
    sofaBuilt.group.position.set(-0.76, 0.1, -2.02);
    const p1 = makeRoundedCushion(0.32, 0.3, 0.1, 0.04, this.sharedMats.pillowBatik);
    p1.position.set(-0.72, 0.56, -0.09);
    p1.rotation.set(-0.22, 0.32, 0.1);
    const p2 = makeRoundedCushion(0.3, 0.28, 0.1, 0.04, this.sharedMats.pillowGold);
    p2.position.set(0.7, 0.55, -0.09);
    p2.rotation.set(-0.2, -0.35, -0.08);
    sofaBuilt.group.add(p1, p2);
    this.stageRoot.add(sofaBuilt.group);
    this.registerEditable({
      id: 'sofa',
      name: 'Sofa 3-Seater',
      meta: 'Mebel Utama Ruang Tamu',
      desc: 'Sofa klasik 3 bantalan dengan lengan kayu jati & bantal batik. Opsi A disewa di Solo.',
      group: 'prop',
      obj: sofaBuilt.group,
      colorMeshes: sofaBuilt.seatMeshes,
      defaultColor: '#8f311b',
    });

    // 2. Kursi Kiri
    const cL = buildClassicSofa(1, 0.78, this.sharedMats);
    cL.group.position.set(-1.54, 0.1, -0.66);
    cL.group.rotation.y = 1.08;
    this.stageRoot.add(cL.group);
    this.registerEditable({
      id: 'kursi_kiri',
      name: 'Kursi Tunggal Kiri',
      meta: 'Mebel Ruang Tamu',
      desc: 'Dihadapkan serong ke tengah agar blocking dialog terbuka ke 3 sisi tribun TBJT.',
      group: 'prop',
      obj: cL.group,
      colorMeshes: cL.seatMeshes,
      defaultColor: '#8f311b',
    });

    // 3. Kursi Kanan (Riya)
    const cR = buildClassicSofa(1, 0.78, this.sharedMats);
    cR.group.position.set(0.64, 0.1, -0.96);
    cR.group.rotation.y = -0.82;
    this.stageRoot.add(cR.group);
    this.registerEditable({
      id: 'kursi_kanan',
      name: 'Kursi Tunggal Kanan (Riya)',
      meta: 'Mebel Ruang Tamu',
      desc: 'Posisi khusus Riya agar siluet perut hamil terbaca jelas dari Tribun Depan & Kanan.',
      group: 'prop',
      obj: cR.group,
      colorMeshes: cR.seatMeshes,
      defaultColor: '#8f311b',
    });

    // 4. Coffee Table + ALL Script Props
    const tbl = new THREE.Group();
    tbl.position.set(-0.56, 0.1, -0.98);
    const tblTop = makeBox(
      1.12,
      0.048,
      0.62,
      new THREE.MeshStandardMaterial({ color: '#1f2530', roughness: 0.42, metalness: 0.08 }),
      0,
      0.42,
      0,
    );
    tbl.add(tblTop);
    tbl.add(makeBox(1.16, 0.032, 0.66, this.sharedMats.teakDark, 0, 0.39, 0));
    tbl.add(makeBox(0.92, 0.02, 0.42, this.sharedMats.teak, 0, 0.16, 0));
    [
      [-0.48, -0.24],
      [0.48, -0.24],
      [-0.48, 0.24],
      [0.48, 0.24],
    ].forEach(([lx, lz]) => {
      const leg = makeTurnedLeg(0.39, 0.032, 0.02, this.sharedMats.teakDark);
      leg.position.set(lx, 0, lz);
      tbl.add(leg);
    });

    // Kardus kue Mbak Olip
    tbl.add(makeBox(0.25, 0.095, 0.2, this.sharedMats.cardboard, -0.32, 0.49, -0.06));
    tbl.add(
      makeBox(
        0.26,
        0.015,
        0.21,
        new THREE.MeshStandardMaterial({ color: '#a67b46', roughness: 0.9 }),
        -0.32,
        0.542,
        -0.06,
        false,
      ),
    );
    // Pecel horog-horog: daun pisang, kertas minyak, sendok plastik
    tbl.add(makeBox(0.2, 0.012, 0.15, this.sharedMats.bananaLeaf, -0.3, 0.45, 0.17, false));
    tbl.add(
      makeBox(
        0.15,
        0.016,
        0.11,
        new THREE.MeshStandardMaterial({ color: '#dfc38d', roughness: 0.85 }),
        -0.3,
        0.462,
        0.17,
        false,
      ),
    );
    tbl.add(
      makeBox(
        0.11,
        0.008,
        0.016,
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }),
        -0.25,
        0.474,
        0.2,
        false,
      ),
    );
    // Amplop SP Bank + cap merah + uang
    tbl.add(
      makeBox(
        0.22,
        0.014,
        0.15,
        new THREE.MeshStandardMaterial({ color: '#8f5522', roughness: 0.85 }),
        0.1,
        0.452,
        0.1,
      ),
    );
    tbl.add(
      makeBox(
        0.038,
        0.008,
        0.038,
        new THREE.MeshStandardMaterial({ color: '#dc2626' }),
        0.16,
        0.461,
        0.12,
        false,
      ),
    );
    tbl.add(
      makeBox(
        0.12,
        0.012,
        0.06,
        new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.8 }),
        0.0,
        0.451,
        0.19,
        false,
      ),
    );
    // Remote TV
    tbl.add(
      makeBox(
        0.045,
        0.016,
        0.15,
        new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.5 }),
        -0.06,
        0.452,
        -0.16,
        false,
      ),
    );
    // Sertifikat Sanggar Srimuji (highlighted in Babak 2 & 3)
    this.certMesh = new THREE.Group();
    this.certMesh.position.set(0.18, 0.454, -0.1);
    this.certMesh.add(
      makeBox(0.22, 0.016, 0.155, new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.65 }), 0, 0, 0),
    );
    const certPaper = new THREE.Mesh(
      new THREE.PlaneGeometry(0.19, 0.13),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: makeCertificateTexture(aniso), roughness: 0.6 }),
    );
    certPaper.rotation.x = -Math.PI / 2;
    certPaper.position.y = 0.01;
    this.certMesh.add(certPaper);
    tbl.add(this.certMesh);

    // Aqua bottle
    const aqPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.034, 0),
      new THREE.Vector2(0.034, 0.09),
      new THREE.Vector2(0.028, 0.11),
      new THREE.Vector2(0.033, 0.13),
      new THREE.Vector2(0.016, 0.175),
      new THREE.Vector2(0.016, 0.19),
      new THREE.Vector2(0, 0.19),
    ];
    const aqua = new THREE.Mesh(
      new THREE.LatheGeometry(aqPts, 14),
      new THREE.MeshStandardMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.72,
        roughness: 0.16,
      }),
    );
    aqua.position.set(0.41, 0.445, 0.11);
    const aqLbl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0345, 0.0345, 0.048, 12),
      new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35 }),
    );
    aqLbl.position.set(0.41, 0.515, 0.11);
    const aqCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.018, 10),
      new THREE.MeshStandardMaterial({ color: '#1d4ed8' }),
    );
    aqCap.position.set(0.41, 0.635, 0.11);
    tbl.add(aqua, aqLbl, aqCap);

    // Ceramic tea cup
    const saucer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.034, 0.012, 12),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }),
    );
    saucer.position.set(0.36, 0.451, -0.14);
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.026, 0.052, 12),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }),
    );
    cup.position.set(0.36, 0.482, -0.14);
    tbl.add(saucer, cup);

    this.stageRoot.add(tbl);
    this.registerEditable({
      id: 'meja_tamu',
      name: 'Meja Tamu + Properti Naskah',
      meta: 'Tanpa Kaca (Aman L300)',
      desc: 'Kardus kue Olip, pecel horog-horog (daun pisang & kertas minyak), amplop SP Bank, uang, remote TV, sertifikat Sanggar Srimuji, Aqua & kopi.',
      group: 'prop',
      obj: tbl,
      colorMeshes: [tblTop],
      defaultColor: '#1f2530',
    });

    // 5. TV Dummy Berita 2020 + Credenza
    const tvG = new THREE.Group();
    tvG.position.set(-2.58, 0.1, 0.32);
    tvG.rotation.y = 1.05;
    tvG.add(makeBox(0.98, 0.36, 0.38, this.sharedMats.teakDark, 0, 0.25, 0));
    tvG.add(makeBox(1.02, 0.035, 0.42, this.sharedMats.teak, 0, 0.44, 0));
    tvG.add(makeBox(0.43, 0.26, 0.018, this.sharedMats.teak, -0.23, 0.25, 0.19, false));
    tvG.add(makeBox(0.43, 0.26, 0.018, this.sharedMats.teak, 0.23, 0.25, 0.19, false));
    const knL = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), this.sharedMats.brass);
    knL.position.set(-0.06, 0.25, 0.21);
    const knR = knL.clone();
    knR.position.x = 0.06;
    tvG.add(knL, knR);
    [
      [-0.42, -0.14],
      [0.42, -0.14],
      [-0.42, 0.14],
      [0.42, 0.14],
    ].forEach(([lx, lz]) => {
      tvG.add(makeBox(0.045, 0.08, 0.045, this.sharedMats.teakDark, lx, 0.04, lz));
    });
    tvG.add(
      makeBox(
        0.88,
        0.54,
        0.042,
        new THREE.MeshStandardMaterial({ color: '#0c1018', roughness: 0.36 }),
        0,
        0.77,
        0,
      ),
    );
    tvG.add(makeBox(0.05, 0.06, 0.18, this.sharedMats.metalDark, -0.24, 0.48, 0));
    tvG.add(makeBox(0.05, 0.06, 0.18, this.sharedMats.metalDark, 0.24, 0.48, 0));
    this.tvScreenMat = new THREE.MeshBasicMaterial({ map: makeTVNewsTexture(aniso) });
    this.tvOffMat = new THREE.MeshStandardMaterial({
      color: '#0f141e',
      roughness: 0.25,
      metalness: 0.2,
    });
    this.tvMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.47), this.tvScreenMat);
    this.tvMesh.position.set(0, 0.77, 0.023);
    tvG.add(this.tvMesh);
    this.stageRoot.add(tvG);
    this.registerEditable({
      id: 'tv',
      name: 'TV Dummy Berita 2020 + Kabinet',
      meta: 'Dummy Ringan (Aman L300)',
      desc: 'Credenza kayu 2 pintu dengan layar berita isolasi mandiri 2020 (bebas risiko pecah di jalan).',
      group: 'prop',
      obj: tvG,
      colorMeshes: [],
      defaultColor: '#0c1018',
    });

    // 6. Standing Fan
    const fan = new THREE.Group();
    fan.position.set(-2.06, 0.1, -2.02);
    fan.rotation.y = 0.56;
    const fBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.045, 20),
      this.sharedMats.metalDark,
    );
    fBase.position.y = 0.022;
    fBase.castShadow = true;
    fan.add(fBase);
    [0x10b981, 0xf59e0b, 0xef4444].forEach((bc, bi) => {
      fan.add(
        makeBox(
          0.024,
          0.018,
          0.032,
          new THREE.MeshBasicMaterial({ color: bc }),
          -0.04 + bi * 0.04,
          0.052,
          0.11,
          false,
        ),
      );
    });
    fan.add(makeBox(0.042, 0.62, 0.042, this.sharedMats.metalDark, 0, 0.34, 0));
    const chromePole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.018, 0.58, 10),
      this.sharedMats.chrome,
    );
    chromePole.position.y = 0.92;
    fan.add(chromePole);
    const motor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.062, 0.16, 12),
      this.sharedMats.metalDark,
    );
    motor.rotation.x = Math.PI / 2;
    motor.position.set(0, 1.22, -0.06);
    fan.add(motor);
    [0.21, 0.14, 0.06].forEach((rr) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.008, 6, 24), this.sharedMats.metalDark);
      ring.position.set(0, 1.22, 0.05);
      fan.add(ring);
    });
    for (let sp = 0; sp < 8; sp++) {
      const spk = makeBox(0.006, 0.42, 0.006, this.sharedMats.metalDark, 0, 1.22, 0.058, false);
      spk.rotation.z = sp * (Math.PI / 4);
      fan.add(spk);
    }
    this.fanBlades = new THREE.Group();
    this.fanBlades.position.set(0, 1.22, 0.035);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: '#0284c7',
      transparent: true,
      opacity: 0.78,
      roughness: 0.35,
    });
    for (let b = 0; b < 3; b++) {
      const holder = new THREE.Group();
      holder.rotation.z = b * ((Math.PI * 2) / 3);
      const bl = new THREE.Mesh(new THREE.CircleGeometry(0.09, 10, 0, Math.PI * 1.4), bladeMat);
      bl.position.set(0, 0.1, 0);
      bl.scale.set(0.68, 1.05, 1);
      holder.add(bl);
      this.fanBlades.add(holder);
    }
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.03, 12),
      this.sharedMats.chrome,
    );
    hub.rotation.x = Math.PI / 2;
    this.fanBlades.add(hub);
    fan.add(this.fanBlades);
    this.stageRoot.add(fan);
    this.registerEditable({
      id: 'kipas',
      name: 'Kipas Angin Berdiri',
      meta: 'Penanda Suasana Gerah / Pengap',
      desc: 'Menyala di Babak 1 (Minggu pagi), lalu dimatikan pada Babak 2 & 3 agar ruang terasa makin pengap.',
      group: 'prop',
      obj: fan,
      colorMeshes: [],
      defaultColor: '#1b2230',
    });

    // 7. Sketsel Rotan 3-Panel
    this.sketselGroup = new THREE.Group();
    this.sketselGroup.position.set(1.48, 0.2, -1.62);
    this.sketselGroup.rotation.y = -0.35;
    this.sketselBasePos.copy(this.sketselGroup.position);
    this.sketselBaseRot = this.sketselGroup.rotation.y;
    const pOffsets = [
      { x: -0.45, z: 0.12, ry: 0.42 },
      { x: 0.0, z: 0.0, ry: -0.34 },
      { x: 0.45, z: 0.12, ry: 0.42 },
    ];
    const rattanPanels: THREE.Mesh[] = [];
    pOffsets.forEach((po) => {
      const pg = new THREE.Group();
      pg.position.set(po.x, 0.81, po.z);
      pg.rotation.y = po.ry;
      const fill = makeBox(0.42, 1.48, 0.024, this.sharedMats.rattan, 0, 0, 0);
      rattanPanels.push(fill);
      pg.add(fill);
      pg.add(makeBox(0.48, 0.048, 0.042, this.sharedMats.teakDark, 0, 0.76, 0));
      pg.add(makeBox(0.48, 0.048, 0.042, this.sharedMats.teakDark, 0, -0.76, 0));
      pg.add(makeBox(0.038, 1.56, 0.042, this.sharedMats.teakDark, -0.22, 0, 0));
      pg.add(makeBox(0.038, 1.56, 0.042, this.sharedMats.teakDark, 0.22, 0, 0));
      pg.add(makeBox(0.44, 0.028, 0.036, this.sharedMats.teak, 0, -0.28, 0, false));
      pg.add(makeBox(0.44, 0.028, 0.036, this.sharedMats.teak, 0, 0.42, 0, false));
      this.sketselGroup.add(pg);
    });
    [
      [-0.22, 1.25],
      [-0.22, 0.45],
      [0.22, 1.25],
      [0.22, 0.45],
    ].forEach(([hx, hy]) => {
      this.sketselGroup.add(makeBox(0.028, 0.075, 0.05, this.sharedMats.brass, hx, hy, 0.055, false));
    });
    this.stageRoot.add(this.sketselGroup);
    this.addLabel(this.sketselGroup, 'Sketsel Rotan', 'mod', 1.72);
    this.registerEditable({
      id: 'sketsel',
      name: 'Sketsel Rotan 3-Panel',
      meta: 'Ringan · Tebal Lipat 12 cm',
      desc: 'Babak 1 merapat di sudut. Babak 2 ditarik maju menjadi sudut sembunyi Yuni (deprok menangis)!',
      group: 'prop',
      obj: this.sketselGroup,
      colorMeshes: rattanPanels,
      defaultColor: '#e6b880',
    });

    // 8. Bufet Gandok + Teko Kuningan & Daun Pisang (tanpa dispenser!)
    const buf = new THREE.Group();
    buf.position.set(2.68, 0.2, -2.55);
    buf.add(makeBox(0.86, 0.62, 0.36, this.sharedMats.teakDark, 0, 0.42, 0));
    buf.add(makeBox(0.92, 0.04, 0.42, this.sharedMats.teak, 0, 0.75, 0));
    buf.add(makeBox(0.38, 0.5, 0.02, this.sharedMats.teak, -0.21, 0.42, 0.185, false));
    buf.add(makeBox(0.38, 0.5, 0.02, this.sharedMats.teak, 0.21, 0.42, 0.185, false));
    const bkL = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), this.sharedMats.brass);
    bkL.position.set(-0.05, 0.44, 0.205);
    const bkR = bkL.clone();
    bkR.position.x = 0.05;
    buf.add(bkL, bkR);
    [
      [-0.38, -0.14],
      [0.38, -0.14],
      [-0.38, 0.14],
      [0.38, 0.14],
    ].forEach(([lx, lz]) => {
      buf.add(makeBox(0.045, 0.12, 0.045, this.sharedMats.teakDark, lx, 0.06, lz));
    });
    const tkPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.065, 0),
      new THREE.Vector2(0.088, 0.06),
      new THREE.Vector2(0.068, 0.14),
      new THREE.Vector2(0.046, 0.17),
      new THREE.Vector2(0.055, 0.18),
      new THREE.Vector2(0, 0.2),
    ];
    const teko = new THREE.Mesh(new THREE.LatheGeometry(tkPts, 14), this.sharedMats.brass);
    teko.position.set(-0.22, 0.77, 0);
    teko.castShadow = true;
    buf.add(teko);
    buf.add(makeBox(0.28, 0.016, 0.18, this.sharedMats.bananaLeaf, 0.18, 0.778, 0.02));
    buf.add(
      makeBox(
        0.2,
        0.025,
        0.14,
        new THREE.MeshStandardMaterial({ color: '#d4b886', roughness: 0.85 }),
        0.18,
        0.798,
        0.02,
      ),
    );
    this.stageRoot.add(buf);
    this.registerEditable({
      id: 'bufet',
      name: 'Bufet Gandok + Teko & Daun Pisang',
      meta: 'Tanpa Dispenser Galon',
      desc: 'Menjaga estetika rumah gedongan lama (notulensi sepuh: tanpa dispenser). Memuat teko kuningan, daun pisang & kertas minyak pecel Tatik.',
      group: 'prop',
      obj: buf,
      colorMeshes: [],
      defaultColor: '#311b0f',
    });

    // 9. Potted plants
    this.plantLeftGroup = buildLushPlant(-3.26, 0.1, -0.78, 1.08, this.sharedMats);
    this.stageRoot.add(this.plantLeftGroup);
    this.registerEditable({
      id: 'pot_kiri',
      name: 'Tanaman Pot Kiri',
      meta: 'Aksen Sudut Ruang',
      desc: 'Tanaman tropis rimbun penyeimbang komposisi pintu masuk D0.',
      group: 'prop',
      obj: this.plantLeftGroup,
      colorMeshes: [],
      defaultColor: '#14532d',
    });

    const plantRight = buildLushPlant(2.86, 0.2, 0.42, 0.96, this.sharedMats);
    this.stageRoot.add(plantRight);
    this.registerEditable({
      id: 'pot_kanan',
      name: 'Tanaman Pot Gandok',
      meta: 'Aksen Sudut Kanan',
      desc: 'Batas visual halus tepi lantai terakota Omah Gandok.',
      group: 'prop',
      obj: plantRight,
      colorMeshes: [],
      defaultColor: '#14532d',
    });

    // 10. Pendant Lamp
    const lh = new THREE.Group();
    lh.position.set(-0.55, 3.28, -0.98);
    lh.add(makeBox(0.018, 1.65, 0.018, this.sharedMats.metalDark, 0, 0.85, 0, false));
    const shPts = [
      new THREE.Vector2(0.04, 0.14),
      new THREE.Vector2(0.11, 0.12),
      new THREE.Vector2(0.24, 0.0),
      new THREE.Vector2(0.23, -0.01),
      new THREE.Vector2(0.1, 0.1),
      new THREE.Vector2(0.035, 0.12),
    ];
    lh.add(
      new THREE.Mesh(
        new THREE.LatheGeometry(shPts, 20),
        new THREE.MeshStandardMaterial({
          color: '#422006',
          roughness: 0.45,
          metalness: 0.45,
          side: THREE.DoubleSide,
        }),
      ),
    );
    const bulbC = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0 }),
    );
    bulbC.position.y = -0.01;
    lh.add(bulbC);
    this.stageRoot.add(lh);

    // 11. 3 Ending Bags (clearly visible on the rug in front of the door)
    this.endingBagsGroup = new THREE.Group();
    this.endingBagsGroup.position.set(-1.12, 0.1, -0.02);
    this.endingBagsGroup.visible = false;
    [
      { x: -0.36, z: -0.08, c: '#1e3a8a', w: 0.46, h: 0.28, d: 0.25 },
      { x: 0.18, z: 0.14, c: '#7f1d1d', w: 0.5, h: 0.3, d: 0.27 },
      { x: 0.64, z: -0.14, c: '#365314', w: 0.42, h: 0.26, d: 0.23 },
    ].forEach((b) => {
      const bg = new THREE.Group();
      bg.position.set(b.x, b.h / 2, b.z);
      bg.add(
        makeRoundedCushion(
          b.w,
          b.h,
          b.d,
          0.06,
          new THREE.MeshStandardMaterial({
            color: b.c,
            map: this.sharedMats.fabricTex,
            roughness: 0.85,
          }),
        ),
      );
      const strap = new THREE.Mesh(
        new THREE.TorusGeometry(0.08, 0.014, 6, 12, Math.PI),
        this.sharedMats.metalDark,
      );
      strap.position.y = b.h / 2 - 0.01;
      bg.add(strap);
      this.endingBagsGroup.add(bg);
    });
    this.stageRoot.add(this.endingBagsGroup);
  }

  private buildActors() {
    ACTOR_DEFS.forEach((d, idx) => {
      const built = buildStyledActor(d, this.sharedMats);
      this.stageRoot.add(built.group);
      this.builtActors.set(d.id, built);
      this.actorAnimData.push({ pivot: built.bodyPivot, phase: idx * 1.15 });
      this.addLabel(built.group, d.name, 'actor', d.h + 0.16);
      this.registerEditable({
        id: `aktor_${d.id}`,
        name: `Aktor: ${d.name}`,
        meta: d.role,
        desc: d.desc,
        group: 'actor',
        obj: built.group,
        colorMeshes: [built.torso],
        defaultColor: d.color,
      });
    });
  }

  private buildTruck() {
    this.truckRoot = new THREE.Group();
    this.truckRoot.visible = false;

    const gFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: 0.95 }),
    );
    gFloor.rotation.x = -Math.PI / 2;
    gFloor.receiveShadow = true;
    this.truckRoot.add(gFloor);
    this.truckRoot.add(new THREE.GridHelper(10, 20, 0x1e2532, 0x131823));

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x1f2735,
      roughness: 0.4,
      metalness: 0.58,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x111620,
      roughness: 0.65,
      metalness: 0.3,
    });
    const bedMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.92 });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.22,
      metalness: 0.92,
    });

    const cab = makeRoundedCushion(1.32, 1.38, 1.62, 0.1, bodyMat);
    cab.position.set(-1.72, 1.15, 0);
    this.truckRoot.add(cab);
    this.truckRoot.add(
      makeBox(
        0.08,
        0.54,
        1.44,
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          roughness: 0.14,
          transparent: true,
          opacity: 0.72,
        }),
        -2.37,
        1.42,
        0,
      ),
    );
    this.truckRoot.add(makeBox(0.14, 0.2, 1.68, trimMat, -2.38, 0.54, 0));
    this.truckRoot.add(
      makeBox(0.05, 0.14, 0.24, new THREE.MeshBasicMaterial({ color: 0xfef08a }), -2.39, 0.78, -0.58, false),
    );
    this.truckRoot.add(
      makeBox(0.05, 0.14, 0.24, new THREE.MeshBasicMaterial({ color: 0xfef08a }), -2.39, 0.78, 0.58, false),
    );
    this.truckRoot.add(makeBox(0.08, 0.18, 0.08, trimMat, -2.18, 1.36, -0.88));
    this.truckRoot.add(makeBox(0.08, 0.18, 0.08, trimMat, -2.18, 1.36, 0.88));

    this.truckRoot.add(makeBox(3.4, 0.18, 0.9, trimMat, -0.45, 0.48, 0));
    this.truckRoot.add(makeBox(2.43, 0.12, 1.6, bedMat, 0.16, 0.62, 0));
    this.truckRoot.add(makeBox(2.43, 0.4, 0.075, bodyMat, 0.16, 0.88, -0.78));
    this.truckRoot.add(makeBox(2.43, 0.4, 0.075, bodyMat, 0.16, 0.88, 0.78));
    this.truckRoot.add(makeBox(0.08, 0.68, 1.6, bodyMat, -1.03, 1.02, 0));
    this.truckRoot.add(
      makeBox(0.04, 0.1, 0.2, new THREE.MeshBasicMaterial({ color: 0xef4444 }), 1.38, 0.56, -0.62, false),
    );
    this.truckRoot.add(
      makeBox(0.04, 0.1, 0.2, new THREE.MeshBasicMaterial({ color: 0xef4444 }), 1.38, 0.56, 0.62, false),
    );

    this.truckGatePivot = new THREE.Group();
    this.truckGatePivot.position.set(1.375, 0.66, 0);
    this.truckGatePivot.add(
      makeBox(0.07, 0.42, 1.56, new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.48 }), 0, 0.21, 0),
    );
    this.truckRoot.add(this.truckGatePivot);

    [
      [-1.6, -0.76],
      [-1.6, 0.76],
      [0.68, -0.76],
      [0.68, 0.76],
    ].forEach(([wx, wz]) => {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 22), tireMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(wx, 0.32, wz);
      tire.castShadow = true;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 14), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(wx, 0.32, wz);
      this.truckRoot.add(tire, rim);
    });

    const layerPanels = new THREE.Group();
    const pColors = ['#0ea5e9', '#38bdf8', '#7dd3fc', '#0284c7', '#fb923c', '#f97316'];
    for (let i = 0; i < 6; i++) {
      layerPanels.add(
        makeBox(
          2.4,
          0.055,
          1.2,
          new THREE.MeshStandardMaterial({ color: pColors[i], roughness: 0.65 }),
          0.16,
          0.71 + i * 0.06,
          -0.14,
        ),
      );
    }
    this.truckRoot.add(layerPanels);

    const layerRolls = new THREE.Group();
    const roll1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 2.15, 14),
      new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.7 }),
    );
    roll1.rotation.z = Math.PI / 2;
    roll1.position.set(0.12, 0.8, 0.6);
    const roll2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 2.0, 14),
      new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.7 }),
    );
    roll2.rotation.z = Math.PI / 2;
    roll2.position.set(0.12, 0.99, 0.6);
    layerRolls.add(roll1, roll2);
    layerRolls.add(makeBox(1.62, 0.12, 0.6, this.sharedMats.rattan, -0.2, 1.12, -0.12));
    layerRolls.add(makeBox(2.0, 0.12, 0.18, this.sharedMats.teakDark, 0.12, 1.12, -0.6));
    this.truckRoot.add(layerRolls);

    const layerBoxesA = new THREE.Group();
    layerBoxesA.add(
      makeBox(0.68, 0.42, 0.48, new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.55 }), -0.45, 1.38, -0.12),
    );
    layerBoxesA.add(
      makeBox(0.68, 0.42, 0.48, new THREE.MeshStandardMaterial({ color: '#059669', roughness: 0.55 }), 0.3, 1.38, -0.12),
    );
    layerBoxesA.add(makeBox(0.45, 0.36, 0.42, this.sharedMats.cardboard, 0.92, 1.35, -0.12));
    this.truckRoot.add(layerBoxesA);

    const layerFurnB = new THREE.Group();
    layerFurnB.visible = false;
    const fSofa = makeRoundedCushion(
      1.75,
      0.66,
      0.7,
      0.06,
      new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.78 }),
    );
    fSofa.position.set(0.05, 1.54, -0.18);
    const fc1 = makeRoundedCushion(
      0.66,
      0.56,
      0.62,
      0.06,
      new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.78 }),
    );
    fc1.position.set(-0.45, 1.5, 0.46);
    const fc2 = fc1.clone();
    fc2.position.set(0.38, 1.5, 0.46);
    layerFurnB.add(fSofa, fc1, fc2);
    this.truckRoot.add(layerFurnB);

    this.truckLayersOpsiA = [
      { g: layerPanels, baseY: 0, lift: 0.0 },
      { g: layerRolls, baseY: 0, lift: 0.55 },
      { g: layerBoxesA, baseY: 0, lift: 1.05 },
    ];
    this.truckLayersOpsiB = [
      { g: layerPanels, baseY: 0, lift: 0.0 },
      { g: layerRolls, baseY: 0, lift: 0.5 },
      { g: layerBoxesA, baseY: 0, lift: 1.0 },
      { g: layerFurnB, baseY: 0, lift: 1.55 },
    ];

    this.scene.add(this.truckRoot);
  }

  private addLabel(obj: THREE.Object3D, text: string, kind: 'actor' | 'mod', oy: number) {
    const div = document.createElement('div');
    if (kind === 'actor') {
      div.className =
        'stage-label px-2 py-0.5 rounded-md bg-[#0b0e14]/90 border border-white/15 text-stone-100 text-[10.5px] font-semibold tracking-wide shadow-md';
      div.textContent = text;
    } else {
      div.className =
        'stage-label px-2 py-0.5 rounded-md bg-[#0c1a2a]/90 border border-sky-400/40 text-sky-200 text-[9.5px] font-semibold shadow-md';
      div.textContent = text;
    }
    this.labelsContainer.appendChild(div);
    this.labelAnchors.push({ obj, el: div, kind, oy });
  }

  private addExplodeTarget(obj: THREE.Object3D, dx: number, dy: number, dz: number) {
    this.explodeTargets.push({
      obj,
      base: obj.position.clone(),
      delta: new THREE.Vector3(dx, dy, dz),
    });
  }

  private registerEditable(cfg: {
    id: string;
    name: string;
    meta: string;
    desc: string;
    group: 'set' | 'prop' | 'actor';
    obj: THREE.Object3D;
    colorMeshes: THREE.Mesh[];
    defaultColor: string;
    lockedPos?: boolean;
    isCustom?: boolean;
    kind?: string;
  }): EditableEntry {
    const item: EditableEntry = {
      id: cfg.id,
      name: cfg.name,
      meta: cfg.meta,
      desc: cfg.desc,
      group: cfg.group,
      obj: cfg.obj,
      colorMeshes: cfg.colorMeshes,
      defaultColor: cfg.defaultColor,
      currentColor: cfg.defaultColor,
      lockedPos: Boolean(cfg.lockedPos),
      isCustom: Boolean(cfg.isCustom),
      kind: cfg.kind || '',
      defaultPos: cfg.obj.position.clone(),
      defaultRotY: cfg.obj.rotation.y,
      defaultScale: cfg.obj.scale.x,
      defaultName: cfg.name,
      defaultDesc: cfg.desc,
      defaultVisible: cfg.obj.visible,
    };
    item.obj.userData.editId = item.id;
    item.obj.traverse((ch) => {
      if ((ch as THREE.Mesh).isMesh && !ch.userData.nonSelectable) {
        ch.userData.editId = item.id;
        this.selectableMeshes.push(ch);
      }
    });
    this.editableItems.push(item);
    return item;
  }

  private getItem(id: string | null): EditableEntry | null {
    if (!id) return null;
    return this.editableItems.find((i) => i.id === id) || null;
  }

  private toItemSnapshot(item: EditableEntry): EditableItemSnapshot {
    return {
      id: item.id,
      name: item.name,
      meta: item.meta,
      desc: item.desc,
      group: item.group,
      x: Number(item.obj.position.x.toFixed(2)),
      y: Number(item.obj.position.y.toFixed(2)),
      z: Number(item.obj.position.z.toFixed(2)),
      rotDeg: radToDeg(item.obj.rotation.y),
      scale: Number(item.obj.scale.x.toFixed(2)),
      color: item.currentColor,
      defaultColor: item.defaultColor,
      visible: item.obj.visible,
      lockedPos: item.lockedPos,
      isCustom: item.isCustom,
      kind: item.kind,
    };
  }

  private applyItemColor(item: EditableEntry, hex: string) {
    item.currentColor = hex;
    item.colorMeshes.forEach((m) => {
      const mat = m.material as THREE.MeshStandardMaterial;
      if (mat && mat.color) {
        if (!m.userData.ownMat) {
          m.material = mat.clone();
          m.userData.ownMat = true;
        }
        (m.material as THREE.MeshStandardMaterial).color.set(hex);
      }
    });
  }

  // ===== Public API for React HUD =====

  public applyAct(actKey: ActKey, emit = true) {
    const act = ACTS[actKey];
    if (!act) return;
    this.act = actKey;

    if (this.mode !== 'truck') {
      this.scene.background = new THREE.Color(act.bg);
      if (this.scene.fog) (this.scene.fog as THREE.FogExp2).color.setHex(act.fog);
      this.ambientLight.color.setHex(act.ambient);
      this.ambientLight.intensity = act.ambientInt;
      this.hemiLight.color.setHex(act.hemiSky);
      this.hemiLight.groundColor.setHex(act.hemiGnd);
      this.hemiLight.intensity = act.hemiInt;
      this.keyLight.color.setHex(act.keyColor);
      this.keyLight.intensity = act.keyInt;
      this.fillLight.color.setHex(act.fillColor);
      this.fillLight.intensity = act.fillInt;
      this.profileSpot.color.setHex(act.profileColor);
      this.profileSpot.intensity = act.profileInt;
      this.stageWarmLight.intensity = act.warmInt;
      this.pendantLight.intensity = act.pendantInt;
      this.gandokSpot.intensity = act.gandokInt;
      this.gandokSconceLight.intensity = act.sconceInt;
      this.porchLight.intensity = act.d0Open > 0.3 ? 1.55 : 0.45;
    }

    this.beamUniformsList.forEach((bu) => {
      bu.uniforms.uOpacity.value = bu.baseOpacity * act.beamScale;
    });
    this.glowPoolMats.forEach((gm) => {
      gm.mat.opacity = gm.baseOp * act.glowScale;
    });

    // Update wall Calendar 2020 texture dynamically per act!
    drawCalendarCanvas(this.calendarCanvas, act.calendar);
    this.calendarTexture.needsUpdate = true;
    this.calendarFrameHalo.visible = Boolean(act.calendar.highlightBadge);

    this.d0Open = act.d0Open;
    this.g1Open = act.g1Open;
    this.sketsel = act.sketsel;
    this.updateDoorsAndSketsel();

    this.fanSpinning = act.fanOn;
    this.tvMesh.material = act.tvOn ? this.tvScreenMat : this.tvOffMat;
    this.endingBagsGroup.visible = act.bagsOn;
    this.certMesh.scale.setScalar(act.certVisible ? 1.15 : 1.0);

    ACTOR_DEFS.forEach((def) => {
      const built = this.builtActors.get(def.id);
      const cfg = act.actors[def.id];
      if (!built || !cfg) return;
      built.group.visible = this.toggles.actors && cfg.show;
      built.group.position.set(cfg.x, cfg.y, cfg.z);
      built.group.rotation.y = cfg.ry;
      built.setPose(cfg.pose || 'stand');
      if (built.bellyMesh) {
        built.bellyMesh.visible = act.belly > 0;
        if (act.belly > 0) built.bellyMesh.scale.setScalar(act.belly);
      }
      if (built.suciBag) {
        built.suciBag.visible = act.suciBagOn;
      }
    });

    this.updateSelectBox();
    this.requestRender();
    if (emit) this.emitSnapshot();
  }

  public setMode(mode: AppMode) {
    this.mode = mode;
    const isTruck = mode === 'truck';
    this.stageRoot.visible = !isTruck;
    this.truckRoot.visible = isTruck;
    this.labelsContainer.style.display = isTruck ? 'none' : 'block';

    if (isTruck) {
      this.onInspect(null);
      this.scene.background = new THREE.Color(0x0b1019);
      if (this.scene.fog) (this.scene.fog as THREE.FogExp2).color.setHex(0x0b1019);
      this.ambientLight.intensity = 0.72;
      this.hemiLight.intensity = 0.85;
      this.keyLight.intensity = 1.38;
      this.fillLight.intensity = 0.72;
      this.updateTruckVisibility();
      this.setTruckCamera('iso');
    } else {
      this.applyAct(this.act, false);
      if (!this.readOnly && mode === 'edit' && !this.selectedId && this.editableItems.length > 0) {
        this.selectItem('sofa', false);
      }
      if (mode === 'edit') this.onInspect(null);
      this.setCameraPreset('arena');
    }
    this.updateSelectBox();
    this.requestRender();
    this.emitSnapshot();
  }

  public setD0Layout(layout: D0Layout, notify = true) {
    if (this.readOnly) {
      this.onToast('Mode lihat saja. Login admin untuk mengubah tata letak.');
      return;
    }
    this.pushUndo();
    this.applyD0Layout(layout, notify);
    this.saveStateNow(false);
    this.requestRender();
    this.emitSnapshot();
  }

  private applyD0Layout(layout: D0Layout, notify: boolean) {
    this.d0Layout = layout;
    const t = getD0Transform(layout);
    this.d0Group.position.set(t.d0Pos.x, t.d0Pos.y, t.d0Pos.z);
    this.d0Group.rotation.y = t.d0RotY;
    this.d0CornerPost.visible = t.cornerPostVisible;
    this.wisuhGroup.position.set(t.wisuhPos.x, t.wisuhPos.y, t.wisuhPos.z);
    this.plantLeftGroup.position.set(t.plantLeftPos.x, t.plantLeftPos.y, t.plantLeftPos.z);
    this.updateExplode();
    if (notify) {
      this.onToast(
        layout === 'serong'
          ? 'Pintu D0: Serong 45° (default pementasan)'
          : 'Pintu D0: Lurus Sejajar (perbandingan)',
      );
    }
  }

  public setPainting(id: PaintingId) {
    if (this.readOnly) {
      this.onToast('Mode lihat saja. Login admin untuk mengganti lukisan.');
      return;
    }
    this.paintingId = id;
    drawJeparaPaintingCanvas(this.paintingCanvas, id);
    this.paintingTexture.needsUpdate = true;
    this.saveStateNow(false);
    this.requestRender();
    this.emitSnapshot();
  }

  public setMechanical(key: 'explode' | 'd0Open' | 'g1Open' | 'sketsel', val: number) {
    if (key === 'explode') {
      this.explode = val;
      this.updateExplode();
    } else if (key === 'd0Open') {
      this.d0Open = val;
      this.updateDoorsAndSketsel();
    } else if (key === 'g1Open') {
      this.g1Open = val;
      this.updateDoorsAndSketsel();
    } else if (key === 'sketsel') {
      this.sketsel = val;
      this.updateDoorsAndSketsel();
    }
    this.requestRender();
    this.emitSnapshot();
  }

  public setToggle(key: keyof VisualToggles, value: boolean) {
    this.toggles[key] = value;
    if (key === 'beams') {
      this.beamsGroup.visible = value;
      this.glowPoolsGroup.visible = value;
    } else if (key === 'seams') {
      this.seamsGroup.visible = value;
    } else if (key === 'spikes') {
      this.spikesGroup.visible = value;
    } else if (key === 'actors') {
      this.applyAct(this.act, false);
    } else if (key === 'lightPlot') {
      this.lightPlotGroup.visible = value;
    } else if (key === 'sightlines') {
      this.sightlinesGroup.visible = value;
    } else if (key === 'proseniumMask') {
      this.proseniumMaskGroup.visible = value;
    }
    this.requestRender();
    this.emitSnapshot();
  }

  public setCameraPreset(name: StagePresetCam) {
    const pf = this.getPortraitFactor();
    const presets: Record<StagePresetCam, { tx: number; ty: number; tz: number; th: number; ph: number; r: number }> = {
      arena: { tx: 0.0, ty: 1.15, tz: -1.1, th: 0.28, ph: 1.15, r: 9.7 * pf },
      depan: { tx: 0.0, ty: 1.18, tz: -1.35, th: 0.0, ph: 1.32, r: 8.6 * pf },
      atas: { tx: 0.0, ty: 0.2, tz: -0.95, th: 0.0, ph: 0.2, r: 10.8 * pf },
      kiri: { tx: -0.4, ty: 1.05, tz: -1.15, th: -1.05, ph: 1.18, r: 8.2 * pf },
      kanan: { tx: 0.55, ty: 1.05, tz: -1.15, th: 1.08, ph: 1.18, r: 8.2 * pf },
      pintu: { tx: -2.4, ty: 1.1, tz: -2.15, th: 0.65, ph: 1.24, r: 4.8 * pf },
    };
    const p = presets[name] || presets.arena;
    this.camDesiredTarget.set(p.tx, p.ty, p.tz);
    this.camDesiredTheta = p.th;
    this.camDesiredPhi = p.ph;
    this.camDesiredRadius = p.r;
    this.requestRender();
  }

  public setTruckCamera(name: TruckPresetCam) {
    const pf = this.getPortraitFactor();
    const presets: Record<TruckPresetCam, { tx: number; ty: number; tz: number; th: number; ph: number; r: number }> = {
      iso: { tx: 0.15, ty: 1.28, tz: 0.0, th: 0.72, ph: 1.08, r: 7.4 * pf },
      atas: { tx: 0.0, ty: 0.9, tz: 0.0, th: 0.0, ph: 0.16, r: 7.0 * pf },
      belakang: { tx: 0.2, ty: 1.22, tz: 0.0, th: Math.PI / 2, ph: 1.26, r: 5.8 * pf },
      samping: { tx: 0.0, ty: 1.2, tz: 0.0, th: 0.0, ph: 1.38, r: 6.8 * pf },
    };
    const p = presets[name] || presets.iso;
    this.camDesiredTarget.set(p.tx, p.ty, p.tz);
    this.camDesiredTheta = p.th;
    this.camDesiredPhi = p.ph;
    this.camDesiredRadius = p.r;
    this.requestRender();
  }

  public setTruckOption(option: TruckOption) {
    this.truckOption = option;
    this.updateTruckVisibility();
    this.requestRender();
    this.emitSnapshot();
  }

  public setTruckExplode(val: number) {
    this.truckExplode = val;
    this.requestRender();
    this.emitSnapshot();
  }

  public setTruckGate(val: number) {
    this.truckGate = val;
    this.requestRender();
    this.emitSnapshot();
  }

  public setDragMode(enabled: boolean) {
    this.dragMode = enabled;
    this.emitSnapshot();
  }

  public setSnapGrid(enabled: boolean) {
    this.snapGrid = enabled;
    this.emitSnapshot();
  }

  public selectItem(id: string | null, openInspector = false) {
    this.selectedId = id;
    this.updateSelectBox();
    const item = this.getItem(id);
    if (openInspector && item && this.mode === 'stage') {
      this.onInspect(this.toItemSnapshot(item));
    } else if (!item) {
      this.onInspect(null);
    }
    this.requestRender();
    this.emitSnapshot();
  }

  public setReadOnly(readOnly: boolean) {
    this.readOnly = readOnly;
    if (readOnly) {
      this.isDraggingObj = false;
      this.updateSelectBox();
      this.requestRender();
    }
  }

  public getSerializedState(): SerializedStageState {
    return this.serializeState();
  }

  public applyExternalState(data: SerializedStageState) {
    this.restoreStateObject(data);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.serializeState()));
    } catch {
      // ignore local cache write failures
    }
  }

  public updateSelectedMeta(patch: { name?: string; desc?: string }) {
    if (this.readOnly) return;
    const it = this.getItem(this.selectedId);
    if (!it) return;
    if (typeof patch.name === 'string') it.name = patch.name;
    if (typeof patch.desc === 'string') it.desc = patch.desc;
    this.saveStateNow(false);
    this.emitSnapshot();
  }

  public updateSelectedTransform(patch: {
    x?: number;
    y?: number;
    z?: number;
    rotDeg?: number;
    scale?: number;
  }) {
    if (this.readOnly) return;
    const it = this.getItem(this.selectedId);
    if (!it) return;
    this.pushUndo();
    if (!it.lockedPos) {
      if (typeof patch.x === 'number') it.obj.position.x = patch.x;
      if (typeof patch.y === 'number') it.obj.position.y = patch.y;
      if (typeof patch.z === 'number') it.obj.position.z = patch.z;
      if (typeof patch.rotDeg === 'number') it.obj.rotation.y = degToRad(patch.rotDeg);
    }
    if (typeof patch.scale === 'number') {
      it.obj.scale.setScalar(Math.max(0.4, Math.min(2.0, patch.scale)));
    }
    this.updateSelectBox();
    this.saveStateNow(false);
    this.requestRender();
    this.emitSnapshot();
  }

  public snapSelectedToFloor() {
    if (this.readOnly) return;
    const it = this.getItem(this.selectedId);
    if (!it || it.lockedPos) return;
    this.pushUndo();
    it.obj.position.y = getFloorHeightAt(it.obj.position.x, it.obj.position.z);
    this.updateSelectBox();
    this.saveStateNow(false);
    this.requestRender();
    this.emitSnapshot();
  }

  public updateSelectedColor(hex: string) {
    if (this.readOnly) return;
    const it = this.getItem(this.selectedId);
    if (!it) return;
    this.applyItemColor(it, hex);
    this.saveStateNow(false);
    this.requestRender();
    this.emitSnapshot();
  }

  public resetSelectedColor() {
    if (this.readOnly) return;
    const it = this.getItem(this.selectedId);
    if (!it) return;
    this.applyItemColor(it, it.defaultColor);
    this.saveStateNow(false);
    this.requestRender();
    this.emitSnapshot();
  }

  public toggleSelectedVisibility() {
    if (this.readOnly) return;
    const it = this.getItem(this.selectedId);
    if (!it) return;
    this.pushUndo();
    it.obj.visible = !it.obj.visible;
    this.updateSelectBox();
    this.saveStateNow(false);
    this.requestRender();
    this.emitSnapshot();
  }

  public duplicateSelected() {
    if (this.readOnly) return;
    const it = this.getItem(this.selectedId);
    if (!it) return;
    this.pushUndo();
    const kind: CustomKind = it.isCustom
      ? (it.kind as CustomKind)
      : it.id.includes('kursi')
        ? 'kursi'
        : it.id.includes('meja')
          ? 'meja'
          : it.id.includes('pot')
            ? 'tanaman'
            : 'kardus';
    const built = buildCustomObjectMesh(kind, it.currentColor, this.sharedMats);
    const nx = Math.min(3.5, it.obj.position.x + 0.45);
    const nz = Math.min(1.6, it.obj.position.z + 0.35);
    built.group.position.set(nx, getFloorHeightAt(nx, nz), nz);
    this.stageRoot.add(built.group);
    const ni = this.registerEditable({
      id: `custom_${this.customCounter++}`,
      name: `${it.name} (Salinan)`,
      meta: built.meta,
      desc: it.desc,
      group: 'prop',
      obj: built.group,
      colorMeshes: built.colorMeshes,
      defaultColor: it.currentColor,
      isCustom: true,
      kind,
    });
    this.selectItem(ni.id, false);
    this.saveStateNow(true);
  }

  public deleteSelected() {
    if (this.readOnly) return;
    const it = this.getItem(this.selectedId);
    if (!it) return;
    this.pushUndo();
    if (it.isCustom) {
      this.stageRoot.remove(it.obj);
      this.selectableMeshes = this.selectableMeshes.filter((m) => m.userData.editId !== it.id);
      this.editableItems = this.editableItems.filter((x) => x.id !== it.id);
      this.selectedId = this.editableItems.length ? this.editableItems[0].id : null;
      this.onToast('Objek tambahan dihapus.');
    } else {
      it.obj.visible = false;
      this.onToast('Objek bawaan disembunyikan.');
    }
    this.updateSelectBox();
    this.saveStateNow(false);
    this.requestRender();
    this.emitSnapshot();
  }

  public addCustomObject(kind: CustomKind) {
    if (this.readOnly) return;
    this.pushUndo();
    const built = buildCustomObjectMesh(kind, '#d97706', this.sharedMats);
    built.group.position.set(0, 0.1, -0.2);
    this.stageRoot.add(built.group);
    const idNum = this.customCounter++;
    const ni = this.registerEditable({
      id: `custom_${idNum}`,
      name: `${built.meta} #${idNum}`,
      meta: built.meta,
      desc: 'Objek tambahan hasil edit lapangan.',
      group: 'prop',
      obj: built.group,
      colorMeshes: built.colorMeshes,
      defaultColor: '#d97706',
      isCustom: true,
      kind,
    });
    this.selectItem(ni.id, false);
    this.saveStateNow(false);
    this.onToast(`${built.meta} ditambahkan ke panggung.`);
  }

  public updateWallColors(patch: Partial<WallColors>) {
    if (this.readOnly) return;
    this.wallColors = { ...this.wallColors, ...patch };
    this.applyWallColors();
    this.saveStateNow(false);
    this.requestRender();
    this.emitSnapshot();
  }

  public undo() {
    if (this.readOnly) return;
    if (this.undoStack.length === 0) {
      this.onToast('Belum ada langkah untuk di-undo.');
      return;
    }
    const raw = this.undoStack.pop();
    if (!raw) return;
    try {
      const parsed = validateSerializedState(JSON.parse(raw));
      if (parsed) this.restoreStateObject(parsed);
      this.saveStateNow(false);
      this.onToast('Langkah dibatalkan (Undo).');
    } catch {
      this.onToast('Gagal membatalkan langkah.', true);
    }
  }

  public saveStateNow(notify = true) {
    const serialized = this.serializeState();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serialized));
      if (notify) this.onToast('Perubahan disimpan.');
    } catch {
      if (notify) this.onToast('Gagal menyimpan ke penyimpanan lokal.', true);
    }
    if (!this.isRestoring && !this.readOnly) {
      this.onStateChange?.(serialized);
    }
  }

  public exportJsonString(): string {
    return JSON.stringify(this.serializeState(), null, 2);
  }

  public importJsonString(raw: string): boolean {
    if (this.readOnly) {
      this.onToast('Mode lihat saja. Login admin untuk mengimpor JSON.', true);
      return false;
    }
    try {
      const parsed = validateSerializedState(JSON.parse(raw));
      if (!parsed) {
        this.onToast('Format JSON tidak valid.', true);
        return false;
      }
      this.pushUndo();
      this.restoreStateObject(parsed);
      this.saveStateNow(false);
      this.onToast('JSON berhasil diterapkan.');
      return true;
    } catch {
      this.onToast('Format JSON tidak valid.', true);
      return false;
    }
  }

  public resetAllToDefault() {
    if (this.readOnly) return;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    this.removeCustomObjectsFromScene();
    this.wallColors = { ...WALL_DEFAULTS };
    this.applyWallColors();
    this.paintingId = 'pesisir';
    drawJeparaPaintingCanvas(this.paintingCanvas, 'pesisir');
    this.paintingTexture.needsUpdate = true;

    this.editableItems.forEach((it) => {
      it.name = it.defaultName;
      it.desc = it.defaultDesc;
      if (!it.lockedPos) {
        it.obj.position.copy(it.defaultPos);
        it.obj.rotation.y = it.defaultRotY;
      }
      it.obj.scale.setScalar(it.defaultScale);
      it.obj.visible = it.defaultVisible;
      this.applyItemColor(it, it.defaultColor);
    });
    this.applyD0Layout('serong', false);
    this.applyAct('babak1', false);
    this.undoStack = [];
    this.selectedId = null;
    this.onInspect(null);
    this.updateSelectBox();
    this.requestRender();
    this.emitSnapshot();
    this.onStateChange?.(this.serializeState());
    this.onToast('Panggung direset ke default (D0 Serong 45°).');
  }

  // ===== Internals =====

  private applyWallColors() {
    this.sharedMats.wallTop.color.set(this.wallColors.wallTop);
    this.sharedMats.wallBot.color.set(this.wallColors.wallBot);
    this.sharedMats.teak.color.set(this.wallColors.wood);
    this.sharedMats.canopy.color.set(this.wallColors.canopy);
  }

  private updateDoorsAndSketsel() {
    this.d0DoorPivot.rotation.y = -this.d0Open * 1.48;
    this.g1DoorPivot.rotation.y = this.g1Open * 1.38;
    this.sketselGroup.position.set(
      this.sketselBasePos.x + this.sketsel * 0.42,
      this.sketselBasePos.y,
      this.sketselBasePos.z + this.sketsel * 0.68,
    );
    this.sketselGroup.rotation.y = this.sketselBaseRot - this.sketsel * 0.58;
  }

  private updateExplode() {
    const f = this.explode / 100;
    this.explodeTargets.forEach((et) => {
      et.obj.position.set(
        et.base.x + et.delta.x * f,
        et.base.y + et.delta.y * f,
        et.base.z + et.delta.z * f,
      );
    });
    if (this.selectedBoxHelper?.visible) this.updateSelectBox();
  }

  private updateTruckVisibility() {
    const isA = this.truckOption === 'A';
    this.truckLayersOpsiA.forEach((l) => {
      l.g.visible = true;
    });
    if (this.truckLayersOpsiB[3]) this.truckLayersOpsiB[3].g.visible = !isA;
  }

  private updateSelectBox() {
    if (!this.selectedBoxHelper) return;
    const item = this.getItem(this.selectedId);
    if (item && item.obj.visible && this.mode !== 'truck' && !(this.mode === 'edit' && this.readOnly)) {
      this.selectedBoxHelper.box.setFromObject(item.obj);
      this.selectedBoxHelper.visible = true;
    } else {
      this.selectedBoxHelper.visible = false;
    }
  }

  private serializeState(): SerializedStageState {
    const overrides: SerializedStageState['overrides'] = {};
    const customObjects: SerializedStageState['customObjects'] = [];
    this.editableItems.forEach((it) => {
      if (it.isCustom) {
        customObjects.push({
          id: it.id,
          kind: it.kind as CustomKind,
          name: it.name,
          desc: it.desc,
          x: it.obj.position.x,
          y: it.obj.position.y,
          z: it.obj.position.z,
          rotY: it.obj.rotation.y,
          scale: it.obj.scale.x,
          color: it.currentColor,
          visible: it.obj.visible,
        });
      } else {
        overrides[it.id] = {
          name: it.name,
          desc: it.desc,
          x: it.obj.position.x,
          y: it.obj.position.y,
          z: it.obj.position.z,
          rotY: it.obj.rotation.y,
          scale: it.obj.scale.x,
          color: it.currentColor,
          visible: it.obj.visible,
        };
      }
    });
    return {
      version: 6,
      d0Layout: this.d0Layout,
      paintingId: this.paintingId,
      wallColors: { ...this.wallColors },
      overrides,
      customObjects,
    };
  }

  private pushUndo() {
    if (this.isRestoring) return;
    this.undoStack.push(JSON.stringify(this.serializeState()));
    if (this.undoStack.length > 25) this.undoStack.shift();
  }

  private removeCustomObjectsFromScene() {
    const keep: EditableEntry[] = [];
    this.editableItems.forEach((it) => {
      if (it.isCustom) {
        this.stageRoot.remove(it.obj);
        this.selectableMeshes = this.selectableMeshes.filter(
          (m) => m.userData.editId !== it.id,
        );
      } else {
        keep.push(it);
      }
    });
    this.editableItems = keep;
  }

  private restoreStateObject(data: SerializedStageState) {
    this.isRestoring = true;
    try {
      this.wallColors = { ...WALL_DEFAULTS, ...data.wallColors };
      this.applyWallColors();
      this.paintingId = data.paintingId;
      drawJeparaPaintingCanvas(this.paintingCanvas, data.paintingId);
      this.paintingTexture.needsUpdate = true;
      this.applyD0Layout(data.d0Layout, false);
      this.removeCustomObjectsFromScene();
      data.customObjects.forEach((co) => {
        const m = /^custom_(\d+)$/.exec(co.id);
        if (m) {
          const n = Number(m[1]);
          if (Number.isFinite(n) && n >= this.customCounter) {
            this.customCounter = n + 1;
          }
        }
        const built = buildCustomObjectMesh(co.kind, co.color, this.sharedMats);
        built.group.position.set(co.x, co.y, co.z);
        built.group.rotation.y = co.rotY;
        built.group.scale.setScalar(co.scale);
        built.group.visible = co.visible;
        this.stageRoot.add(built.group);
        this.registerEditable({
          id: co.id,
          name: co.name,
          meta: built.meta,
          desc: co.desc || 'Objek tambahan hasil edit.',
          group: 'prop',
          obj: built.group,
          colorMeshes: built.colorMeshes,
          defaultColor: co.color,
          isCustom: true,
          kind: co.kind,
        });
      });
      Object.entries(data.overrides).forEach(([id, ov]) => {
        const it = this.getItem(id);
        if (!it) return;
        it.name = ov.name;
        it.desc = ov.desc;
        if (!it.lockedPos) {
          it.obj.position.set(ov.x, ov.y, ov.z);
          it.obj.rotation.y = ov.rotY;
        }
        it.obj.scale.setScalar(ov.scale);
        this.applyItemColor(it, ov.color);
        if (it.group !== 'actor') it.obj.visible = ov.visible;
      });
      this.updateSelectBox();
      this.requestRender();
      this.emitSnapshot();
    } finally {
      this.isRestoring = false;
    }
  }

  private loadSavedState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = validateSerializedState(JSON.parse(raw));
      if (parsed) this.restoreStateObject(parsed);
    } catch {
      // ignore corrupted storage
    }
  }

  private getPortraitFactor(): number {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const asp = w / Math.max(1, h);
    return asp < 0.85 ? 1.88 : asp < 1.15 ? 1.25 : 1.0;
  }

  private lastIsPortrait: boolean | null = null;

  private positionCameraFromState() {
    const sinP = Math.sin(this.camPhi);
    this.camera.position.set(
      this.camTarget.x + this.camRadius * sinP * Math.sin(this.camTheta),
      this.camTarget.y + this.camRadius * Math.cos(this.camPhi),
      this.camTarget.z + this.camRadius * sinP * Math.cos(this.camTheta),
    );
    this.camera.lookAt(this.camTarget);
  }

  private applyCameraInstant() {
    this.camTarget.copy(this.camDesiredTarget);
    this.camTheta = this.camDesiredTheta;
    this.camPhi = this.camDesiredPhi;
    this.camRadius = this.camDesiredRadius;
    this.positionCameraFromState();
  }

  private handleResize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    const nowPortrait = w / h < 0.85;
    if (this.lastIsPortrait !== null && nowPortrait !== this.lastIsPortrait) {
      if (this.mode === 'truck') this.setTruckCamera('iso');
      else this.setCameraPreset('arena');
    }
    this.lastIsPortrait = nowPortrait;
    this.requestRender();
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      e.target instanceof HTMLSelectElement
    ) {
      return;
    }
    const step = 0.08;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      this.camDesiredTheta -= step;
      this.requestRender();
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      this.camDesiredTheta += step;
      this.requestRender();
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      this.camDesiredPhi = Math.max(0.14, this.camDesiredPhi - step * 0.8);
      this.requestRender();
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      this.camDesiredPhi = Math.min(1.5, this.camDesiredPhi + step * 0.8);
      this.requestRender();
    }
  }

  private updatePointerNDC(ev: PointerEvent) {
    const rect = this.canvasEl.getBoundingClientRect();
    this.pointerNDC.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private pickEditable(ev: PointerEvent): EditableEntry | null {
    if (this.mode === 'truck') return null;
    this.updatePointerNDC(ev);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.selectableMeshes, false);
    for (let i = 0; i < hits.length; i++) {
      let cur: THREE.Object3D | null = hits[i].object;
      while (cur) {
        if (cur.userData?.editId) {
          const it = this.getItem(cur.userData.editId as string);
          if (it && it.obj.visible) return it;
        }
        cur = cur.parent;
      }
    }
    return null;
  }

  private bindPointers() {
    this.canvasEl.addEventListener('pointerdown', (ev) => {
      try {
        this.canvasEl.setPointerCapture(ev.pointerId);
      } catch {
        // ignore
      }
      this.activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        this.pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.pinchStartRadius = this.camDesiredRadius;
        this.isDraggingObj = false;
        return;
      }
      this.pointerDownInfo = { x: ev.clientX, y: ev.clientY, time: Date.now() };
      this.isDraggingObj = false;
      if (!this.readOnly && this.mode === 'edit' && this.dragMode) {
        const hit = this.pickEditable(ev);
        if (hit && !hit.lockedPos) {
          this.pushUndo();
          this.selectItem(hit.id, false);
          this.dragPlane.constant = -hit.obj.position.y;
          this.updatePointerNDC(ev);
          this.raycaster.setFromCamera(this.pointerNDC, this.camera);
          if (this.raycaster.ray.intersectPlane(this.dragPlane, this.dragHit)) {
            this.dragOffset.subVectors(hit.obj.position, this.dragHit);
            this.isDraggingObj = true;
          }
        }
      }
    });

    this.canvasEl.addEventListener('pointermove', (ev) => {
      const prev = this.activePointers.get(ev.pointerId);
      if (!prev) return;
      if (this.activePointers.size === 2) {
        this.activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (this.pinchStartDist > 8) {
          this.camDesiredRadius = Math.max(
            3.0,
            Math.min(18, this.pinchStartRadius * (this.pinchStartDist / dist)),
          );
          this.requestRender();
        }
        return;
      }
      const dx = ev.clientX - prev.x;
      const dy = ev.clientY - prev.y;
      this.activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });

      if (this.isDraggingObj && this.selectedId) {
        const item = this.getItem(this.selectedId);
        if (!item) return;
        this.updatePointerNDC(ev);
        this.raycaster.setFromCamera(this.pointerNDC, this.camera);
        if (this.raycaster.ray.intersectPlane(this.dragPlane, this.dragHit)) {
          const next = snapAndClampPos(
            this.dragHit.x + this.dragOffset.x,
            this.dragHit.z + this.dragOffset.z,
            this.snapGrid,
          );
          item.obj.position.set(next.x, next.y, next.z);
          this.updateSelectBox();
          this.requestRender();
          this.emitSnapshot();
        }
        return;
      }

      this.camDesiredTheta -= dx * 0.0075;
      this.camDesiredPhi = Math.max(0.14, Math.min(1.5, this.camDesiredPhi - dy * 0.0065));
      this.requestRender();
    });

    const endPointer = (ev: PointerEvent) => {
      this.activePointers.delete(ev.pointerId);
      if (this.isDraggingObj) {
        this.isDraggingObj = false;
        this.saveStateNow(false);
        return;
      }
      if (this.pointerDownInfo && this.activePointers.size === 0) {
        const moved = Math.hypot(
          ev.clientX - this.pointerDownInfo.x,
          ev.clientY - this.pointerDownInfo.y,
        );
        if (moved < 9 && Date.now() - this.pointerDownInfo.time < 420 && this.mode !== 'truck') {
          const hit = this.pickEditable(ev);
          if (hit) this.selectItem(hit.id, this.mode === 'stage');
          else if (this.mode === 'stage') {
            this.selectedId = null;
            this.onInspect(null);
            this.updateSelectBox();
            this.requestRender();
            this.emitSnapshot();
          }
        }
      }
      this.pointerDownInfo = null;
    };

    this.canvasEl.addEventListener('pointerup', endPointer);
    this.canvasEl.addEventListener('pointercancel', endPointer);
    this.canvasEl.addEventListener(
      'wheel',
      (ev) => {
        ev.preventDefault();
        this.camDesiredRadius = Math.max(
          3.0,
          Math.min(18, this.camDesiredRadius + ev.deltaY * 0.006),
        );
        this.requestRender();
      },
      { passive: false },
    );
  }

  private updateLabels() {
    if (this.mode === 'truck') return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    for (let i = 0; i < this.labelAnchors.length; i++) {
      const la = this.labelAnchors[i];
      const allowed = la.kind === 'actor' ? this.toggles.actorLabels : this.toggles.modLabels;
      if (!allowed || !la.obj.visible) {
        la.el.style.display = 'none';
        continue;
      }
      la.obj.getWorldPosition(this.projVec);
      this.projVec.y += la.oy;
      this.projVec.project(this.camera);
      if (this.projVec.z > 1 || this.projVec.z < -1) {
        la.el.style.display = 'none';
        continue;
      }
      const sx = (this.projVec.x * 0.5 + 0.5) * w;
      const sy = (-this.projVec.y * 0.5 + 0.5) * h;
      if (sx < -40 || sx > w + 40 || sy < 68 || sy > h - 88) {
        la.el.style.display = 'none';
        continue;
      }
      la.el.style.display = 'block';
      la.el.style.left = `${sx.toFixed(1)}px`;
      la.el.style.top = `${sy.toFixed(1)}px`;
    }
  }

  private stepSimulation(dt: number) {
    this.elapsed += dt;
    if (this.fanSpinning && this.mode !== 'truck') {
      this.fanBlades.rotation.z += dt * 14.0;
    }
    if (this.mode !== 'truck') {
      for (let i = 0; i < this.actorAnimData.length; i++) {
        const ad = this.actorAnimData[i];
        ad.pivot.scale.y = 1 + Math.sin(this.elapsed * 2.1 + ad.phase) * 0.008;
      }
    }
    if (this.mode === 'truck') {
      const f = this.truckExplode / 100;
      const list = this.truckOption === 'A' ? this.truckLayersOpsiA : this.truckLayersOpsiB;
      for (let i = 0; i < list.length; i++) {
        const l = list[i];
        const targetY = l.baseY + l.lift * f;
        l.g.position.y = this.isSoftwareGl
          ? targetY
          : THREE.MathUtils.damp(l.g.position.y, targetY, 10, dt);
      }
      const tgt = -this.truckGate * 1.58;
      this.truckGatePivot.rotation.z = this.isSoftwareGl
        ? tgt
        : THREE.MathUtils.damp(this.truckGatePivot.rotation.z, tgt, 10, dt);
    }

    if (this.isSoftwareGl) {
      this.applyCameraInstant();
    } else {
      const lambda = 9.0;
      this.camTarget.lerp(this.camDesiredTarget, 1 - Math.exp(-lambda * dt));
      this.camTheta = THREE.MathUtils.damp(this.camTheta, this.camDesiredTheta, lambda, dt);
      this.camPhi = THREE.MathUtils.damp(this.camPhi, this.camDesiredPhi, lambda, dt);
      this.camRadius = THREE.MathUtils.damp(this.camRadius, this.camDesiredRadius, lambda, dt);
      this.positionCameraFromState();
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.timeoutId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.timeoutId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.timeoutId = window.setTimeout(cb, 80);
      }
    };
    this.timeoutId = window.setTimeout(poll, 5);
  }

  private requestRender() {
    if (!this.isSoftwareGl || this.disposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;
      this.stepSimulation(0.05);
      this.renderer.render(this.scene, this.camera);
      this.updateLabels();
      this.afterDraw(() => {
        this.renderBusy = false;
        if (this.renderDirty) this.requestRender();
      });
    });
  }

  private startLoop() {
    if (this.isSoftwareGl) {
      // On software WebGL: render on demand (zero main-thread starvation!)
      this.requestRender();
      return;
    }
    const tick = (ts: number) => {
      if (this.disposed) return;
      this.frameId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, this.lastTs ? (ts - this.lastTs) / 1000 : 0.016);
      this.lastTs = ts;
      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);
      this.updateLabels();
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private emitSnapshot() {
    const sel = this.getItem(this.selectedId);
    this.onSnapshot({
      act: this.act,
      mode: this.mode,
      d0Layout: this.d0Layout,
      paintingId: this.paintingId,
      explode: this.explode,
      d0Open: this.d0Open,
      g1Open: this.g1Open,
      sketsel: this.sketsel,
      dragMode: this.dragMode,
      snapGrid: this.snapGrid,
      selectedId: this.selectedId,
      selectedItem: sel ? this.toItemSnapshot(sel) : null,
      editableList: this.editableItems.map((it) => ({
        id: it.id,
        name: it.name,
        group: it.group,
      })),
      wallColors: { ...this.wallColors },
      toggles: { ...this.toggles },
      truckOption: this.truckOption,
      truckExplode: this.truckExplode,
      truckGate: this.truckGate,
      undoCount: this.undoStack.length,
      webglError: this.webglError,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.timeoutId);
    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('keydown', this.boundKeyDown);
    if (this.envTex) this.envTex.dispose();
    if (this.renderer) this.renderer.dispose();
    if (this.canvasEl && this.canvasEl.parentNode) {
      this.canvasEl.parentNode.removeChild(this.canvasEl);
    }
    this.labelsContainer.innerHTML = '';
  }
}
