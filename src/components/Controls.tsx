

import React, { useRef, useState, useEffect, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { MandalaConfig, ViewMode, ReferenceImageConfig, CIRCLE_COLORS, DrawingTool, ProjectFile, Language, TRANSLATIONS } from '../types';

interface ControlsProps {
  config: MandalaConfig;
  onChange: (newConfig: MandalaConfig) => void;
  onSaveHistory: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  viewMode: ViewMode;
  onToggleView: (mode: ViewMode) => void;
  drawingTool: DrawingTool;
  onToggleTool: (tool: DrawingTool) => void;
  referenceImage: ReferenceImageConfig;
  onReferenceChange: (newRef: ReferenceImageConfig) => void;
  showColorCoding: boolean;
  onToggleColorCoding: (val: boolean) => void;
  currentSymmetry: number;
  onSymmetryChange: (val: number) => void;
  showMeasurements: boolean;
  onToggleMeasurements: (val: boolean) => void;
  svgRef: React.RefObject<SVGSVGElement | null>;
  zoom: number;
  setZoom: (z: number) => void;
  lang?: Language;
}

const Slider = ({ label, value, min, max, step, onChange, unit = "" }: any) => {
  return (
    <div className="mb-2 w-full">
      <label className="text-xs text-gray-400 font-semibold tracking-wider block mb-0 truncate">{label}</label>
      <div className="flex items-center gap-2 w-full">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-emerald-500 hover:accent-emerald-400 min-w-[40px]"
        />
        <div className="flex items-center gap-1 shrink-0 justify-end">
          <div className="bg-gray-900 border border-gray-600 focus-within:border-emerald-500 hover:border-emerald-500 transition-colors rounded px-0.5 py-0 w-[60px]">
            <input
              type="number"
              min={min}
              max={max}
              step={step}
              value={Number(value.toFixed(2))}
              onChange={(e) => onChange(parseFloat(e.target.value))}
              className="w-full bg-transparent text-xs text-emerald-400 font-mono text-right focus:outline-none appearance-none p-0"
            />
          </div>
          {unit && <span className="text-xs text-emerald-400 font-mono w-[10px]">{unit}</span>}
        </div>
      </div>
    </div>
  );
};

// Floating Panel Component
interface FloatingLabelPanelProps {
  buttonRef: React.RefObject<HTMLDivElement>;
  onClose: () => void;
  config: MandalaConfig;
  update: (key: keyof MandalaConfig, val: any) => void;
  lang: Language;
}

const FloatingLabelPanel: React.FC<FloatingLabelPanelProps> = ({ buttonRef, onClose, config, update, lang }) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [isPositioned, setIsPositioned] = useState(false);

  useEffect(() => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setPosition({
        top: rect.top,
        left: rect.right + 8 // 8px gap from the sidebar
      });
      // Small delay to ensure position is set before showing
      requestAnimationFrame(() => {
        setIsPositioned(true);
      });
    }
  }, [buttonRef]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose, buttonRef]);

  return (
    <div
      ref={panelRef}
      className="fixed bg-gray-800 border border-gray-600 rounded-lg shadow-2xl p-4 z-[9999] transition-opacity duration-150"
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
        minWidth: '280px',
        maxWidth: '320px',
        opacity: isPositioned ? 1 : 0,
        pointerEvents: isPositioned ? 'auto' : 'none'
      }}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold text-white">
            {lang === 'ES' ? 'Configuración de Etiquetas' : 'Label Settings'}
          </h4>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <Slider
          label={lang === 'ES' ? 'Tamaño de etiqueta' : 'Label Size'}
          value={Math.round((config.labelScale || 1) * 100)}
          min={50}
          max={200}
          step={5}
          unit="%"
          onChange={(v: number) => update('labelScale', v / 100)}
        />
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-gray-400">
            {lang === 'ES' ? 'Color de etiqueta' : 'Label Color'}
          </label>
          <input
            type="color"
            value={config.measurementColor || '#a855f7'}
            onChange={(e) => update('measurementColor', e.target.value)}
            className="w-8 h-6 bg-transparent cursor-pointer rounded"
          />
        </div>
      </div>
    </div>
  );
};

