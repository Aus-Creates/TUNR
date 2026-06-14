"use client";

import { Canvas } from "@react-three/fiber";
import { Box, Center, Html, OrbitControls, PerspectiveCamera, RoundedBox } from "@react-three/drei";
import { Camera, Download, HelpCircle, Info, Loader2, Maximize2, RotateCcw, RotateCw, ScanSearch, Split, Target, X } from "lucide-react";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PerspectiveCamera as ThreePerspectiveCamera, Vector3, type BufferGeometry, type WebGLRenderer } from "three";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { FitmentCallout } from "@/components/FitmentCallout";
import { LayerTogglePanel, type ViewerLayer, viewerLayers } from "@/components/LayerTogglePanel";
import { PremiumButton } from "@/components/PremiumButton";
import { mock3dModelDisclaimer, mock3dModels, type Mock3DModel } from "@/data/mock3dModels";
import {
  getFocusPreset,
  getSelectedPartForModel,
  suggestModelIdForParts,
  viewerFocusPresets,
  viewerZones,
  type ViewerFocusPresetId,
  type ViewerZoneMetadata,
} from "@/data/viewerConfig";
import type { Part } from "@/types/domain";

type OrbitControlsHandle = {
  target: Vector3;
  update: () => void;
};

type ModelLoadStatus = "idle" | "loading" | "loaded" | "error";

interface ModelLoadState {
  status: ModelLoadStatus;
  message?: string;
}

interface ViewerDetail {
  title: string;
  subtitle: string;
  badges: string[];
  focusPresetId: ViewerFocusPresetId;
  confidenceLevel: "Low" | "Medium" | "High" | "Verified";
  sourceType: string;
  evidenceCount: number;
  lastVerified: string;
  conflictStatus: string;
  fitmentStatus: string;
  whatItProves: string;
  whatItDoesNotProve: string;
  warnings: string[];
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const kilobytes = bytes / 1024;
  if (kilobytes < 1024) return `${kilobytes.toFixed(1)} KB`;
  return `${(kilobytes / 1024).toFixed(1)} MB`;
}

function layerOn(layers: Set<ViewerLayer>, ...names: ViewerLayer[]) {
  return names.some((name) => layers.has(name));
}

function offsetPosition(position: [number, number, number], offset: [number, number, number], factor: number): [number, number, number] {
  return [position[0] + offset[0] * factor, position[1] + offset[1] * factor, position[2] + offset[2] * factor];
}

function createModelDetail(model: Mock3DModel, selectedPart: Part | null): ViewerDetail {
  return {
    title: selectedPart?.name ?? model.displayName,
    subtitle: `${model.category} - ${model.fileType} - ${formatBytes(model.fileSizeBytes)}`,
    badges: [
      selectedPart ? `${selectedPart.brand} ${selectedPart.partNumber}` : "No selected part attached",
      model.isPlaceholder ? "Placeholder model" : "Approved model asset",
      model.isDimensionallyVerified ? "Dimensionally verified" : "Dimensions unverified",
      model.trustedForFitment ? "Fitment evidence attached" : "No fitment evidence",
    ],
    focusPresetId: model.focusPresetId,
    confidenceLevel: model.trustedForFitment ? "Verified" : "Low",
    sourceType: model.source,
    evidenceCount: 0,
    lastVerified: "Not verified",
    conflictStatus: "Not evaluated against real measurements",
    fitmentStatus: model.isPlaceholder ? "Visual placeholder only" : "Uploaded model asset",
    whatItProves: model.whatItProves,
    whatItDoesNotProve: model.whatItDoesNotProve,
    warnings: [model.visualDisclaimer, "A validated/renderable model is not engineering fitment certification."],
  };
}

function createZoneDetail(zone: ViewerZoneMetadata): ViewerDetail {
  return {
    title: zone.label,
    subtitle: `${zone.system} - ${zone.fitmentStatus}`,
    badges: [zone.sourceType, `${zone.evidenceCount} evidence items`, zone.conflictStatus],
    focusPresetId: zone.focusPresetId,
    confidenceLevel: zone.confidenceLevel,
    sourceType: zone.sourceType,
    evidenceCount: zone.evidenceCount,
    lastVerified: zone.lastVerified,
    conflictStatus: zone.conflictStatus,
    fitmentStatus: zone.fitmentStatus,
    whatItProves: zone.whatItProves,
    whatItDoesNotProve: zone.whatItDoesNotProve,
    warnings: zone.warnings,
  };
}

