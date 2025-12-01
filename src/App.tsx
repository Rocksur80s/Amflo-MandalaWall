
import React, { useState, useEffect, useRef, useCallback } from 'react';
import MandalaCanvas from './components/MandalaCanvas';
import Controls from './components/Controls';
import MenuBar from './components/MenuBar';
import { MandalaConfig, ReferenceImageConfig, Segment, DrawingTool, GridPoint, ProjectFile, Language, Tab, TRANSLATIONS, ViewMode, MeasurementPoint } from './types';

const INITIAL_CONFIG: MandalaConfig = {
  wallDiameterCm: 200,
  tapeWidthMm: 18,
  divisions: 16,
  radii: [0.5, 0.6, 0.7, 0.8, 0.9, 1.0],
  segments: [],
  measurementPoints: [],
  tapeColor: '#000000',
  gridColor: '#ef4444',
  backgroundColor: '#ffffff',
  showGrid: true,
  showColorCoding: false,
  showDistAngle: false,
  labelScale: 1.0,
  measurementColor: '#a855f7',
  unit: 'cm'
};

const INITIAL_REF_IMAGE: ReferenceImageConfig = {
  url: null,
  opacity: 0.4,
  scale: 1,
  x: 0,
  y: 0,
  rotation: 0
};

// Reusable Slider with Numeric Input
const SliderWithInput = ({ label, value, min, max, step, onChange, unit = "" }: any) => {
  return (
    <div className="mb-3 w-full">
      <label className="text-[10px] text-gray-400 font-semibold block mb-1.5 truncate">{label}</label>
      <div className="flex items-center gap-2 w-full">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="flex-1 h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-emerald-500 min-w-[30px]"
        />
        <div className="flex items-center gap-1 shrink-0 justify-end">
          <div className="bg-gray-900 border border-gray-700 focus-within:border-emerald-500 hover:border-emerald-500 transition-colors rounded px-1 py-0.5 w-[60px]">
            <input
              type="number"
              min={min}
              max={max}
              step={step}
              value={value}
              onChange={(e) => onChange(parseFloat(e.target.value))}
              className="w-full bg-transparent text-xs text-emerald-400 font-mono text-center focus:outline-none appearance-none p-0"
            />
          </div>
          {unit && <span className="text-[10px] text-emerald-400 font-mono w-[15px]">{unit}</span>}
        </div>
      </div>
    </div>
  );
};

