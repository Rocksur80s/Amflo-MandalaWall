
export type Language = 'EN' | 'ES';

export interface GridPoint {
  rIndex: number;
  angleIndex: number;
}

export interface Segment {
  start: GridPoint;
  end: GridPoint;
  id: string;
  repeats: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface MeasurementPoint {
  id: string;
  gridPoint: GridPoint;
  timestamp: number;
}

export interface FreehandPath {
  id: string;
  points: Point[];
  repeats: number;
  mirror: boolean;
}

export interface MandalaConfig {
  wallDiameterCm: number;
  tapeWidthMm: number;
  divisions: number;
  radii: number[];

  segments: Segment[];
  measurementPoints: MeasurementPoint[];

  tapeColor: string;
  gridColor: string;
  backgroundColor: string;

  showGrid: boolean;
  showColorCoding: boolean;
  showDistAngle: boolean;
  labelScale: number;
  measurementColor: string;
  unit: 'cm' | 'in';
}

export interface ReferenceImageConfig {
  url: string | null;
  opacity: number;
  scale: number;
  x: number;
  y: number;
  rotation: number;
}

export interface HistoryState {
  config: MandalaConfig;
  referenceImage: ReferenceImageConfig;
}

export interface ProjectFile {
  version: number;
  timestamp: number;
  config: MandalaConfig;
  referenceImage: ReferenceImageConfig;
  currentSymmetry: number;
  leftPanelWidth?: number;
  rightPanelWidth?: number;
}

export interface Tab {
  id: string;
  name: string;
  config: MandalaConfig;
  referenceImage: ReferenceImageConfig;
  history: HistoryState[];
  future: HistoryState[];
  currentSymmetry: number;
  zoom: number;
  isDirty: boolean;
  fileHandle?: any; // FileSystemFileHandle for File System Access API
}

export enum DrawingTool {
  LINE = 'LINE',
  MOVE = 'MOVE',
  DELETE = 'DELETE',
  MEASURE = 'MEASURE'
}

export enum ViewMode {
  BLUEPRINT = 'BLUEPRINT',
  REALISTIC = 'REALISTIC'
}

export const CIRCLE_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981',
  '#06b6d4', '#3b82f6', '#8b5cf6', '#d946ef', '#ec4899',
];