const Controls: React.FC<ControlsProps> = ({
  config,
  onChange,
  onSaveHistory,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  viewMode,
  onToggleView,
  drawingTool,
  onToggleTool,
  referenceImage,
  onReferenceChange,
  showColorCoding,
  onToggleColorCoding,
  currentSymmetry,
  onSymmetryChange,
  showMeasurements,
  onToggleMeasurements,
  svgRef,
  zoom,
  setZoom,
  lang = 'EN'
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);
  const t = TRANSLATIONS[lang];

  const update = (key: keyof MandalaConfig, val: any) => {
    onChange({ ...config, [key]: val });
  };

  const updateRef = (key: keyof ReferenceImageConfig, val: any) => {
    onReferenceChange({ ...referenceImage, [key]: val });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        // Reset alignment when new image loads
        onReferenceChange({
          url: evt.target?.result as string,
          opacity: 0.4,
          scale: 1,
          x: 0,
          y: 0,
          rotation: 0
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProject = () => {
    const projectData: ProjectFile = {
      version: 1,
      timestamp: Date.now(),
      config: config,
      referenceImage: referenceImage,
      currentSymmetry: currentSymmetry
    };

    const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mandala-project-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleLoadProject = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const raw = evt.target?.result as string;
          const data = JSON.parse(raw) as ProjectFile;

          if (data.config) onChange(data.config);
          if (data.referenceImage) onReferenceChange(data.referenceImage);
          if (data.currentSymmetry) onSymmetryChange(data.currentSymmetry);

          alert("Project loaded successfully!");
        } catch (err) {
          console.error(err);
          alert("Failed to load project file. Invalid format.");
        }
      };
      reader.readAsText(file);
    }
    // Reset input
    if (e.target) e.target.value = '';
  };

  // Export Functions
  const handleExport = (format: 'svg' | 'png' | 'jpg') => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);

    if (format === 'svg') {
      const link = document.createElement("a");
      link.href = url;
      link.download = `mandala-export-${Date.now()}.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = 2;
        canvas.width = 1000 * scale;
        canvas.height = 1000 * scale;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.fillStyle = viewMode === ViewMode.REALISTIC ? "black" : "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const link = document.createElement("a");
        link.download = `mandala-export-${Date.now()}.${format}`;
        link.href = canvas.toDataURL(`image/${format === 'jpg' ? 'jpeg' : 'png'}`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      };
      img.src = url;
    }
  };

  // Grid Management
  const updateRadius = (index: number, val: number) => {
    const newRadii = [...config.radii];
    newRadii[index] = val;
    update('radii', newRadii);
  };

  const addCircle = () => {
    const currentMax = config.radii.length > 0 ? Math.max(...config.radii) : 0;
    let newR = currentMax + 0.1;
    if (newR > 1.0) newR = 0.98;
    if (config.radii.length === 0) newR = 0.5;

    const newRadii = [...config.radii, newR];
    update('radii', newRadii);
  };

  const removeCircle = (indexToRemove: number) => {
    const newRadii = config.radii.filter((_, i) => i !== indexToRemove);

    // Update segments: remove connected ones, shift indices for outer ones
    const newSegments = config.segments
      .filter(seg => seg.start.rIndex !== indexToRemove && seg.end.rIndex !== indexToRemove)
      .map(seg => ({
        ...seg,
        start: {
          ...seg.start,
          rIndex: seg.start.rIndex > indexToRemove ? seg.start.rIndex - 1 : seg.start.rIndex
        },
        end: {
          ...seg.end,
          rIndex: seg.end.rIndex > indexToRemove ? seg.end.rIndex - 1 : seg.end.rIndex
        }
      }));

    // Update measurement points: remove connected ones, shift indices for outer ones
    const newMeasurementPoints = config.measurementPoints
      .filter(mp => mp.gridPoint.rIndex !== indexToRemove)
      .map(mp => ({
        ...mp,
        gridPoint: {
          ...mp.gridPoint,
          rIndex: mp.gridPoint.rIndex > indexToRemove ? mp.gridPoint.rIndex - 1 : mp.gridPoint.rIndex
        }
      }));

    onChange({ ...config, radii: newRadii, segments: newSegments, measurementPoints: newMeasurementPoints });
  };

  const resetView = () => {
    setZoom(1);
  };

  const [isDragging, setIsDragging] = useState(false);
  const frozenOrderRef = useRef<number[]>([]);
  const [isDistAngleExpanded, setIsDistAngleExpanded] = useState(false);
  const distAngleButtonRef = useRef<HTMLDivElement>(null);

  // Create a sorted list for rendering to support dynamic reordering
  const sortedRadiiForRender = useMemo(() => {
    const currentItems = config.radii.map((r, originalIndex) => ({ r, originalIndex }));

    // If dragging, maintain the frozen visual order but update values
    if (isDragging && frozenOrderRef.current.length === config.radii.length) {
      return frozenOrderRef.current.map((originalIndex, visualIndex) => {
        const item = currentItems.find(i => i.originalIndex === originalIndex);
        // Fallback if item not found (shouldn't happen unless deletion during drag)
        if (!item) return { r: 0, originalIndex, rank: visualIndex + 1 };
        return { ...item, rank: visualIndex + 1 };
      });
    }

    // Normal behavior: sort by size
    const sorted = currentItems.sort((a, b) => a.r - b.r);

    // Update frozen order for next drag
    frozenOrderRef.current = sorted.map(i => i.originalIndex);

    return sorted.map((item, index) => ({ ...item, rank: index + 1 }));
  }, [config.radii, isDragging]);

  const unitLabel = config.unit === 'in' ? 'in' : 'cm';
  const wallSizeMax = config.unit === 'in' ? 200 : 500;
  const wallSizeMin = config.unit === 'in' ? 20 : 50;

  return (
    <div className="bg-gray-800 p-1 h-full overflow-y-auto custom-scrollbar">
      <div className="space-y-1">

        {/* Grid Config */}
        <div className="bg-gray-700/30 pt-4 pb-0 pl-4 pr-4 rounded-lg border border-gray-700">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-sm font-semibold text-white">{t.gridConfig}</h3>
            <button
              onClick={() => update('unit', config.unit === 'cm' ? 'in' : 'cm')}
              className="text-[10px] bg-gray-600 px-2 py-0.5 rounded text-gray-300 hover:text-white uppercase"
            >
              {config.unit.toUpperCase()}
            </button>
          </div>

          <Slider label={t.wallSize} value={config.unit === 'cm' ? config.wallDiameterCm : config.wallDiameterCm / 2.54} min={wallSizeMin} max={wallSizeMax} step={config.unit === 'cm' ? 1 : 0.1} unit={unitLabel} onChange={(v: number) => update('wallDiameterCm', config.unit === 'cm' ? v : v * 2.54)} />
          <Slider label={t.tapeWidth} value={config.unit === 'cm' ? config.tapeWidthMm : config.tapeWidthMm / 25.4} min={config.unit === 'cm' ? 3 : 0.12} max={config.unit === 'cm' ? 50 : 2} step={config.unit === 'cm' ? 1 : 0.01} unit={config.unit === 'cm' ? 'mm' : 'in'} onChange={(v: number) => update('tapeWidthMm', config.unit === 'cm' ? v : v * 25.4)} />
          <Slider label={t.spokes} value={config.divisions} min={4} max={128} step={1} onChange={(v: number) => {
            update('divisions', v);
            onSymmetryChange(v);
          }} />
        </div>

        {/* Appearance */}
        <div className="bg-gray-700/30 px-4 py-2 rounded-lg border border-gray-700">
          <h3 className=" mb-2">{t.appearance}</h3>

          <div className="flex justify-between gap-2 mb-2">
            <div className="flex flex-col items-center">
              <label className="text-xs font-semibold text-gray-400 mb-1">{t.wallColor}</label>
              <input type="color" value={config.backgroundColor} onChange={(e) => update('backgroundColor', e.target.value)} className="w-8 h-6 bg-transparent border-0 p-0 cursor-pointer" />
            </div>
            <div className="flex flex-col items-center">
              <label className="text-xs font-semibold text-gray-400 mb-1">{t.tapeColor}</label>
              <input type="color" value={config.tapeColor} onChange={(e) => update('tapeColor', e.target.value)} className="w-8 h-6 bg-transparent border-0 p-0 cursor-pointer" />
            </div>
            <div className="flex flex-col items-center">
              <label className="text-xs font-semibold text-gray-400 mb-1">{t.gridColor}</label>
              <input type="color" value={config.gridColor || '#ef4444'} onChange={(e) => update('gridColor', e.target.value)} className="w-8 h-6 bg-transparent border-0 p-0 cursor-pointer" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between bg-gray-900/30 p-2 rounded">
              <span className="text-xs text-gray-400 font-semibold">{t.showGrid}</span>
              <button onClick={() => update('showGrid', !config.showGrid)} className={`w-8 h-4 flex items-center rounded-full p-0.5 transition-colors ${config.showGrid ? 'bg-emerald-600' : 'bg-gray-600'}`}>
                <div className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform ${config.showGrid ? 'translate-x-4' : 'translate-x-0'}`} />
              </button>
            </div>
            <div className="flex items-center justify-between bg-gray-900/30 p-2 rounded">
              <span className="text-xs text-gray-400 font-semibold">{t.showMetrics}</span>
              <button onClick={() => onToggleMeasurements(!showMeasurements)} className={`w-8 h-4 flex items-center rounded-full p-0.5 transition-colors ${showMeasurements ? 'bg-emerald-600' : 'bg-gray-600'}`}>
                <div className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform ${showMeasurements ? 'translate-x-4' : 'translate-x-0'}`} />
              </button>
            </div>
            <div ref={distAngleButtonRef} className="bg-gray-900/30 p-2 rounded">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400 font-semibold">{t.showDistAngle}</span>
                <div className="flex items-center gap-2">
                  <button onClick={() => update('showDistAngle', !config.showDistAngle)} className={`w-8 h-4 flex items-center rounded-full p-0.5 transition-colors ${config.showDistAngle ? 'bg-emerald-600' : 'bg-gray-600'}`}>
                    <div className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform ${config.showDistAngle ? 'translate-x-4' : 'translate-x-0'}`} />
                  </button>
                  <button
                    onClick={() => setIsDistAngleExpanded(!isDistAngleExpanded)}
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    <svg
                      className={`w-4 h-4 transition-transform ${isDistAngleExpanded ? 'rotate-180' : ''}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {/* Floating Panel Portal */}
            {isDistAngleExpanded && distAngleButtonRef.current && ReactDOM.createPortal(
              <FloatingLabelPanel
                buttonRef={distAngleButtonRef}
                onClose={() => setIsDistAngleExpanded(false)}
                config={config}
                update={update}
                lang={lang}
              />,
              document.body
            )}
          </div>
        </div>

        {/* Zoom */}
        <div className="bg-gray-700/30 pt-2 pb-0 px-4 rounded-lg border border-gray-700">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-sm font-semibold text-white">Zoom</h3>
            <button onClick={resetView} className="text-[10px] text-gray-400 hover:text-white uppercase">{t.reset}</button>
          </div>
          <Slider label="" value={Math.round(zoom * 100)} min={20} max={500} step={10} unit="%" onChange={(val: number) => setZoom(val / 100)} />
        </div>

        {/* Drawing Tool */}
        <div className="bg-gray-700/30 px-4 py-2 rounded-lg border border-gray-700">
          <h3 className="text-sm font-semibold text-white mb-2">{t.tools}</h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onToggleTool(DrawingTool.LINE)}
              title={t.lineTool}
              className={`py-2 px-1 rounded text-xs font-medium flex items-center justify-center gap-2 transition-colors ${drawingTool === DrawingTool.LINE ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </button>
            <button
              onClick={() => onToggleTool(DrawingTool.MOVE)}
              title={t.moveTool}
              className={`py-2 px-1 rounded text-xs font-medium flex items-center justify-center gap-2 transition-colors ${drawingTool === DrawingTool.MOVE ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
            </button>
            <button
              onClick={() => {
                onToggleTool(DrawingTool.MEASURE);
                if (!config.showDistAngle) {
                  update('showDistAngle', true);
                }
              }}
              title={t.measureTool}
              style={drawingTool === DrawingTool.MEASURE ? { backgroundColor: config.measurementColor || '#a855f7' } : {}}
              className={`py-2 px-1 rounded text-xs font-medium flex items-center justify-center gap-2 transition-colors ${drawingTool === DrawingTool.MEASURE ? '' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke={drawingTool === DrawingTool.MEASURE ? (() => {
                  const hex = (config.measurementColor || '#a855f7').replace('#', '');
                  const r = parseInt(hex.substr(0, 2), 16) / 255;
                  const g = parseInt(hex.substr(2, 2), 16) / 255;
                  const b = parseInt(hex.substr(4, 2), 16) / 255;
                  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                  return luminance > 0.5 ? '#000000' : '#ffffff';
                })() : 'currentColor'}
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
              </svg>
            </button>
            <button
              onClick={() => onToggleTool(DrawingTool.DELETE)}
              title={t.deleteTool}
              className={`py-2 px-1 rounded text-xs font-medium flex items-center justify-center gap-2 transition-colors ${drawingTool === DrawingTool.DELETE ? 'bg-red-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </button>
          </div>
        </div>

        {/* Symmetry */}
        <div className="bg-gray-700/30 pt-2 pb-0 px-4 rounded-lg border border-emerald-900/50">
          <h3 className="text-sm font-semibold text-white mb-2">{t.symmetry}</h3>
          <Slider label={t.repeats} value={currentSymmetry} min={1} max={config.divisions} step={1} unit="x" onChange={onSymmetryChange} />
        </div>

        {/* Concentric Circles */}
        <div className="bg-gray-700/30 px-4 py-2 rounded-lg border border-gray-700">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-sm font-semibold text-white">{t.circles}</h3>
            <div className="flex items-center gap-2">
              <button onClick={() => onToggleColorCoding(!showColorCoding)} className={`w-8 h-4 flex items-center rounded-full p-0.5 transition-colors ${showColorCoding ? 'bg-gradient-to-tr from-blue-500 to-pink-500' : 'bg-gray-600'}`}>
                <div className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform ${showColorCoding ? 'translate-x-4' : 'translate-x-0'}`} />
              </button>
              <button onClick={addCircle} className="text-xs bg-emerald-700 hover:bg-emerald-600 px-2 py-1 rounded text-white transition-colors">+</button>
            </div>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
            <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
              {sortedRadiiForRender.map((item) => (
                <CircleInput
                  key={item.originalIndex}
                  item={item}
                  config={config}
                  updateRadius={updateRadius}
                  removeCircle={removeCircle}
                  showColorCoding={showColorCoding}
                  onDragStart={() => setIsDragging(true)}
                  onDragEnd={() => setIsDragging(false)}
                />
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};


interface CircleInputProps {
  item: { r: number; originalIndex: number; rank: number };
  config: MandalaConfig;
  updateRadius: (index: number, val: number) => void;
  removeCircle: (index: number) => void;
  showColorCoding: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
}

const CircleInput = ({ item, config, updateRadius, removeCircle, showColorCoding, onDragStart, onDragEnd }: CircleInputProps) => {
  const maxRadiusCm = (config.wallDiameterCm / 2);
  const radiusCm = item.r * maxRadiusCm;
  const displayValue = config.unit === 'cm' ? radiusCm : radiusCm / 2.54;
  const displayUnit = config.unit === 'cm' ? 'cm' : 'in';
  const maxDisplay = config.unit === 'cm' ? maxRadiusCm : maxRadiusCm / 2.54;
  const minDisplay = config.unit === 'cm' ? 1 : 0.39;
  const stepDisplay = config.unit === 'cm' ? 1 : 0.01;

  const [localValue, setLocalValue] = useState(String(config.unit === 'cm' ? Math.round(displayValue) : displayValue.toFixed(2)));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      const newValue = Number(displayValue.toFixed(2));
      setLocalValue(String(newValue));
    }
  }, [displayValue, config.unit, isFocused]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setLocalValue(raw);
    const val = parseFloat(raw);
    if (!isNaN(val) && val >= minDisplay && val <= maxDisplay) {
      const newRadiusCm = config.unit === 'cm' ? val : val * 2.54;
      const normalizedR = newRadiusCm / maxRadiusCm;
      updateRadius(item.originalIndex, Math.max(0.01, Math.min(1, normalizedR)));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation();
  };

  const handleSliderChange = (newDisplayValue: number) => {
    const newRadiusCm = config.unit === 'cm' ? newDisplayValue : newDisplayValue * 2.54;
    const normalizedR = newRadiusCm / maxRadiusCm;
    updateRadius(item.originalIndex, Math.max(0.01, Math.min(1, normalizedR)));
  };

  return (
    <div className="flex items-center gap-2">
      <div className="w-2 h-4 -mr-[4px] rounded-full shrink-0 border border-gray-600" style={{ backgroundColor: showColorCoding ? CIRCLE_COLORS[item.originalIndex % CIRCLE_COLORS.length] : (config.gridColor || '#ef4444') }} />
      <span className="text-xs text-gray-500 w-2 font-mono">{item.rank}</span>
      <input
        type="number"
        min={minDisplay}
        max={maxDisplay}
        step={stepDisplay}
        value={localValue}
        onChange={handleInputChange}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onKeyDown={handleKeyDown}
        className="w-16 bg-gray-900 border border-gray-500 rounded px-1 py-0.5 text-center text-xs text-emerald-300 font-mono focus:outline-none focus:border-emerald-500"
      />
      <span className="text-xs text-gray-400 font-mono w-3">{displayUnit}</span>
      <input
        type="range"
        min={minDisplay}
        max={maxDisplay}
        step={stepDisplay}
        value={displayValue}
        onChange={(e) => handleSliderChange(parseFloat(e.target.value))}
        onMouseDown={onDragStart}
        onMouseUp={onDragEnd}
        onTouchStart={onDragStart}
        onTouchEnd={onDragEnd}
        className="flex-1 h-1 bg-gray-600 w-14 rounded-lg appearance-none cursor-pointer accent-emerald-500"
      />
      <button onClick={() => removeCircle(item.originalIndex)} className="text-red-400 hover:text-red-300 transition-colors">
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
      </button>
    </div>
  );
};

export default Controls;