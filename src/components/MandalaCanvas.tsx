
import React, { useMemo, useState, useRef, useEffect } from 'react';
import { MandalaConfig, ViewMode, ReferenceImageConfig, GridPoint, Segment, CIRCLE_COLORS, DrawingTool, MeasurementPoint } from '../types';

interface MandalaCanvasProps {
  config: MandalaConfig;
  viewMode: ViewMode;
  drawingTool: DrawingTool;
  referenceImage: ReferenceImageConfig;
  onAddSegment: (seg: Segment) => void;
  onAddMeasurementPoint: (gp: GridPoint) => void;
  onMoveNode: (from: GridPoint, to: GridPoint) => void;
  onDeleteNode: (target: GridPoint) => void;
  onChange: (newConfig: MandalaConfig) => void;
  showColorCoding: boolean;
  t: any;
  currentSymmetry: number;
  showMeasurements: boolean;
  svgRef: React.RefObject<SVGSVGElement | null>;
  zoom: number;
  showShadows?: boolean;
}

const MandalaCanvas: React.FC<MandalaCanvasProps> = ({
  config,
  viewMode,
  drawingTool,
  referenceImage,
  onAddSegment,
  onAddMeasurementPoint,
  onMoveNode,
  onDeleteNode,
  onChange,
  showColorCoding,
  currentSymmetry,
  showMeasurements,
  svgRef,
  zoom,
  t
}) => {
  const { wallDiameterCm, tapeWidthMm, divisions, radii, segments, tapeColor, unit, measurementPoints, showGrid } = config;

  // Line Tool State
  const [activePoint, setActivePoint] = useState<GridPoint | null>(null);
  const [hoverPoint, setHoverPoint] = useState<GridPoint | null>(null);

  // Move Tool State
  const [dragStartPoint, setDragStartPoint] = useState<GridPoint | null>(null);

  // Container Ref for Scrolling
  const containerRef = useRef<HTMLDivElement>(null);

  // Render constants
  const CANVAS_SIZE = 1000;
  const CENTER = CANVAS_SIZE / 2;
  const MAX_RADIUS = (CANVAS_SIZE / 2) * 0.95;

  // Helpers
  const toPx = (normalizedR: number) => normalizedR * MAX_RADIUS;

  const getAngle = (index: number) => (index * 360) / divisions;

  const p2c = (rPx: number, angleDeg: number) => {
    // Standard geometry: 0° at right (3 o'clock), going counter-clockwise
    const angleRad = -angleDeg * (Math.PI / 180);
    return {
      x: CENTER + rPx * Math.cos(angleRad),
      y: CENTER + rPx * Math.sin(angleRad),
    };
  };

  // Keyboard Scrolling Effect
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!containerRef.current) return;
      if (!e.ctrlKey) return;

      const SCROLL_SPEED = 20;
      switch (e.key) {
        case 'ArrowUp':
          containerRef.current.scrollBy(0, -SCROLL_SPEED);
          e.preventDefault();
          break;
        case 'ArrowDown':
          containerRef.current.scrollBy(0, SCROLL_SPEED);
          e.preventDefault();
          break;
        case 'ArrowLeft':
          containerRef.current.scrollBy(-SCROLL_SPEED, 0);
          e.preventDefault();
          break;
        case 'ArrowRight':
          containerRef.current.scrollBy(SCROLL_SPEED, 0);
          e.preventDefault();
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Calculate Radius Ranks (Smallest = 1, Largest = N)
  const radiusRanks = useMemo(() => {
    const indexed = radii.map((r, i) => ({ r, i }));
    indexed.sort((a, b) => a.r - b.r);
    const ranks = new Array(radii.length).fill(0);
    indexed.forEach((item, rankIndex) => {
      ranks[item.i] = rankIndex + 1;
    });
    return ranks;
  }, [radii]);

  // Convert GridPoint to Screen Coordinates
  const getCoords = (gp: GridPoint) => {
    if (gp.rIndex === -1) return { x: CENTER, y: CENTER };
    const rVal = radii[gp.rIndex] || 0;
    const angle = getAngle(gp.angleIndex);
    return p2c(toPx(rVal), angle);
  };

  // Convert Screen/Mouse coordinates to SVG User Units (0-1000)
  const getMousePosInSvg = (e: React.MouseEvent | React.TouchEvent): { x: number; y: number } | null => {
    if (!svgRef.current) return null;
    const rect = svgRef.current.getBoundingClientRect();

    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    const x = (clientX - rect.left) * (CANVAS_SIZE / rect.width);
    const y = (clientY - rect.top) * (CANVAS_SIZE / rect.height);

    return { x, y };
  };

  // Calculate stroke
  const scaleFactor = (MAX_RADIUS * 2) / (wallDiameterCm * 10);
  const strokeWidthPx = tapeWidthMm * scaleFactor;

  // --- HANDLERS: NODE INTERACTION ---
  const handleNodeMouseDown = (gp: GridPoint) => {
    if (viewMode === ViewMode.REALISTIC) return;

    if (drawingTool === DrawingTool.LINE) {
      if (!activePoint) {
        setActivePoint(gp);
      } else {
        // Finish Line
        const newSeg: Segment = {
          start: activePoint,
          end: gp,
          id: Math.random().toString(36).substr(2, 9),
          repeats: currentSymmetry
        };
        onAddSegment(newSeg);
        setActivePoint(null);
      }
    } else if (drawingTool === DrawingTool.MOVE) {
      setDragStartPoint(gp);
    } else if (drawingTool === DrawingTool.MEASURE) {
      // Toggle: if marker exists at this point, remove it; otherwise add it
      const existingMarker = measurementPoints.find(
        mp => mp.gridPoint.rIndex === gp.rIndex && mp.gridPoint.angleIndex === gp.angleIndex
      );
      if (existingMarker) {
        // Remove existing marker
        const newPoints = measurementPoints.filter(
          mp => !(mp.gridPoint.rIndex === gp.rIndex && mp.gridPoint.angleIndex === gp.angleIndex)
        );
        const newConfig = { ...config, measurementPoints: newPoints };
        onChange(newConfig);
      } else {
        // Add new marker
        onAddMeasurementPoint(gp);
      }
    } else if (drawingTool === DrawingTool.DELETE) {
      onDeleteNode(gp);
    }
  };

  const handleNodeMouseUp = (gp: GridPoint) => {
    if (viewMode === ViewMode.REALISTIC) return;

    if (drawingTool === DrawingTool.MOVE && dragStartPoint) {
      if (dragStartPoint.rIndex !== gp.rIndex || dragStartPoint.angleIndex !== gp.angleIndex) {
        onMoveNode(dragStartPoint, gp);
      }
      setDragStartPoint(null);
    }
  };

  // --- HANDLERS: GLOBAL EVENTS ---
  const handleSvgMouseUp = () => {
    if (drawingTool === DrawingTool.MOVE) {
      setDragStartPoint(null);
    }
  };

  // --- RENDERING ---

  const isRealistic = viewMode === ViewMode.REALISTIC;
  const finalTapeColor = tapeColor;

  // Memoize set of points that are part of an existing segment
  const connectedNodeKeys = useMemo(() => {
    const keys = new Set<string>();
    segments.forEach(s => {
      keys.add(`${s.start.rIndex}:${s.start.angleIndex}`);
      keys.add(`${s.end.rIndex}:${s.end.angleIndex}`);
    });
    return keys;
  }, [segments]);

  // Generate Interaction Nodes (Intersections)
  const interactionNodes = useMemo(() => {
    if (viewMode === ViewMode.REALISTIC) return null;

    const nodes = [];
    nodes.push({ rIndex: -1, angleIndex: 0 }); // Center

    for (let r = 0; r < radii.length; r++) {
      for (let a = 0; a < divisions; a++) {
        nodes.push({ rIndex: r, angleIndex: a });
      }
    }

    return nodes.map((gp, i) => {
      const { x, y } = getCoords(gp);
      const isStart = activePoint && activePoint.rIndex === gp.rIndex && activePoint.angleIndex === gp.angleIndex;
      const isDragStart = dragStartPoint && dragStartPoint.rIndex === gp.rIndex && dragStartPoint.angleIndex === gp.angleIndex;
      const isHover = hoverPoint && hoverPoint.rIndex === gp.rIndex && hoverPoint.angleIndex === gp.angleIndex;
      const isConnected = connectedNodeKeys.has(`${gp.rIndex}:${gp.angleIndex}`);

      let fillColor = "transparent";
      let strokeColor = "transparent";
      let radius = 4;

      if (drawingTool === DrawingTool.LINE) {
        if (isStart) { fillColor = "#10b981"; strokeColor = "#fff"; radius = 6; }
        else if (isHover) { fillColor = "#34d399"; radius = 5; }
      } else if (drawingTool === DrawingTool.MOVE) {
        if (isDragStart) { fillColor = "#fbbf24"; strokeColor = "#fff"; radius = 7; }
        else if (isHover) { fillColor = "#fcd34d"; radius = 6; }
        else if (isConnected) { fillColor = "#3b82f6"; strokeColor = "white"; radius = 5; }
      } else if (drawingTool === DrawingTool.DELETE) {
        if (isHover && isConnected) { fillColor = "#ef4444"; strokeColor = "white"; radius = 7; }
        else if (isConnected) { fillColor = "#fca5a5"; strokeColor = "#fee2e2"; radius = 5; }
      }

      return (
        <g key={`node-group-${i}`}>
          <circle
            cx={x} cy={y}
            r={radius}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={1}
            className={`${drawingTool === DrawingTool.MOVE && isConnected ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'} transition-all duration-200`}
            style={{ pointerEvents: 'all' }}
            onMouseEnter={() => setHoverPoint(gp)}
            onMouseLeave={() => setHoverPoint(null)}
            onMouseDown={(e) => {
              e.stopPropagation();
              handleNodeMouseDown(gp);
            }}
            onMouseUp={(e) => {
              e.stopPropagation();
              handleNodeMouseUp(gp);
            }}
          />
        </g>
      );
    });
  }, [radii, divisions, activePoint, dragStartPoint, hoverPoint, viewMode, drawingTool, connectedNodeKeys, wallDiameterCm, unit, config]);

  /**
   * ADVANCED PATH GENERATION
   * Groups connected segments into single <path> elements to ensure Miter Joins (sharp corners) work.
   */
  const segmentPaths = useMemo(() => {
    // 1. Group segments by Repeats count (symmetries)
    const groups: { [repeats: number]: Segment[] } = {};
    segments.forEach(seg => {
      if (!groups[seg.repeats]) groups[seg.repeats] = [];
      groups[seg.repeats].push(seg);
    });

    const renderedGroups = [];

    // 2. Process each symmetry group
    for (const [repeatsStr, segs] of Object.entries(groups)) {
      const repeats = parseInt(repeatsStr);
      const rotationStep = 360 / repeats;

      const pointToCoord = new Map<string, { x: number, y: number }>();
      const getKey = (gp: GridPoint) => `${gp.rIndex}:${gp.angleIndex}`;

      segs.forEach(seg => {
        const k1 = getKey(seg.start);
        const k2 = getKey(seg.end);

        // Store base coordinates (rotation 0)
        const r1 = seg.start.rIndex === -1 ? 0 : radii[seg.start.rIndex];
        const a1 = seg.start.rIndex === -1 ? 0 : getAngle(seg.start.angleIndex);
        pointToCoord.set(k1, p2c(toPx(r1), a1));

        const r2 = seg.end.rIndex === -1 ? 0 : radii[seg.end.rIndex];
        const a2 = seg.end.rIndex === -1 ? 0 : getAngle(seg.end.angleIndex);
        pointToCoord.set(k2, p2c(toPx(r2), a2));
      });

      // Combine all segments of this symmetry group into one massive path description
      let combinedD = segs.map(seg => {
        const k1 = getKey(seg.start);
        const k2 = getKey(seg.end);
        const p1 = pointToCoord.get(k1)!;
        const p2 = pointToCoord.get(k2)!;
        return `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;
      }).join(" ");

      // Create the rotated copies
      const copies = [];
      for (let i = 0; i < repeats; i++) {
        const rot = i * rotationStep;
        copies.push(
          <path
            key={`group-${repeats}-${i}`}
            d={combinedD}
            transform={`rotate(${rot}, ${CENTER}, ${CENTER})`}
            fill="none"
            stroke={finalTapeColor}
            strokeOpacity={isRealistic ? 0.9 : 1}
            strokeWidth={strokeWidthPx}
            strokeLinecap="round" // Round caps
            strokeLinejoin="miter" // Sharp joins
            strokeMiterlimit="4"
            className="pointer-events-none"
          />
        );
      }
      renderedGroups.push(<g key={`grp-${repeats}`}>{copies}</g>);
    }

    return renderedGroups;
  }, [segments, divisions, radii, strokeWidthPx, isRealistic, finalTapeColor, CENTER]);

  // Generate Temporary Line
  const tempLine = useMemo(() => {
    if (drawingTool === DrawingTool.LINE && activePoint && hoverPoint) {
      const p1 = getCoords(activePoint);
      const p2 = getCoords(hoverPoint);
      return (
        <line
          x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
          stroke="#10b981" strokeWidth="2" strokeDasharray="5 5"
          className="animate-pulse pointer-events-none"
        />
      );
    }

    if (drawingTool === DrawingTool.MOVE && dragStartPoint && hoverPoint) {
      const p1 = getCoords(dragStartPoint);
      const p2 = getCoords(hoverPoint);
      return (
        <line
          x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
          stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 2"
          className="pointer-events-none"
        />
      );
    }
    return null;
  }, [activePoint, hoverPoint, dragStartPoint, drawingTool]);


  // Blueprint Guides
  const guides = (
    <g className="pointer-events-none">
      {/* Radial Lines (Spokes) */}
      {Array.from({ length: divisions }).map((_, i) => {
        const deg = getAngle(i);
        const p = p2c(MAX_RADIUS, deg);
        const labelP = p2c(MAX_RADIUS + 20, deg);

        const isHorizontal = Math.abs(deg % 180) < 0.1;
        const isVertical = Math.abs(deg % 180 - 90) < 0.1;
        const isMainAxis = isHorizontal || isVertical;

        const colorIndex = divisions % 2 === 0 ? i % (divisions / 2) : i;

        let spokeColor;
        let spokeWidth;
        let spokeOpacity;

        if (isMainAxis) {
          spokeColor = '#000000';
          spokeWidth = '2';
          spokeOpacity = '1';
        } else {
          spokeColor = config.gridColor || '#ef4444'; // Use gridColor selector
          spokeWidth = "1";
          spokeOpacity = "0.4";
        }

        return (
          <g key={`rad-${i}`}>
            <line
              x1={CENTER} y1={CENTER} x2={p.x} y2={p.y}
              stroke={spokeColor}
              strokeWidth={spokeWidth}
              opacity={spokeOpacity}
            />
            {/* Spoke Index Label */}
            {showMeasurements && (
              <text
                x={labelP.x} y={labelP.y}
                fill={spokeColor}
                fontSize="10"
                fontFamily="monospace"
                textAnchor="middle"
                alignmentBaseline="middle"
                fontWeight="bold"
                opacity={0.8}
              >
                {i}
              </text>
            )}
          </g>
        )
      })}

      {/* Concentric Circles */}
      {radii.map((r, i) => (
        <circle
          key={`circ-${i}`}
          cx={CENTER} cy={CENTER} r={toPx(r)}
          fill="none"
          stroke={showColorCoding ? CIRCLE_COLORS[i % CIRCLE_COLORS.length] : (config.gridColor || '#ef4444')}
          strokeWidth="1.5"
          opacity={showColorCoding ? 0.6 : 0.2}
        />
      ))}
    </g>
  );

  // Measurement Labels
  const measurements = useMemo(() => {
    if (!showMeasurements) return null;
    const maxRadiusCm = wallDiameterCm / 2;

    return (
      <g className="pointer-events-none select-none">
        {radii.map((r, i) => {
          const px = toPx(r);
          const radiusCm = r * maxRadiusCm;
          const displayValue = unit === 'cm' ? radiusCm : radiusCm / 2.54;
          const displayUnit = unit === 'cm' ? 'cm' : '"';
          const formattedValue = unit === 'cm' ? displayValue.toFixed(1) : displayValue.toFixed(2);
          const color = showColorCoding ? CIRCLE_COLORS[i % CIRCLE_COLORS.length] : (isRealistic ? "#fff" : "#000");
          const rank = radiusRanks[i];

          return (
            <g key={`measure-${i}`}>
              <rect
                x={CENTER - 50} y={CENTER - px - 4.5} width={100} height={10}
                fill={isRealistic ? "rgba(0,0,0,0.8)" : "rgba(255,255,255,0.9)"} rx={3}
              />
              <text
                x={CENTER} y={CENTER - px} dy={1}
                textAnchor="middle" alignmentBaseline="middle"
                fontSize={10} fontFamily="monospace"
                fill={color} fontWeight="bold"
              >
                C{rank}: {formattedValue}{displayUnit}
              </text>
            </g>
          );
        })}
      </g>
    );
  }, [radii, showMeasurements, wallDiameterCm, unit, isRealistic, showColorCoding, radiusRanks]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-auto grid place-items-center select-none"
      style={{ backgroundColor: isRealistic ? 'black' : config.backgroundColor }}
    >

      <svg
        ref={svgRef as any}
        viewBox="-50 -50 1100 1100"
        style={{ width: `${1000 * zoom}px`, height: `${1000 * zoom}px` }}
        className={`bg-transparent z-10 ${isRealistic ? 'text-white' : 'text-black'} touch-none shrink-0`}
        xmlns="http://www.w3.org/2000/svg"
        onMouseUp={handleSvgMouseUp}
        onMouseLeave={handleSvgMouseUp}
        onTouchEnd={handleSvgMouseUp}
      >
        <defs>

        </defs>

        <rect
          x="-50" y="-50" width="1100" height="1100"
          fill={config.backgroundColor}
          fillOpacity={1}
        />

        {referenceImage.url && (
          <image
            href={referenceImage.url}
            x="0" y="0" width="1000" height="1000"
            preserveAspectRatio="xMidYMid meet"
            opacity={referenceImage.opacity}
            transform={`
                    translate(${referenceImage.x}, ${referenceImage.y}) 
                    rotate(${referenceImage.rotation}, 500, 500) 
                    translate(500, 500) scale(${referenceImage.scale}) translate(-500, -500)
                `}
            className="pointer-events-none"
          />
        )}

        {!isRealistic && showGrid && guides}

        <g>
          {segmentPaths}
        </g>

        {measurements}

        {/* Measurement Points */}
        {!isRealistic && config.showDistAngle && measurementPoints && measurementPoints.map((mp) => {
          // Render measurement point ONLY for the primary node (not all clones)
          let x, y;
          if (mp.gridPoint.rIndex === -1) {
            x = CENTER;
            y = CENTER;
          } else {
            const rVal = radii[mp.gridPoint.rIndex] || 0;
            const gpAngle = getAngle(mp.gridPoint.angleIndex);
            const pos = p2c(toPx(rVal), gpAngle);
            x = pos.x;
            y = pos.y;
          }

          // Calculate distance and angle
          let dist = 0;
          if (mp.gridPoint.rIndex !== -1) {
            const rVal = radii[mp.gridPoint.rIndex];
            const realRadiusCm = (wallDiameterCm / 2) * rVal;
            dist = unit === 'in' ? realRadiusCm / 2.54 : realRadiusCm;
          }
          const angle = mp.gridPoint.rIndex === -1 ? 0 : getAngle(mp.gridPoint.angleIndex);
          const distStr = Number(dist.toFixed(2)) + (unit === 'in' ? '"' : ' cm');
          const angleStr = Number(angle.toFixed(2)) + '°';

          const scale = config.labelScale || 1;

          // Dynamic offset: only shift left if label would overflow
          const labelWidth = 84;
          const baseXOffset = 1;

          // Check if label would overflow right edge (viewBox ends at ~1050)
          const labelRightEdge = x + baseXOffset + (labelWidth * scale);
          const wouldOverflow = labelRightEdge > 1040;

          // If overflowing, shift left proportionally to scale
          const dynamicXOffset = wouldOverflow
            ? baseXOffset - (labelWidth / 2) * (scale - 1)
            : baseXOffset;

          const measureColor = config.measurementColor || '#a855f7';

          // Calculate text color for maximum contrast (binary: white or black)
          const getTextColor = (bgColor: string): string => {
            // Convert hex to RGB
            const hex = bgColor.replace('#', '');
            const r = parseInt(hex.substr(0, 2), 16) / 255;
            const g = parseInt(hex.substr(2, 2), 16) / 255;
            const b = parseInt(hex.substr(4, 2), 16) / 255;

            // Calculate relative luminance (WCAG formula)
            const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;

            // Use pure white or black for maximum contrast
            // Threshold at 0.5 works well for most colors
            return luminance > 0.5 ? '#000000' : '#ffffff';
          };

          const textColor = getTextColor(measureColor);

          return (
            <g key={mp.id} className="pointer-events-none">
              <circle cx={x} cy={y} r={4} fill={measureColor} stroke="white" strokeWidth={1} opacity={0.9} />
              <g transform={`translate(${x}, ${y}) scale(${scale}) translate(${-x}, ${-y})`}>
                <rect x={x + dynamicXOffset} y={y - 16.3} width="84" height="12" rx="4" fill={measureColor} fillOpacity={0.9} />
                <text x={x + dynamicXOffset + 42} y={y - 10} textAnchor="middle" alignmentBaseline="middle" fill={textColor} fontSize="10" fontFamily="monospace" fontWeight="bold">
                  ({distStr}, {angleStr})
                </text>
              </g>
            </g>
          );
        })}

        {!isRealistic && interactionNodes}
        {!isRealistic && tempLine}

      </svg>


    </div>
  );
};

export default MandalaCanvas;