function Stage({
  layers,
  fitmentMode,
  explodedAmount,
  selectedParts,
  onSelectZone,
}: {
  layers: Set<ViewerLayer>;
  fitmentMode: boolean;
  explodedAmount: number;
  selectedParts: Part[];
  onSelectZone: (zone: ViewerZoneMetadata) => void;
}) {
  const hasEngine = selectedParts.some((part) => part.category === "Engine");
  const hasTrans = selectedParts.some((part) => part.category === "Transmission");
  const selectedPartsVisible = layerOn(layers, "Selected parts");
  const drivetrainVisible = layerOn(layers, "Drivetrain");
  const chassisVisible = layerOn(layers, "Chassis", "Frame/chassis");
  const liftedOffset = explodedAmount * 0.45;

  return (
    <group>
      {chassisVisible ? (
        <group>
          <Box args={[6.4, 0.12, 0.18]} position={[0, -0.35, 0.9]}>
            <meshStandardMaterial color="#344456" />
          </Box>
          <Box args={[6.4, 0.12, 0.18]} position={[0, -0.35, -0.9]}>
            <meshStandardMaterial color="#344456" />
          </Box>
          <Box args={[0.12, 0.1, 2.2]} position={[0, -0.34, 0]}>
            <meshStandardMaterial color="#263241" />
          </Box>
        </group>
      ) : null}

      {layers.has("Body") ? (
        <group>
          <RoundedBox args={[5.8, 0.8, 1.95]} radius={0.08} position={[0.15, 0.25, 0]}>
            <meshStandardMaterial color="#172434" opacity={0.42} transparent />
          </RoundedBox>
          <RoundedBox args={[1.65, 0.72, 1.9]} radius={0.08} position={[-1.55, 0.92, 0]}>
            <meshStandardMaterial color="#1f3143" opacity={0.52} transparent />
          </RoundedBox>
        </group>
      ) : null}

      {selectedPartsVisible && drivetrainVisible ? (
        <group position={[0, liftedOffset, 0]}>
          {hasEngine ? (
            <RoundedBox args={[1, 0.72, 0.82]} radius={0.05} position={[-0.55, 0.25, 0]}>
              <meshStandardMaterial color="#256d4a" emissive="#123020" emissiveIntensity={0.25} />
            </RoundedBox>
          ) : null}
          {hasTrans ? (
            <RoundedBox args={[1.4, 0.48, 0.55]} radius={0.05} position={[0.75, 0.14, 0]}>
              <meshStandardMaterial color="#5b421d" emissive="#2c1e0b" emissiveIntensity={0.25} />
            </RoundedBox>
          ) : null}
        </group>
      ) : null}

      {layers.has("Cooling") ? (
        <RoundedBox args={[0.2, 1, 1.55]} radius={0.04} position={[-2.72, 0.2 + liftedOffset * 0.45, 0]}>
          <meshStandardMaterial color="#2F8CFF" opacity={0.65} transparent />
        </RoundedBox>
      ) : null}

      {layers.has("Wheels/Tires")
        ? [
            [-2.05, -0.35, 1.12],
            [2.05, -0.35, 1.12],
            [-2.05, -0.35, -1.12],
            [2.05, -0.35, -1.12],
          ].map(([x, y, z]) => (
            <mesh key={`${x}-${z}`} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.42, 0.42, 0.28, 40]} />
              <meshStandardMaterial color="#0a0d12" />
            </mesh>
          ))
        : null}

      {fitmentMode && layers.has("Clearance zones") ? (
        <>
          <Box args={[1.25, 1.05, 1.05]} position={[-0.55, 0.27, 0]}>
            <meshStandardMaterial color="#788394" opacity={0.13} transparent wireframe />
          </Box>
          <Box args={[0.32, 1.1, 1.7]} position={[-2.72, 0.2, 0]}>
            <meshStandardMaterial color="#35D3FF" opacity={0.12} transparent wireframe />
          </Box>
        </>
      ) : null}

      {fitmentMode && layers.has("Warning zones") ? (
        <>
          <group
            onClick={(event) => {
              event.stopPropagation();
              onSelectZone(viewerZones[1]);
            }}
          >
            <Box args={[0.42, 0.72, 0.52]} position={[1.35, 0.28, -0.76]}>
              <meshStandardMaterial color="#F4B740" opacity={0.24} transparent />
            </Box>
          </group>
          <group
            onClick={(event) => {
              event.stopPropagation();
              onSelectZone(viewerZones[2]);
            }}
          >
            <Box args={[0.34, 0.68, 0.45]} position={[1.55, 0.26, -0.78]}>
              <meshStandardMaterial color="#FF4D4F" opacity={0.24} transparent />
            </Box>
          </group>
        </>
      ) : null}

      {fitmentMode && layers.has("Mounting points") ? (
        <group
          onClick={(event) => {
            event.stopPropagation();
            onSelectZone(viewerZones[0]);
          }}
        >
          <mesh position={[-0.95, 0.12, 0.6]}>
            <sphereGeometry args={[0.07, 20, 20]} />
            <meshStandardMaterial color="#35D3FF" emissive="#0c5c76" emissiveIntensity={0.35} />
          </mesh>
          <mesh position={[-0.95, 0.12, -0.6]}>
            <sphereGeometry args={[0.07, 20, 20]} />
            <meshStandardMaterial color="#35D3FF" emissive="#0c5c76" emissiveIntensity={0.35} />
          </mesh>
        </group>
      ) : null}

      {fitmentMode && layers.has("Collision zones") ? (
        <Box args={[0.42, 0.68, 0.5]} position={[1.56, 0.3, -0.78]}>
          <meshStandardMaterial color="#FF4D4F" opacity={0.16} transparent wireframe />
        </Box>
      ) : null}

      {fitmentMode && layers.has("Measurement overlays") ? (
        <>
          <FitmentCallout position={[-2.72, -0.35, 0.96]} tone="unknown" label="No measured radiator envelope" onClick={() => onSelectZone(viewerZones[3])} />
          <FitmentCallout position={[2.05, -0.05, 1.48]} tone="unknown" label="Wheel template missing" onClick={() => onSelectZone(viewerZones[4])} />
        </>
      ) : null}

      {fitmentMode && layers.has("Confidence labels")
        ? viewerZones.map((zone) => (
            <FitmentCallout key={zone.id} position={zone.position} tone={zone.tone} label={zone.label} onClick={() => onSelectZone(zone)} />
          ))
        : null}
    </group>
  );
}

