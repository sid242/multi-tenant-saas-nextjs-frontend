"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { RotateCcw, Sparkles } from "lucide-react";
import * as THREE from "three";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import { TOPOLOGY_NODES, type TopologyNodeId } from "../marketing.data";

interface WorkspaceTopologyCanvasProps {
  activeNodeId: TopologyNodeId;
  onSelectNode: (id: TopologyNodeId) => void;
  className?: string;
}

interface ProjectedMarker {
  id: TopologyNodeId;
  label: string;
}

const STATIC_MARKERS: readonly ProjectedMarker[] = TOPOLOGY_NODES.map((node) => ({
  id: node.id,
  label: node.shortLabel,
}));

/**
 * Resolves any CSS color variable (including oklch/oklab) into a THREE.Color
 * via 2D canvas rasterization so zero literal hex codes are needed.
 */
function resolveCssVarToThreeColor(
  ctx: CanvasRenderingContext2D | null,
  rootStyles: CSSStyleDeclaration,
  varName: string,
  fallbackRgb: readonly [number, number, number],
): THREE.Color {
  const color = new THREE.Color();
  const rawValue = rootStyles.getPropertyValue(varName).trim();
  if (!ctx || !rawValue) {
    return color.setRGB(fallbackRgb[0], fallbackRgb[1], fallbackRgb[2]);
  }
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = rawValue;
  ctx.fillRect(0, 0, 1, 1);
  const pixel = ctx.getImageData(0, 0, 1, 1).data;
  const r = (pixel[0] ?? 120) / 255;
  const g = (pixel[1] ?? 120) / 255;
  const b = (pixel[2] ?? 220) / 255;
  return color.setRGB(r, g, b);
}

