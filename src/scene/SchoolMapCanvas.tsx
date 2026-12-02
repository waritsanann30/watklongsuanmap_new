import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  createCanteen,
  createConcreteBuilding,
  createDomeBuilding,
  createFlagpole,
  createFlowerBush,
  createFootballField,
  createFrontEntrance,
  createLowPolyTree,
  createMushroomHouse,
  createParkingLot,
  createStreetLamp,
  createWoodenBuilding,
} from './buildings';
import { BuildingInfo, CAMPUS_LOCATIONS, OVERVIEW_PRESET } from './campusData';
import { createNightAwareMaterials } from './materials';

interface SchoolMapCanvasProps {
  selectedId: string;
  timeOfDay: number;
  showLabels: boolean;
  onSelectLocation: (id: string) => void;
  focusTrigger: number;
}

// Pre-allocated math helpers outside render loop (zero GC)
const _projVec = new THREE.Vector3();
const _targetCam = new THREE.Vector3(...OVERVIEW_PRESET.cameraPos);
const _targetLook = new THREE.Vector3(...OVERVIEW_PRESET.targetPos);
const _skyDay = new THREE.Color(0x87cefa);
const _skyDawn = new THREE.Color(0xfba979);
const _skyDusk = new THREE.Color(0xf472b6);
const _skyNight = new THREE.Color(0x0b1530);
const _skyCurrent = new THREE.Color();
const _sunDay = new THREE.Color(0xfff7ed);
const _sunGolden = new THREE.Color(0xff9e44);
const _moonColor = new THREE.Color(0x93c5fd);
const _hemiSkyDay = new THREE.Color(0xbae6fd);
const _hemiSkyNight = new THREE.Color(0x1e293b);
const _hemiGroundDay = new THREE.Color(0x4d7c0f);
const _hemiGroundNight = new THREE.Color(0x0f172a);
const _hemiSkyCur = new THREE.Color();
const _hemiGroundCur = new THREE.Color();