function PlaceholderModel({
  model,
  selectedPart,
  explodedAmount,
  onSelect,
  onStatusChange,
}: {
  model: Mock3DModel;
  selectedPart: Part | null;
  explodedAmount: number;
  onSelect: (detail: ViewerDetail) => void;
  onStatusChange: (modelId: string, status: ModelLoadStatus, message?: string) => void;
}) {
  const [geometry, setGeometry] = useState<BufferGeometry | null>(null);
  const [error, setError] = useState<string | null>(null);
  const position = offsetPosition(model.scenePosition, model.explodedOffset, explodedAmount);

  useEffect(() => {
    let mounted = true;
    onStatusChange(model.id, "loading");

    if (model.fileType !== "STL") {
      const message = `${model.fileType} loading is not enabled in this placeholder viewer yet.`;
      queueMicrotask(() => {
        if (!mounted) return;
        setError(message);
        onStatusChange(model.id, "error", message);
      });
      return () => {
        mounted = false;
      };
    }

    const loader = new STLLoader();
    loader.load(
      model.filePath,
      (loaded) => {
        if (!mounted) return;
        loaded.computeVertexNormals();
        loaded.center();
        setGeometry(loaded);
        onStatusChange(model.id, "loaded");
      },
      undefined,
      () => {
        if (!mounted) return;
        const message = "Model failed to load. Geometry fallback remains active.";
        setError(message);
        onStatusChange(model.id, "error", message);
      },
    );
    return () => {
      mounted = false;
    };
  }, [model.filePath, model.fileType, model.id, onStatusChange]);

  if (error) {
    return (
      <Html position={position} center>
        <button
          type="button"
          onClick={() => onSelect(createModelDetail(model, selectedPart))}
          className="rounded-md border border-[#F4B740]/40 bg-[#2a2112] px-3 py-2 text-xs text-[#ffd77a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F8CFF]"
        >
          {error}
        </button>
      </Html>
    );
  }

  if (!geometry) {
    return (
      <Html position={position} center>
        <button
          type="button"
          onClick={() => onSelect(createModelDetail(model, selectedPart))}
          className="inline-flex items-center gap-2 rounded-md border border-[#263241] bg-[#111821] px-3 py-2 text-xs text-[#9BA8B5]"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Loading {model.displayName}
        </button>
      </Html>
    );
  }

  return (
    <group
      position={position}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(createModelDetail(model, selectedPart));
      }}
    >
      <Center>
        <mesh geometry={geometry} scale={model.scale} rotation={model.rotation ?? [0, 0, 0]}>
          <meshStandardMaterial color="#35D3FF" roughness={0.74} metalness={0.22} opacity={0.58} transparent />
        </mesh>
      </Center>
    </group>
  );
}

