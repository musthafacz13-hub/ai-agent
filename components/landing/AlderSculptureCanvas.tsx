'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface AlderSculptureCanvasProps {
  theme: 'light' | 'dark';
  reduceMotion: boolean;
  onWebGLError?: () => void;
}

interface ThemePalette {
  ceramic: number;
  bronze: number;
  graphite: number;
  stoneRing: number;
  accent: number;
  shadowOpacity: number;
}

const LIGHT_PALETTE: ThemePalette = {
  ceramic: 0xf4efe6,
  bronze: 0xc9a88a,
  graphite: 0x3b3935,
  stoneRing: 0xd9d2c7,
  accent: 0xd97757,
  shadowOpacity: 0.2,
};

const DARK_PALETTE: ThemePalette = {
  ceramic: 0x34322e,
  bronze: 0xc7a382,
  graphite: 0x8b867d,
  stoneRing: 0x4c4943,
  accent: 0xdf8262,
  shadowOpacity: 0.34,
};

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      probeCanvas.getContext('webgl2') ||
      (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const center = size / 2;
    const gradient = ctx.createRadialGradient(center, center, 8, center, center, center);
    gradient.addColorStop(0, 'rgba(28, 26, 24, 0.55)');
    gradient.addColorStop(0.45, 'rgba(28, 26, 24, 0.20)');
    gradient.addColorStop(1, 'rgba(28, 26, 24, 0.0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export default function AlderSculptureCanvas({
  theme,
  reduceMotion,
  onWebGLError,
}: AlderSculptureCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef(theme);
  const reduceMotionRef = useRef(reduceMotion);
  const onErrorRef = useRef(onWebGLError);

  const materialsRef = useRef<{
    ceramic?: THREE.MeshPhysicalMaterial;
    bronze?: THREE.MeshPhysicalMaterial;
    graphite?: THREE.MeshStandardMaterial;
    stoneRing?: THREE.MeshStandardMaterial;
    accent?: THREE.MeshPhysicalMaterial;
    shadow?: THREE.MeshBasicMaterial;
  }>({});

  const renderSingleFrameRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    themeRef.current = theme;
    const palette = theme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
    const mats = materialsRef.current;
    mats.ceramic?.color.setHex(palette.ceramic);
    mats.bronze?.color.setHex(palette.bronze);
    mats.graphite?.color.setHex(palette.graphite);
    mats.stoneRing?.color.setHex(palette.stoneRing);
    mats.accent?.color.setHex(palette.accent);
    if (mats.shadow) {
      mats.shadow.opacity = palette.shadowOpacity;
    }
    if (reduceMotionRef.current) {
      renderSingleFrameRef.current?.();
    }
  }, [theme]);

  useEffect(() => {
    reduceMotionRef.current = reduceMotion;
  }, [reduceMotion]);

  useEffect(() => {
    onErrorRef.current = onWebGLError;
  }, [onWebGLError]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onErrorRef.current?.();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const width = Math.max(container.clientWidth, 260);
    const height = Math.max(container.clientHeight, 260);
    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 40);
    camera.position.set(0, 0.18, 6.2);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Balanced warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xf3efe9, 0x8a8278, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1e0, 1.45);
    keyLight.position.set(3.8, 4.4, 4.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe99d83, 0.72);
    rimLight.position.set(-4.0, 1.4, -3.2);
    scene.add(rimLight);

    const palette = themeRef.current === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;

    // Materials
    const ceramicMat = new THREE.MeshPhysicalMaterial({
      color: palette.ceramic,
      roughness: 0.42,
      metalness: 0.04,
      clearcoat: 0.35,
      clearcoatRoughness: 0.28,
    });

    const bronzeMat = new THREE.MeshPhysicalMaterial({
      color: palette.bronze,
      roughness: 0.22,
      metalness: 0.88,
      anisotropy: 0.75,
      clearcoat: 0.2,
    });

    const graphiteMat = new THREE.MeshStandardMaterial({
      color: palette.graphite,
      roughness: 0.36,
      metalness: 0.74,
    });

    const stoneRingMat = new THREE.MeshStandardMaterial({
      color: palette.stoneRing,
      roughness: 0.56,
      metalness: 0.22,
    });

    const accentMat = new THREE.MeshPhysicalMaterial({
      color: palette.accent,
      roughness: 0.28,
      metalness: 0.14,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.0,
      roughness: 0.08,
      transmission: isSoftwareGl ? 0 : 0.78,
      transparent: true,
      opacity: isSoftwareGl ? 0.28 : 1.0,
      ior: 1.48,
      thickness: 0.35,
      clearcoat: 1.0,
    });

    const shadowTex = createContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: palette.shadowOpacity,
      depthWrite: false,
    });

    materialsRef.current = {
      ceramic: ceramicMat,
      bronze: bronzeMat,
      graphite: graphiteMat,
      stoneRing: stoneRingMat,
      accent: accentMat,
      shadow: shadowMat,
    };

    // Disposables registry
    const geometries: THREE.BufferGeometry[] = [];
    const registerGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };

    // Composite architectural sculpture assembly
    const rootGroup = new THREE.Group();
    rootGroup.position.y = 0.08;
    scene.add(rootGroup);

    // 1. Sculpted porcelain core via LatheGeometry (subtle tapered architectural form)
    const lathePoints: THREE.Vector2[] = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = t * Math.PI;
      const waistMod = 1 - 0.12 * Math.sin(angle * 2) ** 2;
      const r = Math.max(0.001, Math.sin(angle) * 0.64 * waistMod);
      const y = -Math.cos(angle) * 0.72;
      lathePoints.push(new THREE.Vector2(r, y));
    }
    const coreGeo = registerGeo(new THREE.LatheGeometry(lathePoints, 48));
    const coreMesh = new THREE.Mesh(coreGeo, ceramicMat);
    rootGroup.add(coreMesh);

    // 2. Terracotta meridian accent collar seated around the core
    const collarGeo = registerGeo(new THREE.TorusGeometry(0.67, 0.032, 24, 96));
    const collarMesh = new THREE.Mesh(collarGeo, accentMat);
    collarMesh.rotation.x = Math.PI * 0.36;
    collarMesh.rotation.y = Math.PI * 0.12;
    rootGroup.add(collarMesh);

    // 3. Optical glass horizon lens disc
    const lensGeo = registerGeo(new THREE.CylinderGeometry(1.06, 1.06, 0.035, 64));
    const lensMesh = new THREE.Mesh(lensGeo, glassMat);
    lensMesh.rotation.x = Math.PI * 0.42;
    lensMesh.rotation.z = -Math.PI * 0.1;
    rootGroup.add(lensMesh);

    // 4. Inner brushed bronze gimbal ring
    const ringInnerGroup = new THREE.Group();
    const ringInnerGeo = registerGeo(new THREE.TorusGeometry(1.08, 0.03, 24, 110));
    const ringInnerMesh = new THREE.Mesh(ringInnerGeo, bronzeMat);
    ringInnerGroup.rotation.set(0.55, 0.25, 0.1);
    ringInnerGroup.add(ringInnerMesh);
    rootGroup.add(ringInnerGroup);

    // 5. Middle warm stone ring with meridian pivot pins
    const ringMidGroup = new THREE.Group();
    const ringMidGeo = registerGeo(new THREE.TorusGeometry(1.36, 0.026, 20, 120));
    const ringMidMesh = new THREE.Mesh(ringMidGeo, stoneRingMat);
    ringMidGroup.rotation.set(-0.42, 0.62, 0.22);
    ringMidGroup.add(ringMidMesh);

    const pinGeo = registerGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.11, 16));
    const pinTop = new THREE.Mesh(pinGeo, accentMat);
    pinTop.position.set(1.36, 0, 0);
    pinTop.rotation.z = Math.PI / 2;
    const pinBottom = new THREE.Mesh(pinGeo, accentMat);
    pinBottom.position.set(-1.36, 0, 0);
    pinBottom.rotation.z = Math.PI / 2;
    ringMidGroup.add(pinTop, pinBottom);
    rootGroup.add(ringMidGroup);

    // 6. Outer graphite precision ring
    const ringOuterGroup = new THREE.Group();
    const ringOuterGeo = registerGeo(new THREE.TorusGeometry(1.64, 0.02, 20, 128));
    const ringOuterMesh = new THREE.Mesh(ringOuterGeo, graphiteMat);
    ringOuterGroup.rotation.set(0.28, -0.48, -0.18);
    ringOuterGroup.add(ringOuterMesh);
    rootGroup.add(ringOuterGroup);

    // 7. Grounded contact shadow beneath assembly
    const shadowGeo = registerGeo(new THREE.PlaneGeometry(3.2, 1.8));
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = -1.78;
    scene.add(shadowMesh);

    renderer.setSize(width, height, false);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Interaction & animation state
    let pointerTargetX = 0;
    let pointerTargetY = 0;
    let pointerCurrentX = 0;
    let pointerCurrentY = 0;
    let isVisible = true;
    let isDocumentVisible = !document.hidden;
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const handlePointerMove = (e: PointerEvent) => {
      if (reduceMotionRef.current) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointerTargetX = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTargetY = THREE.MathUtils.clamp(ny, -1, 1);
    };

    const handlePointerLeave = () => {
      pointerTargetX = 0;
      pointerTargetY = 0;
    };

    container.addEventListener('pointermove', handlePointerMove, { passive: true });
    container.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    const updatePose = (dt: number, t: number) => {
      pointerCurrentX = THREE.MathUtils.damp(pointerCurrentX, pointerTargetX, 3.2, dt);
      pointerCurrentY = THREE.MathUtils.damp(pointerCurrentY, pointerTargetY, 3.2, dt);

      rootGroup.position.y = 0.08 + Math.sin(t * 0.65) * 0.055;
      rootGroup.rotation.y = pointerCurrentX * 0.28 + Math.sin(t * 0.22) * 0.14;
      rootGroup.rotation.x = -pointerCurrentY * 0.18 + Math.cos(t * 0.28) * 0.05;

      coreMesh.rotation.y = t * 0.08;
      collarMesh.rotation.z = t * 0.12;
      ringInnerGroup.rotation.y = 0.25 + t * 0.16;
      ringInnerGroup.rotation.x = 0.55 + Math.sin(t * 0.35) * 0.08;
      ringMidGroup.rotation.z = 0.22 - t * 0.11;
      ringOuterGroup.rotation.x = 0.28 + Math.sin(t * 0.24) * 0.1;
      ringOuterGroup.rotation.y = -0.48 + t * 0.07;

      const shadowBreath = 1 - Math.sin(t * 0.65) * 0.03;
      shadowMesh.scale.set(shadowBreath, shadowBreath, 1);
    };

    const renderStaticFrame = () => {
      if (disposed) return;
      updatePose(0.016, 0.4);
      renderer.render(scene, camera);
    };
    renderSingleFrameRef.current = renderStaticFrame;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const stopLoop = () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      frameId = 0;
    };

    const tick = () => {
      if (disposed || !isVisible || !isDocumentVisible) {
        frameId = 0;
        return;
      }

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (reduceMotionRef.current) {
        renderStaticFrame();
        frameId = 0;
        return;
      }

      elapsed += dt;
      updatePose(dt, elapsed);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (disposed || frameId !== 0 || !isVisible || !isDocumentVisible) return;
      if (reduceMotionRef.current) {
        renderStaticFrame();
        return;
      }
      lastTime = performance.now();
      frameId = window.requestAnimationFrame(tick);
    };

    const resizeObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      const entry = entries[0];
      if (!entry) return;
      const nextW = Math.max(Math.round(entry.contentRect.width), 200);
      const nextH = Math.max(Math.round(entry.contentRect.height), 200);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH, false);
      if (reduceMotionRef.current || !isVisible) {
        renderStaticFrame();
      }
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    const handleVisibilityChange = () => {
      isDocumentVisible = !document.hidden;
      if (isDocumentVisible) {
        startLoop();
      } else {
        stopLoop();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Draw first frame immediately and start animation if motion is enabled
    renderStaticFrame();
    startLoop();

    return () => {
      disposed = true;
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);

      geometries.forEach((g) => g.dispose());
      ceramicMat.dispose();
      bronzeMat.dispose();
      graphiteMat.dispose();
      stoneRingMat.dispose();
      accentMat.dispose();
      glassMat.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      renderSingleFrameRef.current = null;
      materialsRef.current = {};
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="h-full w-full touch-pan-y select-none"
      aria-hidden="true"
    />
  );
}