export const TRANSLATIONS = {
  EN: {
    file: "File",
    new: "New Project",
    open: "Open...",
    save: "Save Project",
    saveAs: "Save As...",
    export: "Export As",
    closeTab: "Close Tab",
    clearCanvas: "Clear Canvas",
    clearCanvasConfirm: "Are you sure you want to clear all lines and labels? This action can be undone.",
    edit: "Edit",
    rename: "Rename",
    undo: "Undo",
    redo: "Redo",
    view: "View",
    filter: "Filter",
    showShadows: "Show Shadows/Glow",
    glowProps: "Glow Properties",
    showGrid: "Show Grid",
    showMetrics: "Show Metrics",
    showDistAngle: "Show Dist/Angle",
    image: "Image",
    importImg: "Import Reference...",
    imgProps: "Reference Properties",
    removeImg: "Remove Reference",
    help: "Help",
    tools: "Tools",
    gridConfig: "Grid config",
    wallSize: "Wall size",
    tapeWidth: "Tape width",
    spokes: "Radial spokes",
    circles: "Concentric circles",
    symmetry: "Symmetry",
    repeats: "Repeats",
    mirror: "Mirror mode",
    appearance: "Appearance",
    wallColor: "Wall",
    tapeColor: "Tape",
    gridColor: "Grid",
    manifest: "Construction manifest",
    step1: "1. Grid Setup",
    step2: "2. Concentric Circles",
    step3: "3. Taping Instructions",
    connect: "Connect",
    to: "to",
    center: "Center",
    circle: "Circle",
    offset: "offset by",
    cw: "CW",
    ccw: "CCW",
    spoke: "spoke",
    spokes_pl: "spokes",
    noLines: "No lines drawn yet.",
    execSteps: "Execute the following steps:",
    markCenter: "Mark absolute center.",
    drawSpokes: "Draw",
    radLines: "radial lines",
    every: "one every",
    unsavedWarning: "You have unsaved changes in this tab. Close anyway?",
    unsavedChangesWarning: "You have unsaved changes. Are you sure you want to leave?",
    untitled: "Untitled",
    lineTool: "Grid Line",
    moveTool: "Move Node",
    measureTool: "Distance",
    deleteTool: "Delete Node",
    saveChanges: "Do you want to save changes to",
    discard: "Discard",
    cancel: "Cancel",
    reset: "Reset",
    opacity: "Opacity",
    scale: "Scale",
    rotation: "Rotation",
    xOffset: "X Offset",
    yOffset: "Y Offset"
  },
  ES: {
    file: "Archivo",
    new: "Nuevo Proyecto",
    open: "Abrir...",
    save: "Guardar",
    saveAs: "Guardar Como...",
    export: "Exportar como",
    closeTab: "Cerrar Pestaña",
    clearCanvas: "Limpiar Lienzo",
    clearCanvasConfirm: "¿Estás seguro de que deseas borrar todas las líneas y etiquetas? Esta acción se puede deshacer.",
    edit: "Editar",
    rename: "Renombrar",
    undo: "Deshacer",
    redo: "Rehacer",
    view: "Ver",
    filter: "Filtro",
    showShadows: "Mostrar Sombras/Brillo",
    glowProps: "Propiedades de Brillo",
    showGrid: "Mostrar Cuadrícula",
    showMetrics: "Mostrar Medidas",
    showDistAngle: "Mostrar Dist/Ángulo",
    image: "Imagen",
    importImg: "Importar Referencia...",
    imgProps: "Propiedades de Referencia",
    removeImg: "Eliminar Referencia",
    help: "Ayuda",
    tools: "Herramientas",
    gridConfig: "Config. cuadrícula",
    wallSize: "Tamaño de pared",
    tapeWidth: "Ancho de cinta",
    spokes: "Líneas radiales",
    circles: "Círculos concéntricos",
    symmetry: "Simetría",
    repeats: "Repeticiones",
    mirror: "Modo espejo",
    appearance: "Apariencia",
    wallColor: "Pared",
    tapeColor: "Cinta",
    gridColor: "Guía",
    manifest: "Manifiesto de Construcción",
    step1: "1. Configuración Cuadrícula",
    step2: "2. Círculos Concéntricos",
    step3: "3. Instrucciones de Encintado",
    connect: "Conectar",
    to: "a",
    center: "Centro",
    circle: "Círculo",
    offset: "desplazado",
    cw: "Horario",
    ccw: "Antihorario",
    spoke: "radio",
    spokes_pl: "radios",
    noLines: "No hay líneas dibujadas aún.",
    execSteps: "Ejecute los siguientes pasos:",
    markCenter: "Marcar centro absoluto.",
    drawSpokes: "Dibujar",
    radLines: "líneas radiales",
    every: "una cada",
    unsavedWarning: "Tienes cambios sin guardar. ¿Qué deseas hacer?",
    unsavedChangesWarning: "Tienes cambios sin guardar. ¿Estás seguro de que deseas salir?",
    untitled: "Sin Título",
    lineTool: "Línea Nodo-Nodo",
    moveTool: "Mover Nodo",
    measureTool: "Distancia de Nodo",
    deleteTool: "Eliminar Nodo",
    saveChanges: "¿Deseas guardar los cambios en",
    discard: "Descartar",
    cancel: "Cancelar",
    reset: "Restablecer",
    opacity: "Opacidad",
    scale: "Escala",
    rotation: "Rotación",
    xOffset: "Desplazamiento Horizontal (eje X)",
    yOffset: "Desplazamiento Vertical (eje Y)"
  }
};