function DetailPanel({ detail, onFocus, onClose }: { detail: ViewerDetail; onFocus: (id: ViewerFocusPresetId) => void; onClose: () => void }) {
  return (
    <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">Inspection</p>
          <h3 className="mt-1 text-sm font-semibold text-[#F4F7FA]">{detail.title}</h3>
          <p className="mt-1 text-xs text-[#9BA8B5]">{detail.subtitle}</p>
        </div>
        <button type="button" onClick={onClose} className="rounded-md p-1 text-[#66717F] hover:bg-[#16202B] hover:text-[#F4F7FA]" aria-label="Close inspection details">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {detail.badges.map((badge) => (
          <span key={badge} className="rounded-md border border-[#263241] bg-[#111821] px-2 py-1 text-[11px] font-semibold text-[#c7d0dc]">
            {badge}
          </span>
        ))}
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-md border border-[#263241] bg-[#111821] p-2">
          <dt className="text-[#66717F]">Confidence</dt>
          <dd className="mt-1 font-semibold text-[#F4B740]">{detail.confidenceLevel}</dd>
        </div>
        <div className="rounded-md border border-[#263241] bg-[#111821] p-2">
          <dt className="text-[#66717F]">Evidence</dt>
          <dd className="mt-1 font-semibold text-[#F4F7FA]">{detail.evidenceCount}</dd>
        </div>
        <div className="rounded-md border border-[#263241] bg-[#111821] p-2">
          <dt className="text-[#66717F]">Fitment</dt>
          <dd className="mt-1 font-semibold text-[#F4F7FA]">{detail.fitmentStatus}</dd>
        </div>
        <div className="rounded-md border border-[#263241] bg-[#111821] p-2">
          <dt className="text-[#66717F]">Verified</dt>
          <dd className="mt-1 font-semibold text-[#F4F7FA]">{detail.lastVerified}</dd>
        </div>
      </dl>

      <div className="mt-3 space-y-2 text-xs leading-5 text-[#9BA8B5]">
        <p><span className="font-semibold text-[#F4F7FA]">Source:</span> {detail.sourceType}</p>
        <p><span className="font-semibold text-[#F4F7FA]">Conflict status:</span> {detail.conflictStatus}</p>
        <p><span className="font-semibold text-[#F4F7FA]">What it proves:</span> {detail.whatItProves}</p>
        <p><span className="font-semibold text-[#F4F7FA]">What it does not prove:</span> {detail.whatItDoesNotProve}</p>
      </div>

      {detail.warnings.length ? (
        <div className="mt-3 rounded-md border border-[#F4B740]/35 bg-[#2a2112] p-2 text-xs leading-5 text-[#ffd77a]">
          {detail.warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
        </div>
      ) : null}

      <PremiumButton type="button" variant="secondary" onClick={() => onFocus(detail.focusPresetId)} className="mt-3 w-full min-h-9 px-3 text-xs">
        <Target className="h-4 w-4" />
        Focus this area
      </PremiumButton>
    </div>
  );
}

function ViewerLegend() {
  const items = [
    ["Blue", "mounting/measurement placeholder"],
    ["Amber", "measure before buy"],
    ["Red", "possible conflict or collision risk"],
    ["Gray", "unknown/unverified data"],
    ["Green", "reserved for verified clearance; none active in mock mode"],
  ];

  return (
    <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">Legend & controls</p>
      <div className="mt-3 grid gap-2 text-xs text-[#c7d0dc]">
        {items.map(([color, meaning]) => (
          <div key={color} className="flex items-center justify-between gap-3 rounded-md border border-[#263241] bg-[#111821] px-2 py-1.5">
            <span className="font-semibold text-[#F4F7FA]">{color}</span>
            <span className="text-right text-[#9BA8B5]">{meaning}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs leading-5 text-[#9BA8B5]">Orbit, pan, zoom, click labels/models for evidence details, use focus buttons for fast inspection, and export PNGs for build notes.</p>
    </div>
  );
}

function ModelMetaCard({ model, loadState }: { model: Mock3DModel; loadState: ModelLoadState }) {
  const statusText = loadState.status === "loaded" ? "Loaded" : loadState.status === "loading" ? "Loading" : loadState.status === "error" ? "Load error" : "Not loaded";
  return (
    <div className="mt-3 rounded-md border border-[#F4B740]/35 bg-[#2a2112] p-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#ffd77a]">{model.displayName}</p>
          <p className="mt-1 text-xs text-[#d2aa5b]">{model.fileType} - {formatBytes(model.fileSizeBytes)} - {statusText}</p>
        </div>
        {loadState.status === "loading" ? <Loader2 className="h-4 w-4 animate-spin text-[#F4B740]" aria-hidden="true" /> : null}
      </div>
      <p className="mt-2 text-xs leading-5 text-[#ffd77a]">{mock3dModelDisclaimer}</p>
      <p className="mt-2 text-xs text-[#d2aa5b]">Evidence weight: {model.evidenceWeight}. Confidence impact: none.</p>
      {loadState.message ? <p className="mt-2 text-xs text-[#ffb6b7]">{loadState.message}</p> : null}
    </div>
  );
}

export function Build3DViewer({ selectedParts }: { selectedParts: Part[] }) {
  const [fitmentMode, setFitmentMode] = useState(true);
  const [explodedPercent, setExplodedPercent] = useState(0);
  const [activeFocusId, setActiveFocusId] = useState<ViewerFocusPresetId>("full");
  const [manualModelId, setManualModelId] = useState<string | null>(null);
  const [layers, setLayers] = useState<Set<ViewerLayer>>(() => new Set(viewerLayers));
  const [selectedDetail, setSelectedDetail] = useState<ViewerDetail | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [renderer, setRenderer] = useState<WebGLRenderer | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [modelLoadStates, setModelLoadStates] = useState<Record<string, ModelLoadState>>({});
  const cameraRef = useRef<ThreePerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControlsHandle | null>(null);

  const suggestedModelId = useMemo(() => suggestModelIdForParts(selectedParts), [selectedParts]);
  const selectedModel = mock3dModels.find((model) => model.id === (manualModelId ?? suggestedModelId)) ?? mock3dModels[0];
  const selectedPartForModel = getSelectedPartForModel(selectedParts, selectedModel.category);
  const explodedAmount = explodedPercent / 100;
  const selectedModelLoadState = modelLoadStates[selectedModel.id] ?? { status: "idle" as const };
  const fallbackDetail = createModelDetail(selectedModel, selectedPartForModel);

  const focusOn = useCallback((id: ViewerFocusPresetId) => {
    const preset = getFocusPreset(id);
    setActiveFocusId(id);
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    const startPosition = camera.position.clone();
    const startTarget = controls.target.clone();
    const endPosition = new Vector3(...preset.cameraPosition);
    const endTarget = new Vector3(...preset.target);
    const start = performance.now();
    const durationMs = 420;

    const animate = (time: number) => {
      const progress = Math.min(1, (time - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      camera.position.copy(startPosition).lerp(endPosition, eased);
      controls.target.copy(startTarget).lerp(endTarget, eased);
      controls.update();
      if (progress < 1) requestAnimationFrame(animate);
    };

    requestAnimationFrame(animate);
  }, []);

  const rotateCamera = useCallback((radians: number) => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const offset = camera.position.clone().sub(controls.target);
    offset.applyAxisAngle(new Vector3(0, 1, 0), radians);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }, []);

  const handleModelStatusChange = useCallback((modelId: string, status: ModelLoadStatus, message?: string) => {
    setModelLoadStates((current) => ({ ...current, [modelId]: { status, message } }));
  }, []);

  const downloadScreenshot = useCallback(() => {
    setExportError(null);
    try {
      if (!renderer) throw new Error("Viewer is still initializing. Try again after the model finishes loading.");
      const url = renderer.domElement.toDataURL("image/png");
      const link = document.createElement("a");
      const safeTimestamp = new Date().toISOString().replace(/[:.]/g, "-");
      link.href = url;
      link.download = `buildfit-3d-view-${safeTimestamp}.png`;
      link.click();
    } catch (error) {
      setExportError(error instanceof Error ? error.message : "Screenshot export failed.");
    }
  }, [renderer]);

  const resetView = useCallback(() => {
    setExplodedPercent(0);
    focusOn("full");
  }, [focusOn]);

  const focusButtons = (
    <>
      {viewerFocusPresets.map((preset) => (
        <PremiumButton key={preset.id} type="button" variant={activeFocusId === preset.id ? "primary" : "secondary"} onClick={() => focusOn(preset.id)} className="min-h-9 px-3 text-xs">
          <Target className="h-4 w-4" />
          {preset.shortLabel}
        </PremiumButton>
      ))}
    </>
  );

  return (
    <section className="overflow-hidden rounded-lg border border-[#263241] bg-[#111821] shadow-[0_18px_60px_rgba(0,0,0,0.3)]">
      <div className="flex flex-col gap-3 border-b border-[#263241] p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">3D fitment viewer</p>
            <h2 className="mt-1 text-lg font-semibold text-[#F4F7FA]">C10 swap envelope</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {["Mock 3D placeholder", "Visual reference only", "No fitment evidence", "Dimensions unverified"].map((label) => (
                <span key={label} className="rounded-md border border-[#F4B740]/35 bg-[#2a2112] px-2 py-1 text-xs font-semibold text-[#ffd77a]">{label}</span>
              ))}
            </div>
          </div>
          <div className="hidden flex-wrap gap-2 md:flex">
            <PremiumButton type="button" variant={fitmentMode ? "primary" : "secondary"} onClick={() => setFitmentMode((value) => !value)} className="min-h-9 px-3">
              <ScanSearch className="h-4 w-4" />
              Fitment Mode
            </PremiumButton>
            <PremiumButton type="button" variant="secondary" onClick={downloadScreenshot} className="min-h-9 px-3">
              <Download className="h-4 w-4" />
              Export PNG
            </PremiumButton>
            <PremiumButton type="button" variant="secondary" onClick={() => setShowHelp((value) => !value)} className="min-h-9 px-3">
              <HelpCircle className="h-4 w-4" />
              Help
            </PremiumButton>
            <PremiumButton type="button" variant="secondary" onClick={resetView} className="min-h-9 px-3">
              <RotateCcw className="h-4 w-4" />
              Reset
            </PremiumButton>
          </div>
        </div>

        <div className="hidden flex-wrap items-center gap-2 md:flex">
          {focusButtons}
          <label className="ml-auto flex min-h-9 min-w-[260px] items-center gap-3 rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-xs font-semibold text-[#c7d0dc]">
            <Split className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
            <span>Exploded {explodedPercent}%</span>
            <input
              type="range"
              min={0}
              max={100}
              step={50}
              value={explodedPercent}
              onChange={(event) => setExplodedPercent(Number(event.target.value))}
              className="h-2 flex-1 accent-[#2F8CFF]"
              aria-label="Exploded view amount"
            />
          </label>
        </div>
        {exportError ? <p className="rounded-md border border-[#FF4D4F]/35 bg-[#35171b] px-3 py-2 text-xs text-[#ffb6b7]">{exportError}</p> : null}
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="relative min-h-[430px] bg-[#0B0F14] md:min-h-[520px]">
          {fitmentMode ? <div className="pointer-events-none absolute inset-0 z-0 bg-[linear-gradient(rgba(53,211,255,0.09)_1px,transparent_1px),linear-gradient(90deg,rgba(53,211,255,0.07)_1px,transparent_1px)] bg-[size:32px_32px]" /> : null}
          <Canvas
            shadows
            dpr={[1, 1.5]}
            gl={{ preserveDrawingBuffer: true }}
            onCreated={({ gl }) => setRenderer(gl)}
            onPointerMissed={() => setSelectedDetail(null)}
            className="relative z-10"
          >
            <Suspense fallback={<Html center><div className="rounded-md border border-[#263241] bg-[#111821] px-3 py-2 text-xs text-[#9BA8B5]">Loading viewer</div></Html>}>
              <PerspectiveCamera ref={(value) => { cameraRef.current = value; }} makeDefault position={[4.8, 3, 4.2]} fov={42} />
              <ambientLight intensity={0.65} />
              <directionalLight position={[4, 6, 4]} intensity={1.35} />
              <pointLight position={[-3, 2, -2]} intensity={1.3} color="#35D3FF" />
              <gridHelper args={[8, 16, "#2F8CFF", "#263241"]} position={[0, -0.47, 0]} />
              <Stage layers={layers} fitmentMode={fitmentMode} explodedAmount={explodedAmount} selectedParts={selectedParts} onSelectZone={(zone) => setSelectedDetail(createZoneDetail(zone))} />
              {layers.has("Mock 3D models") ? (
                <PlaceholderModel
                  key={selectedModel.id}
                  model={selectedModel}
                  selectedPart={selectedPartForModel}
                  explodedAmount={explodedAmount}
                  onSelect={setSelectedDetail}
                  onStatusChange={handleModelStatusChange}
                />
              ) : null}
              <OrbitControls ref={(value) => { controlsRef.current = value; }} enablePan enableZoom enableRotate minDistance={2.4} maxDistance={9} />
            </Suspense>
          </Canvas>

          <div className="absolute bottom-3 left-3 right-3 z-20 md:hidden">
            <div className="rounded-lg border border-[#263241] bg-[#0B0F14]/92 p-2 shadow-xl backdrop-blur">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => rotateCamera(-Math.PI / 8)} className="grid h-9 w-9 place-items-center rounded-md border border-[#263241] bg-[#16202B] text-[#F4F7FA]" aria-label="Rotate view left">
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => rotateCamera(Math.PI / 8)} className="grid h-9 w-9 place-items-center rounded-md border border-[#263241] bg-[#16202B] text-[#F4F7FA]" aria-label="Rotate view right">
                  <RotateCw className="h-4 w-4" />
                </button>
                <button type="button" onClick={resetView} className="grid h-9 w-9 place-items-center rounded-md border border-[#263241] bg-[#16202B] text-[#F4F7FA]" aria-label="Reset view">
                  <Maximize2 className="h-4 w-4" />
                </button>
                <button type="button" onClick={downloadScreenshot} className="grid h-9 w-9 place-items-center rounded-md border border-[#263241] bg-[#16202B] text-[#F4F7FA]" aria-label="Export viewer screenshot">
                  <Camera className="h-4 w-4" />
                </button>
                <select value={manualModelId ?? "auto"} onChange={(event) => setManualModelId(event.target.value === "auto" ? null : event.target.value)} className="h-9 min-w-0 flex-1 rounded-md border border-[#263241] bg-[#111821] px-2 text-xs text-[#F4F7FA]" aria-label="Select 3D model">
                  <option value="auto">Auto model</option>
                  {mock3dModels.map((model) => (
                    <option key={model.id} value={model.id}>{model.displayName}</option>
                  ))}
                </select>
              </div>
              <div className="mt-2 flex gap-2 overflow-x-auto pb-1">{focusButtons}</div>
            </div>
          </div>
        </div>

        <aside className="border-t border-[#263241] p-4 lg:border-l lg:border-t-0">
          <div className="hidden md:block">
            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">Model source</span>
              <select value={manualModelId ?? "auto"} onChange={(event) => setManualModelId(event.target.value === "auto" ? null : event.target.value)} className="h-10 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA]">
                <option value="auto">Auto from selected parts: {mock3dModels.find((model) => model.id === suggestedModelId)?.displayName ?? "Generic visual"}</option>
                {mock3dModels.map((model) => (
                  <option key={model.id} value={model.id}>{model.displayName}</option>
                ))}
              </select>
            </label>
            <ModelMetaCard model={selectedModel} loadState={selectedModelLoadState} />
          </div>

          <div className="mt-4 md:mt-0">
            {showHelp ? <ViewerLegend /> : <DetailPanel detail={selectedDetail ?? fallbackDetail} onFocus={focusOn} onClose={() => setSelectedDetail(null)} />}
          </div>

          <details className="mt-4 rounded-md border border-[#263241] bg-[#0B0F14] p-3" open>
            <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">Layers</summary>
            <div className="mt-3">
              <LayerTogglePanel enabled={layers} setEnabled={setLayers} />
            </div>
          </details>

          <div className="mt-4 rounded-md border border-[#263241] bg-[#0B0F14] p-3">
            <div className="flex items-start gap-2 text-xs leading-5 text-[#9BA8B5]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#F4B740]" aria-hidden="true" />
              <p>3D visuals are planning aids. Verified fitment still requires measurements, source evidence, and professional review for safety-critical systems.</p>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
