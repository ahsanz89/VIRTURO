"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Html, Lightformer, OrbitControls, useGLTF, useProgress } from "@react-three/drei";
import * as THREE from "three";
type OrbitControlsImpl = React.ComponentRef<typeof OrbitControls>;
import { Maximize2, Minimize2, RotateCcw, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

const PRESETS = {
  "Front ¾": new THREE.Vector3(1, 0.42, 1.1),
  Side: new THREE.Vector3(1.6, 0.25, 0),
  Front: new THREE.Vector3(0.001, 0.3, 1.6),
  Rear: new THREE.Vector3(0.001, 0.35, -1.6),
  "Rear ¾": new THREE.Vector3(-1, 0.45, -1.1),
  Top: new THREE.Vector3(0.001, 1.8, 0.001),
} as const;
type PresetName = keyof typeof PRESETS;

const SWATCHES = ["#b5332e", "#0e0f11", "#efeee8", "#1d4e89", "#1f3d2b", "#c5a46d", "#7a7f87", "#e0701f"];

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function Model({ url, paint, paintable, onReady, showHotspots }: { url: string; paint: string | null; paintable: string[]; onReady: (size: number) => void; showHotspots: boolean }) {
  const { scene } = useGLTF(url);
  const root = useMemo(() => scene.clone(true), [scene]);
  const [hotspots, setHotspots] = useState<{ name: string; pos: THREE.Vector3 }[]>([]);
  const originals = useRef(new Map<THREE.Material, THREE.Color>());

  // Normalise any model to ~4 units long and sit it on the floor.
  const { scale, offset } = useMemo(() => {
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const s = 4 / Math.max(size.x, size.y, size.z);
    const center = box.getCenter(new THREE.Vector3());
    return { scale: s, offset: new THREE.Vector3(-center.x * s, -box.min.y * s, -center.z * s) };
  }, [root]);

  useEffect(() => {
    onReady(4);
    const spots: { name: string; pos: THREE.Vector3 }[] = [];
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        const std = m as THREE.MeshStandardMaterial;
        if (std.color && !originals.current.has(m)) originals.current.set(m, std.color.clone());
      });
      const b = new THREE.Box3().setFromObject(mesh);
      if (!b.isEmpty() && mats[0]?.name && !spots.find((s) => s.name === mats[0].name)) {
        spots.push({ name: mats[0].name, pos: b.getCenter(new THREE.Vector3()).multiplyScalar(scale).add(offset).add(new THREE.Vector3(0, 0.25, 0)) });
      }
    });
    setHotspots(spots);
  }, [root, scale, offset, onReady]);

  useEffect(() => {
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        const std = m as THREE.MeshStandardMaterial;
        if (!std.color) return;
        if (paintable.includes(m.name)) {
          if (paint) std.color.set(paint);
          else std.color.copy(originals.current.get(m) ?? std.color);
          std.needsUpdate = true;
        }
      });
    });
  }, [paint, paintable, root]);

  const label = (n: string) => ({ ToyCar: "Body & paint (recolourable)", Fabric: "Display cloth (velvet sheen)", Glass: "Windscreen (transmissive glass)" } as Record<string, string>)[n] ?? n;

  return (
    <group>
      <primitive object={root} scale={scale} position={offset} />
      {showHotspots &&
        hotspots.map((h) => (
          <Html key={h.name} position={h.pos} center distanceFactor={6} zIndexRange={[20, 0]}>
            <span className="whitespace-nowrap rounded-full border border-white/25 bg-black/70 px-2.5 py-1 text-[11px] text-porcelain backdrop-blur">{label(h.name)}</span>
          </Html>
        ))}
    </group>
  );
}

