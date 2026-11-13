'use client';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Flag,
  MapPin,
  Navigation,
  X,
} from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { locations } from './locations';
import { createScenery } from './scenery';
import LocationMedia from './location-media';
import {
  canWalk,
  worldBounds,
  cityCenter,
  destinationPoint,
  standingCity,
  walk,
  type WalkingPosition,
} from './exploration';

type Props = {
  journeyId: string;
  openCities: number;
  selected: number;
  explore: boolean;
  zoom: number;
  reset: number;
  travel: { number: number; serial: number };
  onSelect: (n: number) => void;
  onVisit: (n: number) => void;
  onUnavailable: () => void;
};
const directions = [
  { name: 'Jalan maju', key: 'up', icon: ArrowUp },
  { name: 'Jalan ke kiri', key: 'left', icon: ArrowLeft },
  { name: 'Jalan mundur', key: 'down', icon: ArrowDown },
  { name: 'Jalan ke kanan', key: 'right', icon: ArrowRight },
];
const keyDirection: Record<string, string> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};
export default function KhatamWorld(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const story = useRef<HTMLDialogElement>(null);
  const locationPin = useRef<HTMLDivElement>(null);
  const destinationPin = useRef<HTMLDivElement>(null);
  const input = useRef(new Set<string>());
  const latest = useRef(props);
  const [nearby, setNearby] = useState<number | null>(null);
  const [city, setCity] = useState(0);
  const [storyCity, setStoryCity] = useState(0);
  const [openPin, setOpenPin] = useState<'location' | 'destination' | null>(null);
  const pinId = useId();
  useEffect(() => setOpenPin(null), [props.explore]);
  useEffect(() => {
    if (!openPin) return;
    const outside = (event: PointerEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest('.khatam-map-pin'))
        setOpenPin(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setOpenPin(null);
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape, true);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape, true);
    };
  }, [openPin]);
  useEffect(() => {
    latest.current = props;
    if (!props.explore) input.current.clear();
  }, [props]);
  useEffect(() => {
    if (props.explore) host.current?.querySelector('canvas')?.focus({ preventScroll: true });
  }, [props.explore]);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'low-power',
      });
    } catch {
      latest.current.onUnavailable();
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setClearColor('#e7e4d9');
    renderer.domElement.setAttribute(
      'aria-label',
      'Dunia jelajah khatam. Dalam mode bermain, gunakan tombol arah atau W A S D untuk berjalan, dan geser untuk memutar pandangan.',
    );
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.tabIndex = 0;
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const fog = new THREE.Fog('#e7e4d9', 55, 150);
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1500);
    const overviewCamera = new THREE.OrthographicCamera(-200, 200, 200, -200, 0.1, 2200);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = 1.4;
    const ambient = new THREE.HemisphereLight('#fff8e6', '#819074', 2);
    scene.add(ambient);
    const sun = new THREE.DirectionalLight('#ffe6bb', 2.4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = sun.shadow.camera.bottom = -16;
    sun.shadow.camera.right = sun.shadow.camera.top = 16;
    sun.shadow.normalBias = 0.04;
    scene.add(sun, sun.target);
    const mats = {
      sand: new THREE.MeshStandardMaterial({ color: '#d3bd91', roughness: 0.95 }),
      grass: new THREE.MeshStandardMaterial({ color: '#a9bc85', roughness: 1 }),
      earth: new THREE.MeshStandardMaterial({ color: '#a78e68', roughness: 1 }),
      rock: new THREE.MeshStandardMaterial({ color: '#a7a18f', roughness: 1 }),
      white: new THREE.MeshStandardMaterial({ color: '#f1e5ca', roughness: 0.9 }),
      wood: new THREE.MeshStandardMaterial({ color: '#866344', roughness: 0.9 }),
      green: new THREE.MeshStandardMaterial({ color: '#547a55', roughness: 1 }),
      dark: new THREE.MeshStandardMaterial({ color: '#2e4a40', roughness: 0.9 }),
      gold: new THREE.MeshStandardMaterial({ color: '#c69a42', roughness: 0.75 }),
      water: new THREE.MeshStandardMaterial({ color: '#72abb4', roughness: 0.27, metalness: 0.15 }),
      cloud: new THREE.MeshStandardMaterial({ color: '#c2c7bd', roughness: 1 }),
      skin: new THREE.MeshStandardMaterial({ color: '#b58b68', roughness: 1 }),
    };
    const geo = {
      box: new THREE.BoxGeometry(1, 1, 1),
      sphere: new THREE.SphereGeometry(1, 12, 8),
      cylinder: new THREE.CylinderGeometry(1, 1, 1, 12),
      cone: new THREE.ConeGeometry(1, 1, 6),
    };
    const mesh = (
      shape: THREE.BufferGeometry,
      mat: THREE.Material,
      parent: THREE.Object3D,
      x: number,
      y: number,
      z: number,
      sx = 1,
      sy = 1,
      sz = 1,
    ) => {
      const object = new THREE.Mesh(shape, mat);
      object.position.set(x, y, z);
      object.scale.set(sx, sy, sz);
      object.castShadow = object.receiveShadow = true;
      parent.add(object);
      return object;
    };
    const worlds: {
      base: THREE.Group;
      content: THREE.Group;
      cloud: THREE.Group;
      label: THREE.Sprite;
    }[] = [];
    const pickable: THREE.Object3D[] = [];
    const textures: THREE.Texture[] = [];
    const scenery = createScenery();
    const route = new THREE.CatmullRomCurve3([
      ...locations.map((_, i) => {
        const p = cityCenter(i);
        return new THREE.Vector3(p.x, 0.1, p.z);
      }),
      new THREE.Vector3(destinationPoint.x, 0.1, destinationPoint.z),
    ]);
    const coast = Array.from({ length: 96 }, (_, i) => {
      const angle = (i / 96) * Math.PI * 2,
        variation = 1 + Math.sin(angle * 5 + 0.5) * 0.045 + Math.cos(angle * 9) * 0.025;
      return new THREE.Vector2(
        Math.cos(angle) * worldBounds.x * variation,
        Math.sin(angle) * worldBounds.z * variation,
      );
    });
    const outline = new THREE.Shape(coast);
    const terrain = new THREE.ExtrudeGeometry(outline, {
      depth: 10,
      bevelEnabled: true,
      bevelSize: 0.6,
      bevelThickness: 0.4,
      bevelSegments: 2,
      steps: 1,
    }).rotateX(-Math.PI / 2);
    mesh(terrain, mats.earth, scene, 0, -10.5, 0);
    const top = new THREE.ShapeGeometry(outline).rotateX(-Math.PI / 2);
    mesh(top, mats.sand, scene, 0, 0.08, 0);
    // Shared geometry keeps the wider landscape inexpensive on mobile GPUs.
    const dunes: THREE.Matrix4[] = [],
      trunks: THREE.Matrix4[] = [],
      crowns: THREE.Matrix4[] = [];
    const transform = new THREE.Object3D();
    for (let i = 0; i < 260; i++) {
      const x = Math.sin(i * 2.399) * 490,
        z = Math.cos(i * 1.71) * 225;
      if (
        locations.some((_, j) => {
          const p = cityCenter(j);
          return Math.hypot(p.x - x, p.z - z) < 29;
        })
      )
        continue;
      transform.position.set(x, 1.5 + (i % 3), z);
      transform.scale.set(4 + (i % 4), 3 + (i % 3) * 2, 3 + (i % 5));
      transform.rotation.set(0, i, 0);
      transform.updateMatrix();
      dunes.push(transform.matrix.clone());
      const tx = x + 4,
        tz = z + 3;
      transform.position.set(tx, 1.3, tz);
      transform.scale.set(0.12, 2.6, 0.12);
      transform.rotation.set(0, 0, 0);
      transform.updateMatrix();
      trunks.push(transform.matrix.clone());
      for (let leaf = 0; leaf < 3; leaf++) {
        transform.position.set(tx, 2.8, tz);
        transform.scale.set(1.5, 0.2, 0.5);
        transform.rotation.set(0, (leaf * Math.PI) / 3, 0);
        transform.updateMatrix();
        crowns.push(transform.matrix.clone());
      }
    }
    for (const [shape, mat, matrices] of [
      [geo.sphere, mats.earth, dunes],
      [geo.cylinder, mats.wood, trunks],
      [geo.sphere, mats.green, crowns],
    ] as const) {
      const instances = new THREE.InstancedMesh(shape, mat, matrices.length);
      matrices.forEach((matrix, i) => instances.setMatrixAt(i, matrix));
      instances.castShadow = instances.receiveShadow = true;
      scene.add(instances);
    }
    mesh(
      new THREE.TubeGeometry(route, 900, 2, 6, false).scale(1, 0.06, 1),
      mats.white,
      scene,
      0,
      0.14,
      0,
    );
    const travelledGeometry = new THREE.BufferGeometry().setFromPoints(route.getPoints(900));
    const travelled = new THREE.Line(
      travelledGeometry,
      new THREE.LineBasicMaterial({ color: '#3d775a' }),
    );
    travelled.position.y = 0.7;
    scene.add(travelled);
    const selection = mesh(
      new THREE.RingGeometry(2.5, 2.9, 48),
      new THREE.MeshBasicMaterial({ color: '#b08537', side: THREE.DoubleSide }),
      scene,
      0,
      0.2,
      0,
    );
    selection.rotation.x = -Math.PI / 2;
    selection.castShadow = false;
    const barrier = new THREE.Group();
    scene.add(barrier);
    for (const x of [-2, 2]) mesh(geo.cylinder, mats.wood, barrier, x, 1.2, 0, 0.12, 2.4, 0.12);
    mesh(geo.box, mats.wood, barrier, 0, 1.35, 0, 4.2, 0.3, 0.18);
    mesh(geo.box, mats.gold, barrier, 0, 1.1, 0.16, 0.45, 0.45, 0.2);
    mesh(new THREE.TorusGeometry(0.2, 0.06, 6, 16), mats.gold, barrier, 0, 1.45, 0.17);
    locations.forEach((location, index) => {
      const base = new THREE.Group(),
        content = new THREE.Group(),
        cloud = new THREE.Group();
      const center = cityCenter(index);
      base.position.set(center.x, 0, center.z);
      content.position.copy(base.position);
      cloud.position.copy(base.position);
      scene.add(base, content, cloud);
      const ground = mesh(
        geo.cylinder,
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
        base,
        0,
        -0.04,
        0,
        23,
        0.1,
        23,
      );
      ground.userData.stop = index + 1;
      pickable.push(ground);
      scenery.build(location.scene, content);
      mesh(geo.cylinder, mats.gold, content, 0, 0.12, -2.5, 0.6, 0.15, 0.6);
      for (let i = 0; i < 5; i++)
        mesh(
          geo.sphere,
          mats.cloud,
          cloud,
          Math.sin(i * 2.4) * 6,
          1.2 + (i % 2),
          Math.cos(i * 2.4) * 4,
          4.5,
          1.3,
          4,
        );
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 64;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#f7f3e8';
      ctx.beginPath();
      ctx.roundRect(0, 0, 256, 64, 12);
      ctx.fill();
      ctx.fillStyle = '#294d3d';
      ctx.font = '600 30px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        index === 0 ? 'Awal perjalanan' : index === 29 ? 'Tujuan khatam' : `Juz ${index + 1}`,
        128,
        33,
        244,
      );
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      textures.push(texture);
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false }));
      label.position.set(center.x, 5, center.z);
      label.scale.set(22, 5.5, 1);
      scene.add(label);
      worlds.push({ base, content, cloud, label });
    });
    const destination = new THREE.Group();
    destination.position.set(destinationPoint.x, 0.1, destinationPoint.z);
    scene.add(destination);
    scenery.buildDestination(destination);
    destination.scale.setScalar(14);
    const traveller = new THREE.Group();
    scene.add(traveller);
    mesh(geo.cone, mats.white, traveller, 0, 0.6, 0, 0.38, 1, 0.38);
    mesh(geo.sphere, mats.skin, traveller, 0, 1.32, 0, 0.23, 0.25, 0.23);
    mesh(geo.cylinder, mats.white, traveller, 0, 1.53, 0, 0.3, 0.08, 0.3);
    mesh(geo.box, mats.dark, traveller, 0, 0.9, -0.3, 0.5, 0.55, 0.24);
    const legs = [-0.16, 0.16].map((x) =>
      mesh(geo.box, mats.dark, traveller, x, 0.18, 0, 0.18, 0.36, 0.25),
    );
    const halo = mesh(
      new THREE.RingGeometry(0.52, 0.6, 24),
      new THREE.MeshBasicMaterial({ color: '#a27c37', side: THREE.DoubleSide }),
      traveller,
      0,
      0.13,
      0,
    );
    halo.rotation.x = -Math.PI / 2;
    halo.castShadow = false;
    const storageKey = `sq:khatam-walk:${props.journeyId}`;
    const initialCity = cityCenter(
      Math.max(0, Math.min(props.travel.number - 1, props.openCities - 1)),
    );
    let position: WalkingPosition = { ...initialCity, z: initialCity.z + 2 };
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
      if (props.travel.serial === 0 && saved && canWalk(saved, latest.current.openCities))
        position = saved;
    } catch {
      /* Exploration state never affects reading progress. */
    }
    traveller.position.set(position.x, 0.1, position.z);
    camera.position.set(position.x, 9, position.z + 16);
    controls.target.set(position.x, 1, position.z);
    const forward = new THREE.Vector3(),
      right = new THREE.Vector3(),
      delta = new THREE.Vector3(),
      oldTarget = new THREE.Vector3();
    const updateSize = () => {
      if (!element.clientWidth || !element.clientHeight) return;
      camera.aspect = element.clientWidth / element.clientHeight;
      camera.updateProjectionMatrix();
      // Keep the horizontal rotation and lower the overview elevation by 15 degrees.
      const start = cityCenter(0);
      overviewCamera.position.set(
        (-(destinationPoint.z - start.z) * 1000) / (destinationPoint.x - start.x),
        850,
        1000,
      );
      overviewCamera.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 6);
      const groundDistance = Math.hypot(overviewCamera.position.x, overviewCamera.position.z);
      overviewCamera.position.y =
        Math.tan(Math.atan2(overviewCamera.position.y, groundDistance) - Math.PI / 12) *
        groundDistance;
      overviewCamera.lookAt(0, 0, 0);
      overviewCamera.updateMatrixWorld();
      const bounds = new THREE.Box3().setFromPoints([
        ...coast.map((point) =>
          new THREE.Vector3(point.x, 0, -point.y).applyMatrix4(overviewCamera.matrixWorldInverse),
        ),
        new THREE.Vector3(destinationPoint.x, 108, destinationPoint.z).applyMatrix4(
          overviewCamera.matrixWorldInverse,
        ),
      ]);
      const center = bounds.getCenter(new THREE.Vector3());
      const size =
        Math.max(
          (bounds.max.y - bounds.min.y) / 2,
          (bounds.max.x - bounds.min.x) / 2 / camera.aspect,
        ) * 1.02;
      overviewCamera.left = center.x - size * camera.aspect;
      overviewCamera.right = center.x + size * camera.aspect;
      overviewCamera.top = center.y + size;
      overviewCamera.bottom = center.y - size;
      overviewCamera.updateProjectionMatrix();
      renderer.setSize(element.clientWidth, element.clientHeight);
    };
    const projectPin = (
      node: HTMLDivElement | null,
      point: THREE.Vector3,
      activeCamera: THREE.Camera,
    ) => {
      if (!node) return;
      const projected = point.project(activeCamera);
      const offscreen =
        projected.z > 1 ||
        projected.z < -1 ||
        Math.abs(projected.x) > 1 ||
        Math.abs(projected.y) > 1;
      const half = node.offsetWidth / 2 + 8;
      const pinned = latest.current.explore && offscreen;
      const x = pinned
        ? element.clientWidth - 14 - node.offsetWidth / 2
        : Math.max(
            half,
            Math.min(element.clientWidth - half, ((projected.x + 1) * element.clientWidth) / 2),
          );
      const y = pinned
        ? 65 + node.offsetHeight
        : Math.max(
            node.offsetHeight + (latest.current.explore ? 62 : 14),
            Math.min(element.clientHeight - 35, ((1 - projected.y) * element.clientHeight) / 2),
          );
      node.dataset.offscreen = String(offscreen);
      node.dataset.ready = 'true';
      node.dataset.popupAlign = x > element.clientWidth / 2 ? 'right' : 'left';
      node.dataset.popupSide = y < 124 ? 'below' : 'above';
      node.style.left = `${x}px`;
      node.style.top = `${y}px`;
    };
    const observer = new ResizeObserver(updateSize);
    observer.observe(element);
    updateSize();
    let visible = true;
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) input.current.clear();
    });
    visibility.observe(element);
    const clearInput = () => input.current.clear();
    window.addEventListener('blur', clearInput);
    document.addEventListener('visibilitychange', clearInput);
    const lost = (event: Event) => {
      event.preventDefault();
      latest.current.onUnavailable();
    };
    renderer.domElement.addEventListener('webglcontextlost', lost);
    const pointer = new THREE.Vector2(),
      raycaster = new THREE.Raycaster();
    let down = { x: 0, y: 0 };
    const pointerDown = (event: PointerEvent) => {
      down = { x: event.clientX, y: event.clientY };
    };
    const pointerUp = (event: PointerEvent) => {
      if (latest.current.explore || Math.hypot(event.clientX - down.x, event.clientY - down.y) > 6)
        return;
      const box = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((event.clientX - box.left) / box.width) * 2 - 1,
        (-(event.clientY - box.top) / box.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, overviewCamera);
      const hit = raycaster.intersectObjects(pickable)[0];
      if (hit) latest.current.onSelect(hit.object.userData.stop);
    };
    renderer.domElement.addEventListener('pointerdown', pointerDown);
    renderer.domElement.addEventListener('pointerup', pointerUp);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let lastTime = 0,
      lastHUD = 0,
      lastStore = 0,
      lastCity = -1,
      lastNearby = -2,
      lastReset = props.reset,
      lastTravel = props.travel.serial,
      wasPlaying = false;
    const animate = (time: number) => {
      const view = latest.current,
        playing = view.explore;
      if (view.travel.serial !== lastTravel || !canWalk(position, view.openCities)) {
        const target = Math.min(view.travel.number - 1, view.openCities - 1),
          center = cityCenter(Math.max(0, target));
        position = { ...center, z: center.z + 2 };
        camera.position.set(position.x, 9, position.z + 16);
        controls.target.set(position.x, 1, position.z);
        lastTravel = view.travel.serial;
        element.dataset.walkerX = position.x.toFixed(3);
        element.dataset.walkerZ = position.z.toFixed(3);
        element.dataset.city = String(target + 1);
        setCity(Math.max(0, target));
      }
      if (document.visibilityState !== 'visible' || !visible) {
        lastTime = time;
        return;
      }
      const dt = Math.min((time - lastTime) / 1000, 0.08);
      if (time - lastTime < 30) return;
      lastTime = time;
      if (view.reset !== lastReset) {
        camera.position.set(position.x, 9, position.z + 16);
        lastReset = view.reset;
      }
      const keys = input.current;
      if (playing && !story.current?.open) {
        camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();
        right.crossVectors(forward, camera.up).normalize();
        const vertical = Number(keys.has('up')) - Number(keys.has('down')),
          horizontal = Number(keys.has('right')) - Number(keys.has('left'));
        const dx = forward.x * vertical + right.x * horizontal,
          dz = forward.z * vertical + right.z * horizontal;
        const next = walk(position, dx, dz, dt, view.openCities);
        const collides = scenery.collides(next);
        if (!collides) {
          const moving = Math.hypot(next.x - position.x, next.z - position.z) > 0.001;
          if (moving) traveller.rotation.y = Math.atan2(next.x - position.x, next.z - position.z);
          position = next;
          legs.forEach((leg, i) => {
            leg.rotation.x =
              moving && !reduced.matches ? Math.sin(time / 110 + i * Math.PI) * 0.45 : 0;
          });
        }
      }
      traveller.position.set(position.x, 0.12, position.z);
      traveller.scale.setScalar(playing ? 1 : 12);
      destination.scale.setScalar(playing ? 1 : 14);
      if (playing) {
        if (!wasPlaying) {
          controls.target.set(position.x, 1, position.z);
          camera.position.set(position.x, 9, position.z + 16);
        } else {
          oldTarget.copy(controls.target);
          controls.target.set(position.x, 1, position.z);
          delta.subVectors(controls.target, oldTarget);
          camera.position.add(delta);
        }
        const offset = camera.position
          .clone()
          .sub(controls.target)
          .normalize()
          .multiplyScalar(22 / view.zoom);
        camera.position.copy(controls.target).add(offset);
      } else {
        overviewCamera.zoom = view.zoom;
        overviewCamera.updateProjectionMatrix();
      }
      controls.enabled = playing;
      renderer.domElement.style.touchAction = playing ? 'none' : 'pan-y';
      wasPlaying = playing;
      scene.fog = playing ? fog : null;
      worlds.forEach((area, i) => {
        const open = i < view.openCities,
          center = cityCenter(i),
          close = !playing || Math.hypot(center.x - position.x, center.z - position.z) < 80;
        area.base.visible = close;
        area.content.visible = (open || !playing) && close;
        area.cloud.visible = playing && !open && close;
        area.label.visible = !playing && (i === 0 || i === 29 || i === view.selected - 1);
        area.label.material.opacity = open ? 1 : 0.6;
      });
      travelledGeometry.setDrawRange(
        0,
        Math.max(1, Math.round(((view.openCities - 1) / 29) * 900)),
      );
      const selectedCenter = cityCenter(view.selected - 1);
      selection.position.set(selectedCenter.x, 0.3, selectedCenter.z);
      selection.visible = !playing;
      barrier.visible = view.openCities < 30;
      if (barrier.visible) {
        const a = cityCenter(view.openCities - 1),
          b = cityCenter(view.openCities);
        barrier.position.set((a.x + b.x) / 2, 0.1, (a.z + b.z) / 2);
        barrier.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      }
      sun.position.set(position.x - 8, 18, position.z + 8);
      sun.target.position.set(position.x, 0, position.z);
      const currentCity = standingCity(position, view.openCities);
      const night = playing && currentCity >= 0 && locations[currentCity].theme === 'night';
      renderer.setClearColor(night ? '#172e40' : '#e7e4d9');
      fog.color.set(night ? '#172e40' : '#e7e4d9');
      ambient.intensity = night ? 0.9 : 2;
      sun.intensity = night ? 0.55 : 2.4;
      const center = currentCity >= 0 ? cityCenter(currentCity) : null;
      const near =
        center && Math.hypot(position.x - center.x, position.z - (center.z - 2.5)) < 2.5
          ? currentCity
          : null;
      if (playing) {
        controls.update();
        camera.updateMatrixWorld();
      }
      if (time - lastHUD > 150) {
        if (currentCity >= 0 && currentCity !== lastCity) {
          lastCity = currentCity;
          setCity(currentCity);
        }
        if ((near ?? -1) !== lastNearby) {
          lastNearby = near ?? -1;
          setNearby(near);
        }
        element.dataset.walkerX = position.x.toFixed(3);
        element.dataset.walkerZ = position.z.toFixed(3);
        element.dataset.city = String(currentCity + 1);
        element.dataset.scene = currentCity >= 0 ? locations[currentCity].scene : '';
        element.dataset.drawCalls = String(renderer.info.render.calls);
        element.dataset.view = playing ? 'side-walking' : 'side-overview';
        if (playing) {
          const character = new THREE.Vector3(position.x, 1, position.z).project(camera);
          element.dataset.characterScreenX = character.x.toFixed(4);
          element.dataset.characterScreenY = character.y.toFixed(4);
        }
        if (!playing)
          projectPin(
            locationPin.current,
            new THREE.Vector3(position.x, 22, position.z),
            overviewCamera,
          );
        projectPin(
          destinationPin.current,
          new THREE.Vector3(destinationPoint.x, playing ? 8.5 : 108, destinationPoint.z),
          playing ? camera : overviewCamera,
        );
        lastHUD = time;
      }
      if (time - lastStore > 1500) {
        try {
          sessionStorage.setItem(storageKey, JSON.stringify(position));
        } catch {}
        lastStore = time;
      }
      if (playing) scenery.update(time / 1000, reduced.matches);
      renderer.render(scene, playing ? camera : overviewCamera);
    };
    renderer.setAnimationLoop(animate);
    return () => {
      renderer.setAnimationLoop(null);
      input.current.clear();
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(position));
      } catch {}
      observer.disconnect();
      visibility.disconnect();
      controls.dispose();
      scenery.dispose();
      window.removeEventListener('blur', clearInput);
      document.removeEventListener('visibilitychange', clearInput);
      renderer.domElement.removeEventListener('webglcontextlost', lost);
      renderer.domElement.removeEventListener('pointerdown', pointerDown);
      renderer.domElement.removeEventListener('pointerup', pointerUp);
      const geometries = new Set<THREE.BufferGeometry>(Object.values(geo)),
        materials = new Set<THREE.Material>(Object.values(mats));
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Sprite) {
          if ('geometry' in object) geometries.add(object.geometry);
          for (const mat of Array.isArray(object.material) ? object.material : [object.material])
            materials.add(mat);
        }
      });
      geometries.forEach((item) => item.dispose());
      materials.forEach((item) => item.dispose());
      textures.forEach((item) => item.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [props.journeyId]);
  const place = locations[storyCity];
  return (
    <div
      className="khatam-game"
      onKeyDown={(event) => {
        const direction = keyDirection[event.code];
        if (
          props.explore &&
          direction &&
          !story.current?.open &&
          !(event.target instanceof HTMLInputElement)
        ) {
          event.preventDefault();
          input.current.add(direction);
        }
      }}
      onKeyUp={(event) => {
        const direction = keyDirection[event.code];
        if (direction) input.current.delete(direction);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) input.current.clear();
      }}
    >
      <div ref={host} className="khatam-world-canvas" />
      {!props.explore && (
        <div
          ref={locationPin}
          className="khatam-map-pin khatam-position-pin"
          data-open={openPin === 'location'}
        >
          <button
            className="khatam-pin-trigger"
            aria-label={`Lokasi saya: Juz ${city + 1}`}
            aria-expanded={openPin === 'location'}
            aria-controls={`${pinId}-location`}
            onClick={() => setOpenPin((current) => (current === 'location' ? null : 'location'))}
          >
            <Navigation size={16} aria-hidden="true" />
          </button>
          <span
            id={`${pinId}-location`}
            className="khatam-pin-popup"
            role="tooltip"
            hidden={openPin !== 'location'}
          >
            <strong>Lokasi saya</strong>
            <small>Juz {city + 1}</small>
          </span>
        </div>
      )}
      <div
        ref={destinationPin}
        className="khatam-map-pin khatam-destination-pin"
        data-open={openPin === 'destination'}
      >
        <button
          className="khatam-pin-trigger"
          aria-label="Tujuan akhir: Ka’bah"
          aria-expanded={openPin === 'destination'}
          aria-controls={`${pinId}-destination`}
          onClick={() =>
            setOpenPin((current) => (current === 'destination' ? null : 'destination'))
          }
        >
          <Flag size={16} aria-hidden="true" />
        </button>
        <span
          id={`${pinId}-destination`}
          className="khatam-pin-popup"
          role="tooltip"
          hidden={openPin !== 'destination'}
        >
          <small>Tujuan akhir</small>
          <strong>Ka’bah</strong>
        </span>
      </div>
      {props.explore && (
        <>
          <div className="khatam-game-location">
            <MapPin size={14} />
            <span>
              Juz {city + 1} · {locations[city].name}
            </span>
          </div>
          {nearby !== null && (
            <button
              className="khatam-nearby"
              onClick={() => {
                setStoryCity(nearby);
                input.current.clear();
                props.onVisit(nearby + 1);
                story.current?.showModal();
              }}
            >
              <BookOpen size={16} /> Kenali lokasi
            </button>
          )}
          <div className="khatam-dpad" role="group" aria-label="Kontrol jalan karakter">
            {directions.map(({ name, key, icon: Icon }) => (
              <button
                key={key}
                className={`direction-${key}`}
                aria-label={name}
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.currentTarget.focus();
                  event.currentTarget.setPointerCapture(event.pointerId);
                  input.current.add(key);
                }}
                onPointerUp={() => input.current.delete(key)}
                onPointerCancel={() => input.current.delete(key)}
                onLostPointerCapture={() => input.current.delete(key)}
                onClick={(event) => {
                  if (event.detail === 0) {
                    input.current.add(key);
                    setTimeout(() => input.current.delete(key), 160);
                  }
                }}
              >
                <Icon size={20} />
              </button>
            ))}
          </div>
        </>
      )}
      <dialog
        className="app-dialog khatam-world-story"
        ref={story}
        aria-labelledby="khatam-world-story-title"
        onClose={() => input.current.clear()}
      >
        <div className="section-heading">
          <span className="eyebrow">JUZ {storyCity + 1} · JEJAK BACAAN</span>
          <button
            className="icon-button"
            aria-label="Tutup kisah lokasi"
            onClick={() => story.current?.close()}
          >
            <X size={19} />
          </button>
        </div>
        <h2 id="khatam-world-story-title">{place.name}</h2>
        <p>{place.story}</p>
        <ul className="khatam-scene-elements">
          {place.elements.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <LocationMedia number={storyCity + 1} />
        <Link
          prefetch={false}
          className="button"
          href={`/quran/${place.surah}?ayat=${place.ayah}&khatam=1`}
        >
          <BookOpen size={17} /> Baca rujukan ayat {place.surah}:{place.ayah}
          {place.through !== place.ayah ? `–${place.through}` : ''}
        </Link>
      </dialog>
    </div>
  );
}