export function WorkspaceTopologyCanvas({
  activeNodeId,
  onSelectNode,
  className,
}: WorkspaceTopologyCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeNodeRef = useRef<TopologyNodeId>(activeNodeId);
  const onSelectNodeRef = useRef(onSelectNode);

  const [hoveredNodeId, setHoveredNodeId] = useState<TopologyNodeId | null>(null);
  const [webglUnsupported, setWebglUnsupported] = useState(false);
  const markerRefs = useRef<Map<TopologyNodeId, HTMLDivElement>>(new Map());

  const orbitTargetRef = useRef({ rotX: 0.14, rotY: -0.35 });
  const resetViewRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    activeNodeRef.current = activeNodeId;
  }, [activeNodeId]);

  useEffect(() => {
    onSelectNodeRef.current = onSelectNode;
  }, [onSelectNode]);

  const handleResetView = useCallback(() => {
    resetViewRef.current?.();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      window.requestAnimationFrame(() => {
        setWebglUnsupported(true);
      });
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0.15, 6.4);

    const probeCanvas = document.createElement("canvas");
    probeCanvas.width = 1;
    probeCanvas.height = 1;
    const probeCtx = probeCanvas.getContext("2d", { willReadFrequently: true });

    const readThemePalette = () => {
      const styles = getComputedStyle(document.documentElement);
      return {
        primary: resolveCssVarToThreeColor(probeCtx, styles, "--primary", [0.35, 0.35, 0.9]),
        foreground: resolveCssVarToThreeColor(probeCtx, styles, "--foreground", [0.15, 0.15, 0.2]),
        muted: resolveCssVarToThreeColor(
          probeCtx,
          styles,
          "--muted-foreground",
          [0.45, 0.45, 0.55],
        ),
        border: resolveCssVarToThreeColor(probeCtx, styles, "--border", [0.8, 0.8, 0.85]),
        nodeColors: new Map<TopologyNodeId, THREE.Color>(
          TOPOLOGY_NODES.map((node) => [
            node.id,
            resolveCssVarToThreeColor(probeCtx, styles, node.colorToken, [0.4, 0.5, 0.9]),
          ]),
        ),
      };
    };

    let palette = readThemePalette();

    // Lighting
    const ambientLight = new THREE.AmbientLight(palette.foreground, 1.35);
    const keyLight = new THREE.DirectionalLight(palette.primary, 2.4);
    keyLight.position.set(4, 5, 5);
    const rimLight = new THREE.PointLight(palette.primary, 3.2, 12);
    rimLight.position.set(-3.5, -2, 3);
    scene.add(ambientLight, keyLight, rimLight);

    // Master interactive rig
    const rigGroup = new THREE.Group();
    rigGroup.rotation.set(orbitTargetRef.current.rotX, orbitTargetRef.current.rotY, 0);
    scene.add(rigGroup);

    // Central Tenant Core
    const coreGeo = new THREE.IcosahedronGeometry(0.62, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: palette.primary,
      roughness: 0.22,
      metalness: 0.35,
      transparent: true,
      opacity: 0.88,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);

    const coreWireGeo = new THREE.IcosahedronGeometry(0.76, 1);
    const coreWireMat = new THREE.MeshBasicMaterial({
      color: palette.primary,
      wireframe: true,
      transparent: true,
      opacity: 0.34,
    });
    const coreWireMesh = new THREE.Mesh(coreWireGeo, coreWireMat);

    const orbitRingGeo1 = new THREE.TorusGeometry(1.1, 0.014, 16, 96);
    const orbitRingMat1 = new THREE.MeshBasicMaterial({
      color: palette.primary,
      transparent: true,
      opacity: 0.32,
    });
    const orbitRing1 = new THREE.Mesh(orbitRingGeo1, orbitRingMat1);
    orbitRing1.rotation.set(Math.PI / 2.6, 0.3, 0);

    const orbitRingGeo2 = new THREE.TorusGeometry(1.42, 0.01, 16, 96);
    const orbitRingMat2 = new THREE.MeshBasicMaterial({
      color: palette.muted,
      transparent: true,
      opacity: 0.24,
    });
    const orbitRing2 = new THREE.Mesh(orbitRingGeo2, orbitRingMat2);
    orbitRing2.rotation.set(-Math.PI / 3.1, -0.4, 0.2);

    rigGroup.add(coreMesh, coreWireMesh, orbitRing1, orbitRing2);

    // Ambient background particle field
    const particleCount = 140;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const radius = 2.4 + (i % 7) * 0.26;
      const theta = i * 2.39996;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / particleCount);
      particlePositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      particlePositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      particlePositions[i * 3 + 2] = radius * Math.cos(phi);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: palette.muted,
      size: 0.032,
      transparent: true,
      opacity: 0.45,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    rigGroup.add(particles);

    // Satellite Nodes & Connecting Filaments
    interface NodeRig {
      id: TopologyNodeId;
      label: string;
      anchor: THREE.Vector3;
      mesh: THREE.Mesh;
      halo: THREE.Mesh;
      hitMesh: THREE.Mesh;
      line: THREE.Line;
      pulse: THREE.Mesh;
      curve: THREE.QuadraticBezierCurve3;
      nodeMat: THREE.MeshStandardMaterial;
      haloMat: THREE.MeshBasicMaterial;
      lineMat: THREE.LineBasicMaterial;
      pulseMat: THREE.MeshBasicMaterial;
      phaseOffset: number;
    }

    const nodeGeo = new THREE.OctahedronGeometry(0.24, 0);
    const hitGeo = new THREE.SphereGeometry(0.42, 12, 12);
    const haloGeo = new THREE.TorusGeometry(0.36, 0.016, 12, 48);
    const pulseGeo = new THREE.SphereGeometry(0.052, 12, 12);
    const hitMeshes: THREE.Mesh[] = [];

    const nodeRigs: NodeRig[] = TOPOLOGY_NODES.map((node, idx) => {
      const nodeColor = palette.nodeColors.get(node.id) ?? palette.primary;
      const anchor = new THREE.Vector3(node.position[0], node.position[1], node.position[2]);

      const nodeMat = new THREE.MeshStandardMaterial({
        color: nodeColor,
        roughness: 0.25,
        metalness: 0.25,
        emissive: nodeColor,
        emissiveIntensity: 0.18,
      });
      const mesh = new THREE.Mesh(nodeGeo, nodeMat);
      mesh.position.copy(anchor);
      mesh.userData = { nodeId: node.id };

      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.copy(anchor);
      hitMesh.userData = { nodeId: node.id };
      hitMeshes.push(hitMesh);

      const haloMat = new THREE.MeshBasicMaterial({
        color: nodeColor,
        transparent: true,
        opacity: 0.35,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.copy(anchor);

      const midPoint = anchor
        .clone()
        .multiplyScalar(0.5)
        .add(new THREE.Vector3(0, idx % 2 === 0 ? 0.35 : -0.35, 0.25));
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), midPoint, anchor);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(28));
      const lineMat = new THREE.LineBasicMaterial({
        color: nodeColor,
        transparent: true,
        opacity: 0.35,
      });
      const line = new THREE.Line(lineGeo, lineMat);

      const pulseMat = new THREE.MeshBasicMaterial({
        color: nodeColor,
        transparent: true,
        opacity: 0.9,
      });
      const pulse = new THREE.Mesh(pulseGeo, pulseMat);

      rigGroup.add(mesh, hitMesh, halo, line, pulse);

      return {
        id: node.id,
        label: node.shortLabel,
        anchor,
        mesh,
        halo,
        hitMesh,
        line,
        pulse,
        curve,
        nodeMat,
        haloMat,
        lineMat,
        pulseMat,
        phaseOffset: idx * 0.2,
      };
    });

    // Theme observer so dark/light switches immediately update WebGL colors
    const syncColorsFromTheme = () => {
      palette = readThemePalette();
      ambientLight.color.copy(palette.foreground);
      keyLight.color.copy(palette.primary);
      rimLight.color.copy(palette.primary);
      coreMat.color.copy(palette.primary);
      coreWireMat.color.copy(palette.primary);
      orbitRingMat1.color.copy(palette.primary);
      orbitRingMat2.color.copy(palette.muted);
      particleMat.color.copy(palette.muted);

      for (const rig of nodeRigs) {
        const nextColor = palette.nodeColors.get(rig.id) ?? palette.primary;
        rig.nodeMat.color.copy(nextColor);
        rig.nodeMat.emissive.copy(nextColor);
        rig.haloMat.color.copy(nextColor);
        rig.lineMat.color.copy(nextColor);
        rig.pulseMat.color.copy(nextColor);
      }
    };

    const themeObserver = new MutationObserver(() => {
      syncColorsFromTheme();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });

    // Sizing
    let width = container.clientWidth || 520;
    let height = container.clientHeight || 440;
    const updateSize = () => {
      width = container.clientWidth || 520;
      height = container.clientHeight || 440;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    updateSize();

    const resizeObserver = new ResizeObserver(() => {
      updateSize();
    });
    resizeObserver.observe(container);

    // Interactive Pointer Drag, Parallax & Raycasting
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(-99, -99);
    const dragState = {
      isDragging: false,
      moved: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      velX: 0,
      velY: 0,
      parallaxX: 0,
      parallaxY: 0,
    };

    let localHovered: TopologyNodeId | null = null;

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      dragState.parallaxX = pointerNdc.x * 0.14;
      dragState.parallaxY = pointerNdc.y * 0.1;
    };

    const pickNode = (): TopologyNodeId | null => {
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      const first = hits[0];
      const hitId = first?.object?.userData?.nodeId as TopologyNodeId | undefined;
      return hitId ?? null;
    };

    const handlePointerDown = (event: PointerEvent) => {
      dragState.isDragging = true;
      dragState.moved = false;
      dragState.startX = event.clientX;
      dragState.startY = event.clientY;
      dragState.lastX = event.clientX;
      dragState.lastY = event.clientY;
      updatePointerNdc(event.clientX, event.clientY);
      canvas.setPointerCapture?.(event.pointerId);
    };

    const handlePointerMove = (event: PointerEvent) => {
      updatePointerNdc(event.clientX, event.clientY);

      if (dragState.isDragging) {
        const dx = event.clientX - dragState.lastX;
        const dy = event.clientY - dragState.lastY;
        if (Math.hypot(event.clientX - dragState.startX, event.clientY - dragState.startY) > 4) {
          dragState.moved = true;
        }
        orbitTargetRef.current.rotY += dx * 0.008;
        orbitTargetRef.current.rotX = THREE.MathUtils.clamp(
          orbitTargetRef.current.rotX + dy * 0.006,
          -0.85,
          0.85,
        );
        dragState.velY = dx * 0.004;
        dragState.velX = dy * 0.003;
        dragState.lastX = event.clientX;
        dragState.lastY = event.clientY;
        return;
      }

      const picked = pickNode();
      if (picked !== localHovered) {
        localHovered = picked;
        setHoveredNodeId(picked);
        canvas.style.cursor = picked ? "pointer" : "grab";
      }
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (dragState.isDragging && !dragState.moved) {
        updatePointerNdc(event.clientX, event.clientY);
        const picked = pickNode();
        if (picked) {
          onSelectNodeRef.current(picked);
          const targetRig = nodeRigs.find((r) => r.id === picked);
          if (targetRig) {
            const targetYaw = Math.atan2(-targetRig.anchor.x, targetRig.anchor.z + 2.2) * 0.45;
            const targetPitch = THREE.MathUtils.clamp(targetRig.anchor.y * 0.14, -0.45, 0.45);
            gsap.to(orbitTargetRef.current, {
              rotY: targetYaw,
              rotX: targetPitch,
              duration: prefersReducedMotion ? 0 : 0.75,
              ease: "power3.out",
            });
          }
        }
      }
      dragState.isDragging = false;
      canvas.releasePointerCapture?.(event.pointerId);
    };

    const handlePointerLeave = () => {
      dragState.isDragging = false;
      dragState.parallaxX = 0;
      dragState.parallaxY = 0;
      if (localHovered !== null) {
        localHovered = null;
        setHoveredNodeId(null);
      }
      canvas.style.cursor = "grab";
    };

    resetViewRef.current = () => {
      gsap.to(orbitTargetRef.current, {
        rotX: 0.14,
        rotY: -0.35,
        duration: prefersReducedMotion ? 0 : 0.7,
        ease: "power2.out",
      });
    };

    canvas.style.cursor = "grab";
    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("pointerleave", handlePointerLeave);

    // Animation loop
    let frameId = 0;
    const clock = new THREE.Clock();
    const projVec = new THREE.Vector3();

    const animate = () => {
      frameId = window.requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      if (!dragState.isDragging) {
        if (!prefersReducedMotion) {
          orbitTargetRef.current.rotY += 0.0018 + dragState.velY;
          orbitTargetRef.current.rotX = THREE.MathUtils.clamp(
            orbitTargetRef.current.rotX + dragState.velX,
            -0.85,
            0.85,
          );
        }
        dragState.velX *= 0.92;
        dragState.velY *= 0.92;
      }

      const desiredX = orbitTargetRef.current.rotX + dragState.parallaxY;
      const desiredY = orbitTargetRef.current.rotY + dragState.parallaxX;
      rigGroup.rotation.x += (desiredX - rigGroup.rotation.x) * 0.08;
      rigGroup.rotation.y += (desiredY - rigGroup.rotation.y) * 0.08;

      if (!prefersReducedMotion) {
        coreMesh.rotation.y = elapsed * 0.35;
        coreMesh.rotation.x = Math.sin(elapsed * 0.4) * 0.2;
        coreWireMesh.rotation.y = -elapsed * 0.22;
        orbitRing1.rotation.z = elapsed * 0.28;
        orbitRing2.rotation.z = -elapsed * 0.2;
        particles.rotation.y = elapsed * 0.04;
      }

      const currentActive = activeNodeRef.current;

      for (const rig of nodeRigs) {
        const isActive = rig.id === currentActive;
        const isHovered = rig.id === localHovered;
        const targetScale = isActive ? 1.38 : isHovered ? 1.22 : 1;
        rig.mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.14);

        const haloScale = isActive ? 1.35 + Math.sin(elapsed * 3) * 0.06 : isHovered ? 1.18 : 0.92;
        rig.halo.scale.setScalar(haloScale);
        rig.halo.lookAt(camera.position);

        rig.nodeMat.emissiveIntensity = isActive ? 0.65 : isHovered ? 0.42 : 0.14;
        rig.haloMat.opacity = isActive ? 0.82 : isHovered ? 0.58 : 0.24;
        rig.lineMat.opacity = isActive ? 0.88 : isHovered ? 0.65 : 0.25;

        if (!prefersReducedMotion) {
          rig.mesh.rotation.y = elapsed * 0.6 + rig.phaseOffset * 4;
          rig.mesh.rotation.x = elapsed * 0.35;
          const t = (elapsed * (isActive ? 0.52 : 0.26) + rig.phaseOffset) % 1;
          rig.curve.getPoint(t, rig.pulse.position);
          rig.pulse.scale.setScalar(isActive ? 1.35 : 0.85);
          rig.pulseMat.opacity = isActive ? 0.98 : 0.45;
        } else {
          rig.curve.getPoint(0.55, rig.pulse.position);
          rig.pulseMat.opacity = isActive ? 0.9 : 0.35;
        }
      }

      renderer.render(scene, camera);

      // Update projected 2D marker transforms directly on DOM nodes at 60fps without React re-renders
      for (const rig of nodeRigs) {
        const markerEl = markerRefs.current.get(rig.id);
        if (!markerEl) continue;
        rig.mesh.getWorldPosition(projVec);
        projVec.project(camera);
        const x = (projVec.x * 0.5 + 0.5) * width;
        const y = (-projVec.y * 0.5 + 0.5) * height;
        const visible = projVec.z < 1 && x > 24 && x < width - 24 && y > 40 && y < height - 36;
        markerEl.style.opacity = visible ? "1" : "0";
        markerEl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -145%)`;
      }
    };

    animate();

    return () => {
      window.cancelAnimationFrame(frameId);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
      coreGeo.dispose();
      coreMat.dispose();
      coreWireGeo.dispose();
      coreWireMat.dispose();
      orbitRingGeo1.dispose();
      orbitRingMat1.dispose();
      orbitRingGeo2.dispose();
      orbitRingMat2.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      nodeGeo.dispose();
      hitGeo.dispose();
      haloGeo.dispose();
      pulseGeo.dispose();
      for (const rig of nodeRigs) {
        rig.nodeMat.dispose();
        rig.haloMat.dispose();
        rig.lineMat.dispose();
        rig.pulseMat.dispose();
        rig.line.geometry.dispose();
        (rig.hitMesh.material as THREE.Material).dispose();
      }
      renderer.dispose();
    };
  }, []);

  if (webglUnsupported) {
    return (
      <div
        className={cn(
          "bg-card border-border/80 relative flex min-h-96 flex-col justify-between overflow-hidden rounded-3xl border p-6 shadow-xs",
          className,
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <Badge variant="outline" className="border-primary/30 text-primary">
            <Sparkles aria-hidden="true" className="size-3" />
            Architecture Topology
          </Badge>
          <Typography variant="help" as="span">
            Select a layer to inspect
          </Typography>
        </div>
        <div className="my-6 grid gap-2.5 sm:grid-cols-2">
          {TOPOLOGY_NODES.map((node) => {
            const active = node.id === activeNodeId;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => onSelectNode(node.id)}
                className={cn(
                  "border-border/80 rounded-xl border p-3.5 text-left transition-all",
                  active
                    ? "bg-primary/10 border-primary/40 shadow-xs"
                    : "bg-background hover:bg-muted/60",
                )}
              >
                <Typography variant="small" weight="semibold" as="span" className="block">
                  {node.label}
                </Typography>
                <Typography variant="help" as="span" className="mt-1 block">
                  {node.layerTag}
                </Typography>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        "bg-card/85 border-border/80 shadow-specular relative min-h-72 w-full overflow-hidden rounded-3xl border backdrop-blur-sm sm:min-h-96 lg:min-h-110",
        className,
      )}
    >
      {/* Subtle architectural dot matrix behind WebGL canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] opacity-55"
        style={{ backgroundSize: "20px 20px" }}
      />

      {/* Top overlay bar */}
      <div className="pointer-events-none relative z-10 flex items-center justify-between gap-2 p-4 sm:p-5">
        <Badge
          variant="outline"
          className="bg-background/85 border-primary/30 text-primary backdrop-blur-sm"
        >
          <Sparkles aria-hidden="true" className="size-3" />
          Interactive 3D Workspace Graph
        </Badge>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleResetView}
          className="bg-background/85 pointer-events-auto h-8 backdrop-blur-sm"
          aria-label="Reset 3D camera view"
        >
          <RotateCcw aria-hidden="true" className="size-3.5" />
          Reset view
        </Button>
      </div>

      {/* Three.js WebGL Canvas */}
      <canvas
        ref={canvasRef}
        aria-label="Interactive 3D multi-tenant workspace architecture diagram"
        className="absolute inset-0 h-full w-full touch-pan-y sm:touch-none"
      />

      {/* Projected 3D node labels */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden overflow-hidden sm:block"
      >
        {STATIC_MARKERS.map((marker) => {
          const isActive = marker.id === activeNodeId;
          const isHovered = marker.id === hoveredNodeId;
          return (
            <div
              key={marker.id}
              ref={(el) => {
                if (el) {
                  markerRefs.current.set(marker.id, el);
                } else {
                  markerRefs.current.delete(marker.id);
                }
              }}
              className={cn(
                "border-border/80 bg-background/90 text-foreground absolute top-0 left-0 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap opacity-0 shadow-xs backdrop-blur-sm transition-colors duration-150",
                isActive && "border-primary/50 bg-primary text-primary-foreground shadow-sm",
                isHovered && !isActive && "border-primary/40 text-primary",
              )}
            >
              {marker.label}
            </div>
          );
        })}
      </div>

      {/* Bottom interactive hint */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-2 px-4 py-3 sm:px-5">
        <Typography
          variant="help"
          as="span"
          className="bg-background/80 border-border/70 rounded-full border px-2.5 py-1 backdrop-blur-sm"
        >
          <span className="sm:hidden">Tap layer tabs below to inspect</span>
          <span className="hidden sm:inline">Drag to orbit · Click any 3D node to inspect</span>
        </Typography>
      </div>
    </div>
  );
}