// Custom Modal Component
const CloseConfirmationModal = ({ isOpen, fileName, onSave, onDiscard, onCancel, t }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] backdrop-blur-sm">
      <div className="bg-gray-800 border border-gray-600 rounded-lg p-6 shadow-2xl max-w-sm w-full">
        <h3 className="text-white text-lg font-bold mb-2">Unsaved Changes</h3>
        <p className="text-gray-300 text-sm mb-6">{t.saveChanges} "{fileName}"?</p>
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="px-4 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-700 rounded transition-colors">{t.cancel}</button>
          <button onClick={onDiscard} className="px-4 py-2 text-sm bg-red-600 hover:bg-red-500 text-white rounded transition-colors">{t.discard}</button>
          <button onClick={onSave} className="px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-500 text-white rounded transition-colors">{t.save}</button>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string>("");
  const [editingTabId, setEditingTabId] = useState<string | null>(null);
  const [tabToClose, setTabToClose] = useState<string | null>(null);
  const [draggedTabId, setDraggedTabId] = useState<string | null>(null);

  const [lang, setLang] = useState<Language>('ES');
  const [drawingTool, setDrawingTool] = useState<DrawingTool>(DrawingTool.LINE);
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.BLUEPRINT);

  const [showMeasurements, setShowMeasurements] = useState(false);

  const [isImageSettingsOpen, setIsImageSettingsOpen] = useState(false);


  const [leftWidth, setLeftWidth] = useState(288);
  const isResizing = useRef<'left' | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);
  const t = TRANSLATIONS[lang];

  const createTab = (name: string, config: MandalaConfig = INITIAL_CONFIG, refImg: ReferenceImageConfig = INITIAL_REF_IMAGE): Tab => {
    return {
      id: Math.random().toString(36).substr(2, 9),
      name,
      config: JSON.parse(JSON.stringify(config)),
      referenceImage: JSON.parse(JSON.stringify(refImg)),
      history: [],
      future: [],
      currentSymmetry: config.divisions,
      zoom: 1,
      isDirty: false
    };
  };

  useEffect(() => {
    if (tabs.length === 0) {
      const newTab = createTab(`${t.untitled} 1`);
      setTabs([newTab]);
      setActiveTabId(newTab.id);
    }
  }, [t.untitled]);

  const activeTab = tabs.find(t => t.id === activeTabId);

  const handleAddTab = () => {
    const newTab = createTab(`${t.untitled} ${tabs.length + 1}`);
    setTabs(prev => [...prev, newTab]);
    setActiveTabId(newTab.id);
  };

  const initiateCloseTab = (id: string) => {
    const tab = tabs.find(t => t.id === id);
    if (tab && tab.isDirty) { setTabToClose(id); } else { executeCloseTab(id); }
  };

  const executeCloseTab = (id: string) => {
    const newTabs = tabs.filter(t => t.id !== id);
    if (newTabs.length === 0) {
      const freshTab = createTab(`${t.untitled} 1`);
      setTabs([freshTab]);
      setActiveTabId(freshTab.id);
    } else {
      setTabs(newTabs);
      if (activeTabId === id) setActiveTabId(newTabs[newTabs.length - 1].id);
    }
    setTabToClose(null);
  };

  const updateActiveTab = useCallback((updater: (tab: Tab) => Tab) => {
    setTabs(prev => prev.map(t => t.id === activeTabId ? updater(t) : t));
  }, [activeTabId]);

  const saveHistory = useCallback(() => {
    if (!activeTab) return;
    updateActiveTab(tab => {
      const newHistory = [...tab.history, { config: tab.config, referenceImage: tab.referenceImage }];
      if (newHistory.length > 50) newHistory.shift();
      return { ...tab, history: newHistory, future: [], isDirty: true };
    });
  }, [activeTab, updateActiveTab]);

  const undo = useCallback(() => {
    if (!activeTab || activeTab.history.length === 0) return;
    updateActiveTab(tab => {
      const prevState = tab.history[tab.history.length - 1];
      const newHistory = tab.history.slice(0, -1);
      return { ...tab, config: prevState.config, referenceImage: prevState.referenceImage, history: newHistory, future: [{ config: tab.config, referenceImage: tab.referenceImage }, ...tab.future] };
    });
  }, [activeTab, updateActiveTab]);

  const redo = useCallback(() => {
    if (!activeTab || activeTab.future.length === 0) return;
    updateActiveTab(tab => {
      const nextState = tab.future[0];
      const newFuture = tab.future.slice(1);
      return { ...tab, config: nextState.config, referenceImage: nextState.referenceImage, history: [...tab.history, { config: tab.config, referenceImage: tab.referenceImage }], future: newFuture };
    });
  }, [activeTab, updateActiveTab]);

  useEffect(() => {
    const handleGlobalKeydown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '=')) {
        e.preventDefault();
        setZoom(Math.min(5, (activeTab?.zoom || 1) + 0.1));
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '-') {
        e.preventDefault();
        setZoom(Math.max(0.2, (activeTab?.zoom || 1) - 0.1));
      }
    };
    window.addEventListener('keydown', handleGlobalKeydown);
    return () => window.removeEventListener('keydown', handleGlobalKeydown);
  }, [undo, redo]);

  // Warn user before closing/refreshing if there are unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      const hasUnsavedChanges = tabs.some(tab => tab.isDirty);
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = ''; // Standard way to trigger browser warning
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [tabs, t.unsavedChangesWarning]);

  const updateConfig = (newConfig: MandalaConfig) => {
    if (!activeTab) return;
    updateActiveTab(tab => {
      const newHistory = [...tab.history, { config: tab.config, referenceImage: tab.referenceImage }];
      if (newHistory.length > 50) newHistory.shift();
      return { ...tab, config: newConfig, history: newHistory, future: [], isDirty: true };
    });
  };

  const updateReference = (newRef: ReferenceImageConfig) => {
    if (!activeTab) return;
    updateActiveTab(tab => {
      const newHistory = [...tab.history, { config: tab.config, referenceImage: tab.referenceImage }];
      if (newHistory.length > 50) newHistory.shift();
      return { ...tab, referenceImage: newRef, history: newHistory, future: [], isDirty: true };
    });
  };

  const setZoom = (z: number) => updateActiveTab(t => ({ ...t, zoom: z }));
  const setCurrentSymmetry = (s: number) => updateActiveTab(t => ({ ...t, currentSymmetry: s }));

  const handleClearCanvas = () => {
    if (!activeTab) return;
    // No confirmation needed as action is reversible via Undo
    updateActiveTab(tab => {
      const newHistory = [...tab.history, { config: tab.config, referenceImage: tab.referenceImage }];
      if (newHistory.length > 50) newHistory.shift();
      return {
        ...tab,
        config: {
          ...tab.config,
          segments: [],
          measurementPoints: []
        },
        history: newHistory,
        future: [],
        isDirty: true
      };
    });
  };

  const handleSaveProject = async (): Promise<boolean> => {
    if (!activeTab) return false;

    const projectData: ProjectFile = {
      version: 1,
      timestamp: Date.now(),
      config: activeTab.config,
      referenceImage: activeTab.referenceImage,
      currentSymmetry: activeTab.currentSymmetry,
      leftPanelWidth: leftWidth
    };

    const jsonString = JSON.stringify(projectData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });

    // Check if File System Access API is supported
    if ('showSaveFilePicker' in window && activeTab.fileHandle) {
      try {
        // Check if name matches file handle name (renaming persistence)
        // If the tab name is different from the file handle name (minus extension), force Save As
        const currentFileName = activeTab.fileHandle.name.replace(/\.(mandala|json)$/, '');
        if (activeTab.name !== currentFileName) {
          // Name changed, fall through to Save As logic below
        } else {
          // Try to save to the existing file
          const writable = await (activeTab.fileHandle as any).createWritable();
          await writable.write(blob);
          await writable.close();
          updateActiveTab(t => ({ ...t, isDirty: false }));
          return true;
        }
      } catch (err) {
        console.error('Error saving to file:', err);
        // Fall through to traditional save
      }
    }

    // If no fileHandle or API not supported, use File System Access API to pick location
    if ('showSaveFilePicker' in window) {
      try {
        const handle = await (window as any).showSaveFilePicker({
          suggestedName: `${activeTab.name.replace(/\s+/g, '_')}.mandala`,
          types: [{
            description: 'Mandala Project',
            accept: { 'application/json': ['.mandala', '.json'] }
          }]
        });

        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();

        // Store the file handle for future saves and update name to match file
        updateActiveTab(t => ({
          ...t,
          isDirty: false,
          fileHandle: handle,
          name: handle.name.replace(/\.(mandala|json)$/, '')
        }));
        return true;
      } catch (err) {
        if ((err as Error).name === 'AbortError') {
          return false; // User cancelled
        }
        console.error('Error with File System Access API:', err);
        // Fall through to traditional download
      }
    }

    // Fallback: traditional download method
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${activeTab.name.replace(/\s+/g, '_')}.mandala`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    updateActiveTab(t => ({ ...t, isDirty: false }));
    return true;
  };

  const handleSaveAs = async () => {
    if (!activeTab) return;

    const projectData: ProjectFile = {
      version: 1,
      timestamp: Date.now(),
      config: activeTab.config,
      referenceImage: activeTab.referenceImage,
      currentSymmetry: activeTab.currentSymmetry,
      leftPanelWidth: leftWidth
    };

    const jsonString = JSON.stringify(projectData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });

    if ('showSaveFilePicker' in window) {
      try {
        const handle = await (window as any).showSaveFilePicker({
          suggestedName: `${activeTab.name.replace(/\s+/g, '_')}_copy.mandala`,
          types: [{
            description: 'Mandala Project',
            accept: { 'application/json': ['.mandala', '.json'] }
          }]
        });

        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();

        // Update tab with new name and handle, and clear dirty flag
        // This effectively switches context to the new file
        updateActiveTab(t => ({
          ...t,
          name: handle.name.replace('.mandala', '').replace('.json', ''),
          isDirty: false,
          fileHandle: handle
        }));
      } catch (err) {
        if ((err as Error).name === 'AbortError') {
          return; // User cancelled
        }
        console.error('Error with File System Access API:', err);
      }
    } else {
      // Fallback for browsers without File System Access API
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${activeTab.name.replace(/\s+/g, '_')}_copy.mandala`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      // Note: In fallback mode we can't easily switch context as we don't have a file handle
      // So we just download the copy but stay on the current file
    }
  };

  const handleSaveAndClose = async () => {
    const success = await handleSaveProject();
    if (success && tabToClose) executeCloseTab(tabToClose);
  };


  const handleLoadProject = async (e?: React.ChangeEvent<HTMLInputElement>) => {
    let file: File | null = null;
    let fileHandle: any = null;

    // Try to use File System Access API first
    if ('showOpenFilePicker' in window && !e) {
      try {
        const [handle] = await (window as any).showOpenFilePicker({
          types: [{
            description: 'Mandala Project',
            accept: { 'application/json': ['.mandala', '.json'] }
          }],
          multiple: false
        });
        fileHandle = handle;
        file = await handle.getFile();
      } catch (err) {
        if ((err as Error).name === 'AbortError') {
          return; // User cancelled
        }
        console.error('Error with File System Access API:', err);
        // Fall back to file input
        projectInputRef.current?.click();
        return;
      }
    } else if (e) {
      // Traditional file input
      file = e.target.files?.[0] || null;
    } else {
      // Trigger file input as fallback
      projectInputRef.current?.click();
      return;
    }

    if (file) {
      // Check for duplicates
      const existingTab = tabs.find(t => {
        if (fileHandle && t.fileHandle) {
          return (t.fileHandle as any).isSameEntry(fileHandle);
        }
        return t.name === file!.name.replace(/\.(mandala|json)$/, '');
      });

      if (existingTab) {
        setActiveTabId(existingTab.id);
        if (e?.target) e.target.value = '';
        return;
      }

      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const data = JSON.parse(evt.target?.result as string) as ProjectFile;
          if (data.config) {
            const safeConfig: MandalaConfig = {
              ...INITIAL_CONFIG, ...data.config,
              radii: data.config.radii || [], segments: data.config.segments || [],
              measurementPoints: data.config.measurementPoints || [],
              showGrid: data.config.showGrid ?? true,

              showColorCoding: data.config.showColorCoding ?? false,
              showDistAngle: data.config.showDistAngle ?? false,
              unit: data.config.unit || 'cm'
            };
            const newTab = createTab(file!.name.replace('.mandala', '').replace('.json', ''), safeConfig, data.referenceImage || INITIAL_REF_IMAGE);
            if (data.currentSymmetry) newTab.currentSymmetry = data.currentSymmetry;
            if (fileHandle) newTab.fileHandle = fileHandle; // Store file handle
            setTabs(prev => [...prev, newTab]);
            setActiveTabId(newTab.id);
          }
        } catch (err) { alert("Invalid file."); }
      };
      reader.readAsText(file);
    }
    if (e?.target) e.target.value = '';
  };

  const handleExport = (format: 'svg' | 'png' | 'jpg') => {
    if (!svgRef.current || !activeTab) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    if (format === 'svg') {
      const link = document.createElement("a"); link.href = url; link.download = `${activeTab.name}.${format}`;
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
    } else {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = 2; canvas.width = 1000 * scale; canvas.height = 1000 * scale;
        const ctx = canvas.getContext("2d"); if (!ctx) return;
        ctx.fillStyle = activeTab.config.backgroundColor || "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const link = document.createElement("a"); link.download = `${activeTab.name}.${format}`;
        link.href = canvas.toDataURL(`image/${format === 'jpg' ? 'jpeg' : 'png'}`);
        document.body.appendChild(link); link.click(); document.body.removeChild(link);
      };
      img.src = url;
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => { updateReference({ ...INITIAL_REF_IMAGE, url: evt.target?.result as string }); setIsImageSettingsOpen(true); };
      reader.readAsDataURL(file);
    }
  };

  const handleAddSegment = (segment: Segment) => {
    if (!activeTab) return;
    updateActiveTab(t => {
      const newHist = [...t.history, { config: t.config, referenceImage: t.referenceImage }];
      if (newHist.length > 50) newHist.shift();
      return { ...t, config: { ...t.config, segments: [...t.config.segments, segment] }, history: newHist, isDirty: true };
    });
  };

  const handleMoveNode = (from: GridPoint, to: GridPoint) => {
    if (!activeTab) return;
    updateActiveTab(t => {
      const newHist = [...t.history, { config: t.config, referenceImage: t.referenceImage }];
      const isSame = (p1: GridPoint, p2: GridPoint) => p1.rIndex === p2.rIndex && p1.angleIndex === p2.angleIndex;
      const newSegs = t.config.segments.map(seg => ({ ...seg, start: isSame(seg.start, from) ? to : seg.start, end: isSame(seg.end, from) ? to : seg.end }));
      return { ...t, config: { ...t.config, segments: newSegs }, history: newHist, isDirty: true };
    });
  };
  const handleDeleteNode = (target: GridPoint) => {
    if (!activeTab) return;
    updateActiveTab(t => {
      const newHist = [...t.history, { config: t.config, referenceImage: t.referenceImage }];
      const isSame = (p1: GridPoint, p2: GridPoint) => p1.rIndex === p2.rIndex && p1.angleIndex === p2.angleIndex;
      const newSegs = t.config.segments.filter(seg => !isSame(seg.start, target) && !isSame(seg.end, target));
      const newMeasurements = t.config.measurementPoints.filter(mp => !isSame(mp.gridPoint, target));
      return { ...t, config: { ...t.config, segments: newSegs, measurementPoints: newMeasurements }, history: newHist, isDirty: true };
    });
  };

  const handleAddMeasurementPoint = (gridPoint: GridPoint) => {
    if (!activeTab) return;
    const newPoint: MeasurementPoint = {
      id: Math.random().toString(36).substr(2, 9),
      gridPoint,
      timestamp: Date.now()
    };
    updateActiveTab(t => {
      const newHist = [...t.history, { config: t.config, referenceImage: t.referenceImage }];
      if (newHist.length > 50) newHist.shift();
      return { ...t, config: { ...t.config, measurementPoints: [...t.config.measurementPoints, newPoint] }, history: newHist, isDirty: true };
    });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing.current) return;
      if (isResizing.current === 'left') setLeftWidth(Math.max(200, Math.min(e.clientX, 600)));
    };
    const handleMouseUp = () => {
      isResizing.current = null;
      document.body.style.cursor = 'default';
      document.body.style.userSelect = 'auto';
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => { window.removeEventListener('mousemove', handleMouseMove); window.removeEventListener('mouseup', handleMouseUp); };
  }, []);
  const startResizing = (direction: 'left') => {
    isResizing.current = direction;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedTabId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    if (!draggedTabId || draggedTabId === id) return;

    const sourceIndex = tabs.findIndex(t => t.id === draggedTabId);
    const targetIndex = tabs.findIndex(t => t.id === id);

    if (sourceIndex !== -1 && targetIndex !== -1) {
      const newTabs = [...tabs];
      const [removed] = newTabs.splice(sourceIndex, 1);
      newTabs.splice(targetIndex, 0, removed);
      setTabs(newTabs);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDraggedTabId(null);
  };

  if (!activeTab) return <div className="bg-gray-900 h-screen w-screen text-white flex items-center justify-center">Loading...</div>;

  return (
    <div className="flex flex-col h-screen w-screen bg-gray-900 text-gray-100 font-sans overflow-hidden">
      <CloseConfirmationModal isOpen={!!tabToClose} fileName={tabs.find(t => t.id === tabToClose)?.name || "Project"} onSave={handleSaveAndClose} onDiscard={() => tabToClose && executeCloseTab(tabToClose)} onCancel={() => setTabToClose(null)} t={t} />

      <MenuBar lang={lang} setLang={setLang} onNew={handleAddTab} onClearCanvas={handleClearCanvas} onSave={handleSaveProject} onSaveAs={handleSaveAs} onLoad={() => handleLoadProject()} onExport={handleExport} onUndo={undo} onRedo={redo} canUndo={activeTab.history.length > 0} canRedo={activeTab.future.length > 0} showMeasurements={showMeasurements} toggleMeasurements={() => setShowMeasurements(!showMeasurements)} showGrid={activeTab.config.showGrid} toggleGrid={() => updateConfig({ ...activeTab.config, showGrid: !activeTab.config.showGrid })} onImportImage={() => fileInputRef.current?.click()} onImageProps={() => setIsImageSettingsOpen(true)} onRemoveImage={() => updateReference(INITIAL_REF_IMAGE)} onCloseTab={() => initiateCloseTab(activeTabId)} hasImage={!!activeTab.referenceImage.url} />

      <div className="bg-gray-800 border-b border-gray-700 flex items-center px-1 h-8 shrink-0 overflow-x-auto custom-scrollbar">
        {tabs.map(tab => (
          <div
            key={tab.id}
            draggable={tab.id !== editingTabId}
            onDragStart={(e) => handleDragStart(e, tab.id)}
            onDragOver={(e) => handleDragOver(e, tab.id)}
            onDrop={handleDrop}
            onClick={() => setActiveTabId(tab.id)}
            onDoubleClick={() => setEditingTabId(tab.id)}
            className={`group flex items-center gap-2 px-3 h-7 text-xs rounded-t-md cursor-pointer select-none border-t border-l border-r mr-1 min-w-[100px] shrink-0 transition-all duration-200 ${tab.id === activeTabId ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-800 border-transparent text-gray-500 hover:bg-gray-750 hover:text-gray-300'} ${draggedTabId === tab.id ? 'opacity-50' : ''}`}
          >
            {tab.id === editingTabId ? (
              <input
                type="text"
                autoFocus
                onFocus={(e) => e.target.select()}
                value={tab.name}
                onChange={(e) => updateActiveTab(t => ({ ...t, name: e.target.value }))}
                onKeyDown={(e) => {
                  e.stopPropagation(); // Prevent global shortcuts (Zoom, Undo, etc.) from firing while editing
                  if (e.key === 'Enter') setEditingTabId(null);
                }}
                onBlur={() => setEditingTabId(null)}
                className="bg-transparent border-none outline-none text-white w-full truncate"
                title={t.rename}
                onMouseDown={(e) => e.stopPropagation()}
              />
            ) : (
              <span className="truncate flex-1">{tab.name}{tab.isDirty ? '*' : ''}</span>
            )}
            <button onClick={(e) => { e.stopPropagation(); initiateCloseTab(tab.id); }} className={`w-4 h-4 rounded-full flex items-center justify-center hover:bg-gray-600 ${tab.id === activeTabId ? 'text-gray-400 hover:text-white' : 'invisible group-hover:visible'}`}>×</button>
          </div>
        ))}
        <button onClick={handleAddTab} className="w-6 h-6 flex items-center justify-center text-gray-500 hover:text-white hover:bg-gray-700 rounded ml-1">+</button>
      </div>

      <input type="file" ref={projectInputRef} onChange={handleLoadProject} accept=".mandala,.json" className="hidden" />
      <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />

      <div className="flex-1 flex overflow-hidden">
        <div style={{ width: leftWidth }} className="shrink-0 z-10 shadow-xl border-r border-gray-900 bg-gray-800 relative flex flex-col">
          <Controls config={activeTab.config} onChange={updateConfig} onSaveHistory={saveHistory} onUndo={undo} onRedo={redo} canUndo={activeTab.history.length > 0} canRedo={activeTab.future.length > 0} viewMode={viewMode} onToggleView={setViewMode} drawingTool={drawingTool} onToggleTool={setDrawingTool} referenceImage={activeTab.referenceImage} onReferenceChange={updateReference} showColorCoding={activeTab.config.showColorCoding} onToggleColorCoding={(v) => updateConfig({ ...activeTab.config, showColorCoding: v })} currentSymmetry={activeTab.currentSymmetry} onSymmetryChange={setCurrentSymmetry} showMeasurements={showMeasurements} onToggleMeasurements={setShowMeasurements} svgRef={svgRef} zoom={activeTab.zoom} setZoom={setZoom} lang={lang} />
          <div className="absolute top-0 right-0 w-0.5 h-full cursor-col-resize hover:bg-emerald-500 transition-colors z-50" onMouseDown={() => startResizing('left')} />
        </div>

        <div className="flex-1 relative bg-gray-950 flex flex-col overflow-hidden">
          {isImageSettingsOpen && activeTab.referenceImage.url && (
            <div className="absolute top-4 left-4 bg-gray-800 p-4 rounded shadow-xl border border-gray-600 z-50 w-64 select-none">
              <div className="flex justify-between items-center mb-3">
                <h4 className="text-xs font-bold text-white capitalize">{t.imgProps}</h4>
                <button onClick={() => setIsImageSettingsOpen(false)} className="text-gray-400 hover:text-white">✕</button>
              </div>
              <div className="space-y-2">
                <SliderWithInput label={t.opacity} value={Math.round(activeTab.referenceImage.opacity * 100)} min={0} max={100} step={1} onChange={(v: number) => updateReference({ ...activeTab.referenceImage, opacity: v / 100 })} />
                <SliderWithInput label={t.scale} value={Math.round(activeTab.referenceImage.scale * 100)} min={0} max={200} step={1} onChange={(v: number) => updateReference({ ...activeTab.referenceImage, scale: v / 100 })} />
                <SliderWithInput label={t.rotation} value={activeTab.referenceImage.rotation} min={-180} max={180} step={1} unit="°" onChange={(v: number) => updateReference({ ...activeTab.referenceImage, rotation: v })} />
                <SliderWithInput label={t.xOffset} value={activeTab.referenceImage.x} min={-500} max={500} step={1} onChange={(v: number) => updateReference({ ...activeTab.referenceImage, x: v })} />
                <SliderWithInput label={t.yOffset} value={activeTab.referenceImage.y} min={-500} max={500} step={1} onChange={(v: number) => updateReference({ ...activeTab.referenceImage, y: v })} />
              </div>
            </div>
          )}



          <MandalaCanvas config={activeTab.config} drawingTool={drawingTool} referenceImage={activeTab.referenceImage} onAddSegment={handleAddSegment} onAddMeasurementPoint={handleAddMeasurementPoint} onMoveNode={handleMoveNode} onDeleteNode={handleDeleteNode} onChange={updateConfig} currentSymmetry={activeTab.currentSymmetry} showMeasurements={showMeasurements} svgRef={svgRef} zoom={activeTab.zoom} showColorCoding={activeTab.config.showColorCoding} viewMode={viewMode} t={t} />
        </div>
      </div>
    </div>
  );
};

export default App;