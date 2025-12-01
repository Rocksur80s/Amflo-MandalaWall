
import React, { useState, useRef } from 'react';
import { Language, TRANSLATIONS } from '../types';

interface MenuBarProps {
  lang: Language;
  setLang: (l: Language) => void;
  onSave: () => void;
  onSaveAs: () => void;
  onLoad: () => void;
  onExport: (fmt: 'svg' | 'png' | 'jpg') => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onNew: () => void;
  onClearCanvas: () => void;
  onCloseTab: () => void;
  showMeasurements: boolean;
  toggleMeasurements: () => void;
  showGrid: boolean;
  toggleGrid: () => void;
  onImportImage: () => void;
  onImageProps: () => void;
  onRemoveImage: () => void;
  hasImage: boolean;
}

const MenuBar: React.FC<MenuBarProps> = ({
  lang, setLang, onSave, onSaveAs, onLoad, onExport,
  onUndo, onRedo, canUndo, canRedo, onNew, onClearCanvas, onCloseTab,

  showMeasurements, toggleMeasurements,
  showGrid, toggleGrid,
  onImportImage, onImageProps, onRemoveImage, hasImage
}) => {
  const t = TRANSLATIONS[lang];
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);

  const toggleMenu = (name: string) => {
    setActiveMenu(activeMenu === name ? null : name);
  };

  const handleMenuHover = (name: string) => {
    if (activeMenu) {
      setActiveMenu(name);
    }
  };

  React.useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setActiveMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const MenuItem = ({ label, action, shortcut, disabled = false, danger = false }: any) => (
    <button
      onClick={() => { if (!disabled) { action(); setActiveMenu(null); } }}
      disabled={disabled}
      className={`w-full text-left px-4 py-1.5 text-xs flex justify-between items-center transition-colors
        ${disabled
          ? 'opacity-40 text-gray-500 cursor-default'
          : `hover:bg-emerald-600 hover:text-white ${danger ? 'text-red-400 hover:bg-red-600' : 'text-gray-200'}`
        }
      `}
    >
      <span>{label}</span>
      {shortcut && (
        <span className={`ml-4 ${disabled ? 'text-gray-600 text-[10px]' :
          shortcut === "✓" ? 'text-emerald-500 font-bold text-sm' : 'text-gray-500 text-[10px]'
          }`}>
          {shortcut}
        </span>
      )}
    </button>
  );

  const Divider = () => <div className="h-px bg-gray-600 my-1 mx-2"></div>;

  const MenuButton = ({ name, label }: { name: string, label: string }) => (
    <div className="relative">
      <button
        onClick={() => toggleMenu(name)}
        onMouseEnter={() => handleMenuHover(name)}
        className={`px-3 py-1 rounded hover:bg-gray-700 text-sm text-gray-300 transition-colors ${activeMenu === name ? 'bg-gray-700 text-white' : ''}`}
      >
        {label}
      </button>
      {activeMenu === name && (
        <div className="absolute top-full left-0 mt-1 min-w-[13rem] bg-gray-800 border border-gray-600 rounded shadow-xl py-1 z-50">
          {/* FILE */}
          {name === 'file' && (
            <>
              <MenuItem label={t.new} action={onNew} />
              <MenuItem label={t.clearCanvas} action={onClearCanvas} />
              <Divider />
              <MenuItem label={t.open} action={onLoad} shortcut="Ctrl+O" />
              <Divider />
              <MenuItem label={t.save} action={onSave} shortcut="Ctrl+S" />
              <MenuItem label={t.saveAs} action={onSaveAs} shortcut="Ctrl+Shift+S" />
              <MenuItem label={`${t.export} SVG`} action={() => onExport('svg')} />
              <MenuItem label={`${t.export} PNG`} action={() => onExport('png')} />
              <MenuItem label={`${t.export} JPG`} action={() => onExport('jpg')} />
              <Divider />
              <MenuItem label={t.closeTab} action={onCloseTab} danger />
            </>
          )}
          {/* EDIT */}
          {name === 'edit' && (
            <>
              <MenuItem label={t.undo} action={onUndo} shortcut="Ctrl+Z" disabled={!canUndo} />
              <MenuItem label={t.redo} action={onRedo} shortcut="Ctrl+Y" disabled={!canRedo} />
            </>
          )}
          {/* VIEW */}
          {name === 'view' && (
            <>
              <MenuItem label={t.showGrid} action={toggleGrid} shortcut={showGrid ? "✓" : ""} />
              <MenuItem label={t.showMetrics} action={toggleMeasurements} shortcut={showMeasurements ? "✓" : ""} />
            </>
          )}
          {/* FILTER */}

          {/* IMAGE */}
          {name === 'image' && (
            <>
              <MenuItem label={t.importImg} action={onImportImage} />
              <MenuItem label={t.imgProps} action={onImageProps} disabled={!hasImage} />
              <Divider />
              <MenuItem label={t.removeImg} action={onRemoveImage} danger disabled={!hasImage} />
            </>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div ref={menuRef} className="bg-gray-800 border-b border-gray-700 h-8 flex items-center px-2 select-none z-50 shadow-md">
      <div className="flex items-center gap-1">
        <div className="mr-4 flex items-center gap-1">
          <span className="font-bold text-gray-100 text-base tracking-tight hidden sm:block">
            <span className="text-emerald-500">AmFlo</span> Mandala<span className="text-emerald-500">Wall</span> Planner
          </span>
        </div>
        <MenuButton name="file" label={t.file} />
        <MenuButton name="edit" label={t.edit} />
        <MenuButton name="view" label={t.view} />
        <MenuButton name="image" label={t.image} />

      </div>

      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={() => setLang(lang === 'EN' ? 'ES' : 'EN')}
          className="text-xs font-mono text-gray-400 hover:text-white px-2 py-1 rounded border border-gray-700 hover:border-gray-500 transition-all"
        >
          {lang}
        </button>
      </div>
    </div>
  );
};

export default MenuBar;
