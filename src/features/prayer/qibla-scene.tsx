'use client';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { headingDifference } from './qibla-heading';
import { addCourtyard } from './qibla-courtyard';

export default function QiblaScene({
  bearing,
  heading,
  aligned,
  onUnavailable,
}: {
  bearing: number;
  heading: number;
  aligned: boolean;
  onUnavailable: () => void;
}) {
  const host = useRef<HTMLDivElement>(null),
    view = useRef({ heading, aligned });
  useEffect(() => {
    view.current = { heading, aligned };
  }, [heading, aligned]);
  useEffect(() => {
    if (!host.current) return;
    const element = host.current;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch {
      onUnavailable();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog('#edf0e9', 30, 75);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 100);
    camera.position.set(0, 2.4, 0);
    camera.rotation.order = 'YXZ';
    camera.rotation.x = -0.075;
    scene.add(new THREE.HemisphereLight('#eef3ff', '#c1b8a3', 2.2));
    const sunlight = new THREE.DirectionalLight('#fff1d6', 3);
    sunlight.position.set(-6, 12, 6);
    sunlight.castShadow = true;
    sunlight.shadow.mapSize.set(1024, 1024);
    sunlight.shadow.camera.left = sunlight.shadow.camera.bottom = -15;
    sunlight.shadow.camera.right = sunlight.shadow.camera.top = 15;
    sunlight.shadow.normalBias = 0.03;
    scene.add(sunlight);
    const disposeCourtyard = addCourtyard(scene);
    const kaaba = new THREE.Group();
    const direction = THREE.MathUtils.degToRad(bearing);
    kaaba.position.set(Math.sin(direction) * 8.5, 0, -Math.cos(direction) * 8.5);
    kaaba.lookAt(0, 0, 0);
    kaaba.rotation.y += Math.PI / 7;
    scene.add(kaaba);
    const clothCanvas = document.createElement('canvas');
    clothCanvas.width = clothCanvas.height = 256;
    const weave = clothCanvas.getContext('2d')!;
    weave.fillStyle = '#151719';
    weave.fillRect(0, 0, 256, 256);
    weave.strokeStyle = '#26292a';
    weave.lineWidth = 1;
    for (let x = 0; x < 256; x += 4) {
      weave.beginPath();
      weave.moveTo(x, 0);
      weave.lineTo(x, 256);
      weave.stroke();
    }
    const cloth = new THREE.CanvasTexture(clothCanvas);
    cloth.colorSpace = THREE.SRGBColorSpace;
    const black = new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.88 });
    const gold = new THREE.MeshStandardMaterial({
      color: '#d1af61',
      metalness: 0.25,
      roughness: 0.35,
      emissive: '#73551c',
      emissiveIntensity: 0.15,
    });
    const box = (
      width: number,
      height: number,
      depth: number,
      x: number,
      y: number,
      z: number,
      material: THREE.Material,
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      kaaba.add(mesh);
      return mesh;
    };
    box(
      3.3,
      0.2,
      3.3,
      0,
      0.1,
      0,
      new THREE.MeshStandardMaterial({ color: '#cad0b9', roughness: 0.9 }),
    );
    box(2.65, 2.9, 2.65, 0, 1.65, 0, black);
    box(2.69, 0.28, 2.69, 0, 2.65, 0, gold);
    box(2.69, 0.05, 2.69, 0, 0.38, 0, gold);
    box(0.57, 1.25, 0.045, 0.55, 1.18, 1.345, gold);
    box(
      0.43,
      1.07,
      0.05,
      0.55,
      1.18,
      1.375,
      new THREE.MeshStandardMaterial({ color: '#876a2f', metalness: 0.5, roughness: 0.4 }),
    );
    const trim = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.66, 2.9, 2.66)),
      new THREE.LineBasicMaterial({ color: '#424849' }),
    );
    trim.position.y = 1.65;
    kaaba.add(trim);
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(2.05, 2.12, 80),
      new THREE.MeshBasicMaterial({
        color: '#d4c786',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7,
      }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.copy(kaaba.position);
    halo.position.y = 0.025;
    scene.add(halo);
    const light = new THREE.PointLight('#f2d89a', 12, 13);
    light.position.copy(kaaba.position);
    light.position.y = 5;
    scene.add(light);
    const frontLight = new THREE.PointLight('#f5e5bc', 22, 16);
    frontLight.position.set(0, 4, 0);
    scene.add(frontLight);
    function resize() {
      const width = element.clientWidth,
        height = element.clientHeight;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    const lost = (event: Event) => {
      event.preventDefault();
      onUnavailable();
    };
    renderer.domElement.addEventListener('webglcontextlost', lost);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0,
      last = 0,
      yaw = view.current.heading;
    function animate(time: number) {
      frame = requestAnimationFrame(animate);
      if (time - last < 30 || document.visibilityState === 'hidden') return;
      last = time;
      yaw += headingDifference(view.current.heading, yaw) * (reduced ? 1 : 0.2);
      camera.rotation.y = -THREE.MathUtils.degToRad(yaw);
      (halo.material as THREE.MeshBasicMaterial).color.set(
        view.current.aligned ? '#8de4a4' : '#d4c786',
      );
      (halo.material as THREE.MeshBasicMaterial).opacity = reduced
        ? 0.7
        : 0.55 + Math.sin(time * 0.0015) * 0.16;
      renderer.render(scene, camera);
    }
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', lost);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
          object.geometry.dispose();
          for (const material of Array.isArray(object.material)
            ? object.material
            : [object.material])
            material.dispose();
        }
      });
      renderer.dispose();
      disposeCourtyard();
      cloth.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [bearing, onUnavailable]);
  return <div className="qibla-canvas" ref={host} aria-hidden="true" />;
}