export const SchoolMapCanvas: React.FC<SchoolMapCanvasProps> = ({
  selectedId,
  timeOfDay,
  showLabels,
  onSelectLocation,
  focusTrigger,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const timeRef = useRef<number>(timeOfDay);
  const showLabelsRef = useRef<boolean>(showLabels);
  const onSelectRef = useRef(onSelectLocation);
  const flyRequestRef = useRef<{ cam: [number, number, number]; target: [number, number, number] } | null>(
    null,
  );
  const [contextLost, setContextLost] = useState(false);

  timeRef.current = timeOfDay;
  showLabelsRef.current = showLabels;
  onSelectRef.current = onSelectLocation;

  // Trigger camera fly-to when selectedId or focusTrigger changes
  useEffect(() => {
    const preset: BuildingInfo =
      selectedId === 'overview'
        ? OVERVIEW_PRESET
        : CAMPUS_LOCATIONS.find((b) => b.id === selectedId) || OVERVIEW_PRESET;
    flyRequestRef.current = {
      cam: preset.cameraPos,
      target: preset.targetPos,
    };
  }, [selectedId, focusTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87cefa);
    scene.fog = new THREE.FogExp2(0x87cefa, 0.0042);

    // Studio RoomEnvironment reflection for metallic roofs, cars, and glass
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.55;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 420);
    camera.position.set(...OVERVIEW_PRESET.cameraPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...OVERVIEW_PRESET.targetPos);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.minDistance = 12;
    controls.maxDistance = 125;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minPolarAngle = 0.12;
    controls.panSpeed = 0.9;
    controls.rotateSpeed = 0.8;
    controls.zoomSpeed = 1.0;

    let isFlying = false;
    controls.addEventListener('start', () => {
      // Immediately cancel scripted fly-to so user controls never fight manual input
      isFlying = false;
      flyRequestRef.current = null;
    });

    // Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x4d7c0f, 0.75);
    hemiLight.position.set(0, 60, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
    sunLight.position.set(42, 62, 34);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 175;
    const d = 58;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0xbfdbfe, 0.45);
    fillLight.position.set(-40, 28, -30);
    scene.add(fillLight);

    // Night point lights (intensity controlled smoothly by night factor)
    const nightPointLights: THREE.PointLight[] = [];
    const lightPositions: Array<[number, number, number, number, number]> = [
      [0, 7.5, -13.5, 28, 2.2], // Wooden building & Flagpole
      [-26, 6.5, 0, 28, 2.0], // Canteen & Dome
      [26, 6.5, 0, 28, 2.0], // Concrete building & Mushroom house
      [0, 6.5, 26.5, 24, 2.2], // Front Gate
      [15, 5.5, 25, 22, 2.0], // School sign & Parking
      [-20, 6.0, 31, 22, 1.8], // West front road lamps
    ];
    for (const [lx, ly, lz, dist, decay] of lightPositions) {
      const pl = new THREE.PointLight(0xffcb6b, 0, dist, decay);
      pl.position.set(lx, ly, lz);
      scene.add(pl);
      nightPointLights.push(pl);
    }

    // Celestial Sun & Moon + Stars
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(3.8, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    );
    scene.add(sunOrb);

    const moonOrb = new THREE.Mesh(
      new THREE.SphereGeometry(2.8, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xf1f5f9 }),
    );
    scene.add(moonOrb);

    const starCount = 420;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * (Math.PI * 0.42);
      const r = 165 + Math.random() * 25;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi) + 12;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.25,
      transparent: true,
      opacity: 0,
      sizeAttenuation: true,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Night-reactive materials
    const mats = createNightAwareMaterials();

    // Extended Horizon Ground (no floating island void!)
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(340, 340),
      new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.95 }),
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.02;
    outerGround.receiveShadow = true;
    scene.add(outerGround);

    // Campus Lawn Base
    const campusLawn = new THREE.Mesh(
      new THREE.BoxGeometry(88, 0.08, 60),
      new THREE.MeshStandardMaterial({ color: 0x76d438, roughness: 0.9 }),
    );
    campusLawn.position.set(0, -0.01, -3);
    campusLawn.receiveShadow = true;
    scene.add(campusLawn);

    // Cream Concrete Walkways (matching map layout)
    const walkMat = new THREE.MeshStandardMaterial({ color: 0xf3e5c8, roughness: 0.85 });
    const addWalkway = (x: number, z: number, w: number, dLen: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, dLen), walkMat);
      mesh.position.set(x, 0.025, z);
      mesh.receiveShadow = true;
      scene.add(mesh);
    };
    // North, South, West, East inner loop paths
    addWalkway(0, -13.2, 57.5, 2.4);
    addWalkway(0, 12.6, 57.5, 2.4);
    addWalkway(-27.6, 4.5, 2.4, 37.5);
    addWalkway(27.6, 4.5, 2.4, 37.5);
    // Front perimeter path & entrance spine
    addWalkway(0, 22.8, 57.5, 2.4);
    addWalkway(0, 25.6, 8.8, 6.2);
    addWalkway(0, 17.8, 3.6, 9.6);

    // Register clickable building groups for 3D raycasting
    const clickableRoots: THREE.Object3D[] = [];
    const registerBuilding = (id: string, obj: THREE.Object3D) => {
      obj.userData.locationId = id;
      obj.traverse((child) => {
        child.userData.locationId = id;
      });
      clickableRoots.push(obj);
      scene.add(obj);
    };

    // 1. 2-Story Wooden Building (Purple Roof - Center Back / North)
    const woodenBuilding = createWoodenBuilding(mats);
    woodenBuilding.position.set(0, 0, -20.5);
    registerBuilding('wooden_building', woodenBuilding);

    // 2. Flagpole Plaza (Center in front of wooden building)
    const { group: flagpoleGroup, flagMesh, basePositions: flagBasePos } = createFlagpole(maxAniso);
    flagpoleGroup.position.set(0, 0, -10.5);
    registerBuilding('flagpole', flagpoleGroup);

    // 3. Football Field & Playground (Center)
    const fieldGroup = createFootballField(maxAniso);
    fieldGroup.position.set(-1, 0, 1.8);
    registerBuilding('football_field', fieldGroup);

    // 4. Canteen (Pink Roof - Far Left)
    const canteenGroup = createCanteen(mats);
    canteenGroup.position.set(-34, 0, -1);
    registerBuilding('canteen', canteenGroup);

    // 5. Dome Building (Silver Roof - Left-Center)
    const domeGroup = createDomeBuilding(mats);
    domeGroup.position.set(-20.5, 0, 1);
    registerBuilding('dome', domeGroup);

    // 6. 2-Story Concrete Building (Orange Roof - Far Right)
    const concreteGroup = createConcreteBuilding(mats);
    concreteGroup.position.set(34, 0, -1);
    registerBuilding('concrete_building', concreteGroup);

    // 7. Mushroom House (Blue Roof - Right-Center)
    const mushroomGroup = createMushroomHouse(mats);
    mushroomGroup.position.set(20.5, 0, -1.5);
    registerBuilding('mushroom_house', mushroomGroup);

    // 8. Parking Lot (Front Right)
    const parkingGroup = createParkingLot(mats, maxAniso);
    parkingGroup.position.set(20.5, 0, 17.5);
    registerBuilding('parking', parkingGroup);

    // 9. Front Road, Fence, Gate & School Sign
    const entranceGroup = createFrontEntrance(mats, maxAniso);
    scene.add(entranceGroup);
    // Invisible raycast proxy for Gate & Sign
    const gateProxy = new THREE.Mesh(
      new THREE.BoxGeometry(11, 5.5, 3),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    gateProxy.position.set(0, 2.75, 26);
    gateProxy.userData.locationId = 'gate';
    clickableRoots.push(gateProxy);
    scene.add(gateProxy);

    const signProxy = new THREE.Mesh(
      new THREE.BoxGeometry(12.5, 5, 2),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    signProxy.position.set(14.4, 2.5, 26.2);
    signProxy.userData.locationId = 'school_sign';
    clickableRoots.push(signProxy);
    scene.add(signProxy);

    // Campus Trees (matching the map placement + surrounding natural perimeter)
    const treePlacements: Array<[number, number, number, number]> = [
      // Inside & around campus
      [-28, -22, 1.15, 0x22c55e],
      [-34, -21, 1.0, 0x16a34a],
      [28, -22, 1.15, 0x22c55e],
      [35, -20, 0.95, 0x16a34a],
      [-39, 17, 1.15, 0x22c55e],
      [-31, 20, 1.0, 0x15803d],
      [39, 17, 1.1, 0x22c55e],
      [31, 20, 0.95, 0x16a34a],
      [-15, 17.5, 0.95, 0x22c55e],
      [6.5, 17.5, 0.95, 0x16a34a],
      [-14, -6, 0.85, 0x22c55e],
      [-14, 7.5, 0.85, 0x16a34a],
      [12.5, -6, 0.85, 0x22c55e],
      [12.5, 7.5, 0.85, 0x16a34a],
      // Outside front fence trees
      [-36, 28, 1.0, 0x16a34a],
      [-26, 28, 1.1, 0x22c55e],
      [-15, 28, 1.0, 0x15803d],
      [26, 28, 1.05, 0x22c55e],
      [36, 28, 1.0, 0x16a34a],
      // Background perimeter grove (natural outdoor frame)
      [-54, -36, 1.5, 0x15803d],
      [-36, -38, 1.6, 0x16a34a],
      [-16, -38, 1.4, 0x22c55e],
      [10, -39, 1.5, 0x16a34a],
      [32, -38, 1.6, 0x15803d],
      [52, -35, 1.4, 0x22c55e],
      [-55, -10, 1.4, 0x16a34a],
      [-54, 12, 1.5, 0x15803d],
      [54, -12, 1.45, 0x22c55e],
      [55, 10, 1.5, 0x16a34a],
    ];
    for (const [tx, tz, sc, col] of treePlacements) {
      const tree = createLowPolyTree(sc, col);
      tree.position.set(tx, 0, tz);
      tree.rotation.y = (tx * 0.7 + tz) % (Math.PI * 2);
      scene.add(tree);
    }

    // Flower Bushes along wooden building, sign & front fence
    const flowerColors = [0xf472b6, 0xfbbf24, 0xfb7185, 0xc084fc];
    const bushSpots: Array<[number, number]> = [
      [-18, -15.2],
      [-9, -15.2],
      [9, -15.2],
      [18, -15.2],
      [-23, 27.1],
      [-12, 27.1],
      [-7.2, 27.1],
      [7.2, 27.1],
      [11, 27.5],
      [14.4, 27.5],
      [17.8, 27.5],
      [24, 27.1],
      [33, 27.1],
      [17, 21.5],
      [20.5, 21.5],
      [24, 21.5],
    ];
    bushSpots.forEach(([bx, bz], idx) => {
      const bush = createFlowerBush(flowerColors[idx % flowerColors.length]);
      bush.position.set(bx, 0, bz);
      scene.add(bush);
    });

    // Street Lamps along Front Road and Inner Campus Walkways
    const lampSpecs: Array<[number, number, number]> = [
      [-34, 28.6, Math.PI / 2],
      [-20, 28.6, Math.PI / 2],
      [-8, 28.6, Math.PI / 2],
      [8, 28.6, Math.PI / 2],
      [22, 28.6, Math.PI / 2],
      [36, 28.6, Math.PI / 2],
      // Inner campus walkway lamps
      [-26, -12.6, 0],
      [-13, -12.6, Math.PI / 2],
      [13, -12.6, Math.PI / 2],
      [26, -12.6, Math.PI],
      [-26, 12.2, 0],
      [26, 12.2, Math.PI],
    ];
    for (const [lx, lz, rotY] of lampSpecs) {
      const { group: lamp } = createStreetLamp(mats);
      lamp.position.set(lx, 0, lz);
      lamp.rotation.y = rotY;
      scene.add(lamp);
    }

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycast click-to-focus on 3D buildings (only when not dragging)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableRoots, true);
      if (hits.length > 0) {
        const locId = hits[0].object.userData.locationId as string | undefined;
        if (locId) {
          onSelectRef.current(locId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize handling
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation / Render Loop
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const updateEnvironmentByTime = (hour: number, elapsed: number) => {
      // Compute nightFactor: 0 = full bright day, 1 = deep night
      // Dawn: 5.5 -> 7.5, Dusk: 17.0 -> 19.2
      let nightFactor = 0;
      let sunsetWarmth = 0;
      if (hour >= 19.2 || hour < 5.5) {
        nightFactor = 1;
      } else if (hour >= 17.0 && hour < 19.2) {
        nightFactor = THREE.MathUtils.smoothstep(hour, 17.0, 19.2);
        sunsetWarmth = Math.sin(nightFactor * Math.PI);
      } else if (hour >= 5.5 && hour < 7.5) {
        nightFactor = 1 - THREE.MathUtils.smoothstep(hour, 5.5, 7.5);
        sunsetWarmth = Math.sin(nightFactor * Math.PI) * 0.85;
      }

      // Sky color blending
      if (sunsetWarmth > 0.05) {
        const horizonMix = hour > 12 ? _skyDusk : _skyDawn;
        _skyCurrent.copy(_skyDay).lerp(_skyNight, nightFactor).lerp(horizonMix, sunsetWarmth * 0.72);
      } else {
        _skyCurrent.copy(_skyDay).lerp(_skyNight, nightFactor);
      }
      (scene.background as THREE.Color).copy(_skyCurrent);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_skyCurrent);
      }

      // Sun trajectory (6:00 -> 18:00 arc)
      const sunAngle = ((hour - 6) / 12) * Math.PI;
      const sunVisible = hour >= 5.2 && hour <= 18.8;
      sunOrb.visible = sunVisible;
      sunOrb.position.set(
        Math.cos(sunAngle) * -105,
        Math.sin(sunAngle) * 88,
        -45,
      );

      // Moon trajectory (opposite of sun)
      const moonAngle = sunAngle + Math.PI;
      const moonVisible = nightFactor > 0.15;
      moonOrb.visible = moonVisible;
      moonOrb.position.set(
        Math.cos(moonAngle) * -100,
        Math.max(12, Math.sin(moonAngle) * 85),
        -45,
      );

      // Key light shifts from warm sun to cool moon
      if (nightFactor < 0.75) {
        sunLight.position.set(
          Math.cos(sunAngle) * -55 || 35,
          Math.max(18, Math.sin(sunAngle) * 65),
          32,
        );
        sunLight.color.copy(_sunDay).lerp(_sunGolden, sunsetWarmth);
        sunLight.intensity = THREE.MathUtils.lerp(1.9, 0.35, nightFactor);
      } else {
        sunLight.position.set(-28, 46, -24);
        sunLight.color.copy(_moonColor);
        sunLight.intensity = 0.45;
      }

      // Hemisphere & Fill balance
      _hemiSkyCur.copy(_hemiSkyDay).lerp(_hemiSkyNight, nightFactor);
      _hemiGroundCur.copy(_hemiGroundDay).lerp(_hemiGroundNight, nightFactor);
      hemiLight.color.copy(_hemiSkyCur);
      hemiLight.groundColor.copy(_hemiGroundCur);
      hemiLight.intensity = THREE.MathUtils.lerp(0.82, 0.34, nightFactor);
      fillLight.intensity = THREE.MathUtils.lerp(0.45, 0.18, nightFactor);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.58, 0.18, nightFactor);

      // Stars visibility
      starMat.opacity = THREE.MathUtils.clamp((nightFactor - 0.35) * 1.4, 0, 0.92);
      stars.rotation.y = elapsed * 0.004;

      // Building Windows, Street Lamps, Floodlights, Headlights & PointLights!
      const lightsOn = THREE.MathUtils.smoothstep(nightFactor, 0.32, 0.78);
      for (const wm of mats.windowMats) {
        wm.emissiveIntensity = lightsOn * 1.9;
      }
      mats.warmLampBulbMat.emissiveIntensity = 0.08 + lightsOn * 2.6;
      mats.signSpotMat.emissiveIntensity = lightsOn * 2.0;
      mats.carHeadlightMat.emissiveIntensity = lightsOn * 1.8;
      mats.groundLightPoolMat.opacity = lightsOn * 0.52;

      for (const pl of nightPointLights) {
        pl.intensity = lightsOn * 42;
      }
    };

    const updateProjectedLabels = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const visible = showLabelsRef.current;

      for (const loc of CAMPUS_LOCATIONS) {
        const el = labelRefs.current[loc.id];
        if (!el || !loc.labelPos) continue;
        if (!visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        _projVec.set(loc.labelPos[0], loc.labelPos[1], loc.labelPos[2]);
        _projVec.project(camera);

        if (_projVec.z > 1 || _projVec.z < -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const x = (_projVec.x * 0.5 + 0.5) * w;
        const y = (-_projVec.y * 0.5 + 0.5) * h;

        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      }
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // Check new fly-to request
      if (flyRequestRef.current) {
        _targetCam.set(...flyRequestRef.current.cam);
        _targetLook.set(...flyRequestRef.current.target);
        flyRequestRef.current = null;
        isFlying = true;
      }

      if (isFlying) {
        const lambda = 4.6;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCam.x, lambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCam.y, lambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCam.z, lambda, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, lambda, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, lambda, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, lambda, delta);

        if (
          camera.position.distanceTo(_targetCam) < 0.08 &&
          controls.target.distanceTo(_targetLook) < 0.08
        ) {
          isFlying = false;
        }
      }

      controls.update();

      // Animate waving Thai flag vertices smoothly
      const posAttr = flagMesh.geometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = flagBasePos[i * 3];
        const by = flagBasePos[i * 3 + 1];
        const distRatio = bx / 3.0;
        const wave = Math.sin(elapsed * 4.5 - bx * 2.2) * 0.22 * distRatio;
        const flutter = Math.cos(elapsed * 7.2 - by * 2.0) * 0.05 * distRatio;
        posAttr.setZ(i, wave + flutter);
      }
      posAttr.needsUpdate = true;

      // Update lighting & time of day
      updateEnvironmentByTime(timeRef.current, elapsed);

      renderer.render(scene, camera);
      updateProjectedLabels();

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      envRT.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          const m = obj.material;
          if (Array.isArray(m)) {
            m.forEach((mat) => mat.dispose());
          } else if (m) {
            m.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Dedicated empty Three.js WebGL canvas mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Projected 3D-to-2D Floating Thai Building Labels */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {CAMPUS_LOCATIONS.map((loc) => {
          const isSelected = selectedId === loc.id;
          return (
            <button
              key={loc.id}
              ref={(el) => {
                labelRefs.current[loc.id] = el;
              }}
              type="button"
              onClick={() => onSelectLocation(loc.id)}
              style={{ opacity: 0 }}
              className={`group absolute top-0 left-0 flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold shadow-md transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                isSelected
                  ? 'bg-slate-900 text-white border border-amber-400 shadow-lg scale-105'
                  : 'bg-white/95 text-slate-900 border border-slate-300/80 hover:bg-slate-900 hover:text-white'
              }`}
              title={`คลิกเพื่อดู ${loc.name}`}
            >
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: loc.accentColor }}
                aria-hidden="true"
              />
              <span>{loc.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* WebGL Context Lost graceful fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/90 text-white p-6">
          <div className="max-w-sm text-center space-y-2">
            <h2 className="text-lg font-semibold">กำลังกู้คืนการแสดงผล 3 มิติ</h2>
            <p className="text-sm text-slate-300">
              กราฟิก 3 มิติถูกหยุดชั่วคราว กรุณารอสักครู่หรือรีเฟรชหน้าเว็บ
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