function CameraRig({ preset, controls }: { preset: PresetName; controls: React.RefObject<OrbitControlsImpl | null> }) {
  const { camera } = useThree();
  useEffect(() => {
    const target = new THREE.Vector3(0, 0.6, 0);
    const to = PRESETS[preset].clone().normalize().multiplyScalar(6.2).add(target);
    const from = camera.position.clone();
    let t = 0;
    let raf = 0;
    const step = () => {
      t = Math.min(1, t + 0.06);
      const e = 1 - Math.pow(1 - t, 3);
      camera.position.lerpVectors(from, to, e);
      controls.current?.target.copy(target);
      controls.current?.update();
      if (t < 1) raf = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(raf);
  }, [preset, camera, controls]);
  return null;
}

function Loader() {
  const { progress } = useProgress();
  return (
    <Html center>
      <div className="w-48 text-center text-xs text-titanium">
        <div className="mb-2 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-champagne transition-all" style={{ width: `${progress}%` }} /></div>
        Loading 3D model… {Math.round(progress)}%
      </div>
    </Html>
  );
}

export function Viewer3D({ url, paintable = [], title, className }: { url: string; paintable?: string[]; title: string; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const controls = useRef<OrbitControlsImpl | null>(null);
  const [preset, setPreset] = useState<PresetName>("Front ¾");
  const [presetKey, setPresetKey] = useState(0);
  const [paint, setPaint] = useState<string | null>(null);
  const [auto, setAuto] = useState(true);
  const [full, setFull] = useState(false);
  const [hotspots, setHotspots] = useState(false);
  // This component only renders in the browser (loaded with ssr: false).
  const [supported] = useState<boolean | null>(() => (typeof document === "undefined" ? null : hasWebGL()));
  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === wrap.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  if (supported === false) {
    return (
      <div className={cn("grid place-items-center rounded-[var(--radius-card)] border border-white/10 bg-graphite p-8 text-center text-sm text-titanium", className)}>
        This device or browser can’t display 3D (WebGL is unavailable). The image gallery above shows this vehicle instead.
      </div>
    );
  }

  return (
    <div ref={wrap} className={cn("relative overflow-hidden rounded-[var(--radius-card)] border border-white/10 bg-[radial-gradient(70%_60%_at_50%_35%,#2a313c,#101318)]", full && "rounded-none", className)}>
      {supported && (
        <Canvas shadows dpr={[1, 1.75]} camera={{ position: [5, 2.4, 5.5], fov: 35 }} aria-label={`Interactive 3D model of ${title}`} onPointerDown={() => setAuto(false)}>
          <Suspense fallback={<Loader />}>
            <Environment resolution={256}>
              <Lightformer form="rect" intensity={3} position={[0, 5, 0]} scale={[10, 4, 1]} rotation-x={Math.PI / 2} />
              <Lightformer form="rect" intensity={1.5} position={[-6, 2, 1]} scale={[4, 6, 1]} rotation-y={Math.PI / 2} />
              <Lightformer form="rect" intensity={1.5} position={[6, 2, -1]} scale={[4, 6, 1]} rotation-y={-Math.PI / 2} />
              <Lightformer form="ring" color="#c5a46d" intensity={0.6} position={[0, 3, -8]} scale={4} />
            </Environment>
            <Model url={url} paint={paint} paintable={paintable} onReady={() => {}} showHotspots={hotspots} />
            <ContactShadows position={[0, 0, 0]} opacity={0.6} scale={12} blur={2.4} far={3} />
          </Suspense>
          <OrbitControls ref={controls} makeDefault autoRotate={auto} autoRotateSpeed={0.8} enablePan={false} minDistance={3} maxDistance={11} minPolarAngle={0.05} maxPolarAngle={Math.PI / 2.05} target={[0, 0.6, 0]} />
          <CameraRig key={presetKey} preset={preset} controls={controls} />
        </Canvas>
      )}

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
        <div className="pointer-events-auto no-scrollbar flex gap-1.5 overflow-x-auto rounded-full bg-black/40 p-1 backdrop-blur">
          {(Object.keys(PRESETS) as PresetName[]).map((p) => (
            <button key={p} onClick={() => { setPreset(p); setPresetKey((k) => k + 1); setAuto(false); }}
              className={cn("shrink-0 rounded-full px-3 py-1.5 text-xs transition", preset === p ? "bg-white/15 text-porcelain" : "text-titanium hover:text-porcelain")}>{p}</button>
          ))}
        </div>
        <div className="pointer-events-auto flex gap-1.5">
          <IconBtn label={auto ? "Pause rotation" : "Auto-rotate"} onClick={() => setAuto((a) => !a)}>{auto ? <Pause className="size-4" /> : <Play className="size-4" />}</IconBtn>
          <IconBtn label="Reset view" onClick={() => { setPreset("Front ¾"); setPresetKey((k) => k + 1); }}><RotateCcw className="size-4" /></IconBtn>
          <IconBtn label={full ? "Exit fullscreen" : "Fullscreen"} onClick={() => (full ? document.exitFullscreen() : wrap.current?.requestFullscreen?.())}>{full ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}</IconBtn>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-3 p-3">
        {paintable.length > 0 ? (
          <div className="flex items-center gap-1.5 rounded-full bg-black/45 p-1.5 backdrop-blur" role="radiogroup" aria-label="Paint colour">
            <button role="radio" aria-checked={paint === null} onClick={() => setPaint(null)} className={cn("rounded-full px-2.5 py-1 text-[11px]", paint === null ? "bg-white/15 text-porcelain" : "text-titanium")}>Original</button>
            {SWATCHES.map((c) => (
              <button key={c} role="radio" aria-checked={paint === c} aria-label={`Paint ${c}`} onClick={() => setPaint(c)}
                className={cn("size-6 rounded-full border-2 transition", paint === c ? "border-champagne scale-110" : "border-white/20")} style={{ background: c }} />
            ))}
            <label className="relative size-6 cursor-pointer overflow-hidden rounded-full border-2 border-white/20 bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)]" title="Custom colour">
              <input type="color" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => setPaint(e.target.value)} aria-label="Custom paint colour" />
            </label>
          </div>
        ) : <span />}
        <button onClick={() => setHotspots((h) => !h)} className={cn("rounded-full px-3 py-1.5 text-xs backdrop-blur", hotspots ? "bg-champagne/25 text-champagne-soft" : "bg-black/45 text-titanium hover:text-porcelain")}>
          {hotspots ? "Hide components" : "Show components"}
        </button>
      </div>
      <p className="sr-only">Drag to rotate, scroll or pinch to zoom.</p>
    </div>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button aria-label={label} title={label} onClick={onClick} className="grid size-9 place-items-center rounded-full bg-black/45 text-titanium backdrop-blur hover:text-porcelain">
      {children}
    </button>
  );
}
