"use client";

import { useState, useRef, useCallback, useEffect } from "react";

interface Dot {
  id: string;
  x: number; // percentage of image width
  y: number; // percentage of image height
}

const MIN_RADIUS = 4;
const MAX_RADIUS = 40;

export default function EggCounter() {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [dots, setDots] = useState<Dot[]>([]);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [dotRadius, setDotRadius] = useState(12);
  const [dotColor, setDotColor] = useState("#ff3c3c");
  const panStart = useRef({ mx: 0, my: 0, px: 0, py: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset pan/zoom when image changes
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setDots([]);
  }, [imageSrc]);

  // Arrow key panning
  useEffect(() => {
    if (!imageSrc) return;
    const STEP = 40;
    const onKeyDown = (e: KeyboardEvent) => {
      const map: Record<string, [number, number]> = {
        ArrowUp:    [0,  STEP],
        ArrowDown:  [0, -STEP],
        ArrowLeft:  [ STEP, 0],
        ArrowRight: [-STEP, 0],
      };
      if (!map[e.key]) return;
      e.preventDefault();
      const [dx, dy] = map[e.key];
      setPan((p) => ({ x: p.x + dx, y: p.y + dy }));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [imageSrc]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setImageSrc(url);
  };

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setZoom((z) => Math.min(8, Math.max(0.5, z - e.deltaY * 0.001)));
  }, []);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 1 && e.button !== 2) return; // only middle/right drag
      e.preventDefault();
      setIsPanning(true);
      panStart.current = { mx: e.clientX, my: e.clientY, px: pan.x, py: pan.y };
    },
    [pan]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isPanning) return;
      setPan({
        x: panStart.current.px + e.clientX - panStart.current.mx,
        y: panStart.current.py + e.clientY - panStart.current.my,
      });
    },
    [isPanning]
  );

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  // Touch panning

  const handleImageClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!imgRef.current) return;
      const rect = imgRef.current.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

      // Convert to percentage of the rendered image
      const pctX = (clickX / rect.width) * 100;
      const pctY = (clickY / rect.height) * 100;

      // Dot hit radius as percentage (slightly larger than visual radius)
      const hitPctX = ((dotRadius + 4) / rect.width) * 100;
      const hitPctY = ((dotRadius + 4) / rect.height) * 100;

      // Check if clicking an existing dot
      const hitIdx = dots.findIndex(
        (d) =>
          Math.abs(d.x - pctX) < hitPctX &&
          Math.abs(d.y - pctY) < hitPctY
      );

      if (hitIdx !== -1) {
        setDots((prev) => prev.filter((_, i) => i !== hitIdx));
      } else {
        setDots((prev) => [
          ...prev,
          { id: crypto.randomUUID(), x: pctX, y: pctY },
        ]);
      }
    },
    [dots, dotRadius]
  );

  const handleReset = () => {
    setDots([]);
  };

  const handleClearImage = () => {
    setImageSrc(null);
    setDots([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-white select-none">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 bg-gray-900 border-b border-gray-700 shrink-0">
        <h1 className="text-xl font-bold tracking-wide text-yellow-400">🥚 Egg Counter</h1>

        <div className="flex items-center gap-4">
          {/* Count badge */}
          <div className="flex items-center gap-2 bg-yellow-500 text-gray-950 font-bold px-4 py-1.5 rounded-full text-lg shadow">
            <span>Count:</span>
            <span className="text-2xl tabular-nums">{dots.length}</span>
          </div>

          {imageSrc && (
            <>
              {/* Zoom controls */}
              <div className="flex items-center gap-1 bg-gray-800 rounded-lg px-2 py-1">
                <button
                  onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                  className="w-7 h-7 flex items-center justify-center rounded hover:bg-gray-700 text-lg font-bold"
                  title="Zoom out"
                >
                  −
                </button>
                <span className="w-14 text-center text-sm tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  onClick={() => setZoom((z) => Math.min(8, z + 0.25))}
                  className="w-7 h-7 flex items-center justify-center rounded hover:bg-gray-700 text-lg font-bold"
                  title="Zoom in"
                >
                  +
                </button>
                <button
                  onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
                  className="ml-1 text-xs text-gray-400 hover:text-white px-1"
                  title="Reset zoom"
                >
                  Reset
                </button>
              </div>

              {/* Dot color picker */}
              <div className="flex items-center gap-2 bg-gray-800 rounded-lg px-3 py-1">
                <span className="text-xs text-gray-400 whitespace-nowrap">Dot color</span>
                <input
                  type="color"
                  value={dotColor}
                  onChange={(e) => setDotColor(e.target.value)}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                  title="Pick dot color"
                />
              </div>

              {/* Dot size slider */}
              <div className="flex items-center gap-2 bg-gray-800 rounded-lg px-3 py-1">
                <span className="text-xs text-gray-400 whitespace-nowrap">Dot size</span>
                <input
                  type="range"
                  min={MIN_RADIUS}
                  max={MAX_RADIUS}
                  value={dotRadius}
                  onChange={(e) => setDotRadius(Number(e.target.value))}
                  className="w-24 accent-yellow-400"
                />
                <span className="text-xs tabular-nums w-6 text-center">{dotRadius}</span>
              </div>

              <button
                onClick={handleReset}
                className="px-3 py-1.5 bg-red-700 hover:bg-red-600 rounded-lg text-sm font-medium"
              >
                Clear dots
              </button>

              <button
                onClick={handleClearImage}
                className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm font-medium"
              >
                New image
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main area */}
      <main className="flex-1 overflow-hidden relative" ref={containerRef}>
        {!imageSrc ? (
          /* Upload zone */
          <div className="flex items-center justify-center h-full">
            <label className="flex flex-col items-center gap-4 cursor-pointer group">
              <div className="w-48 h-48 rounded-2xl border-4 border-dashed border-gray-600 group-hover:border-yellow-400 flex items-center justify-center transition-colors">
                <span className="text-6xl">📁</span>
              </div>
              <span className="text-gray-400 group-hover:text-yellow-400 text-lg font-medium transition-colors">
                Click to upload image
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>
          </div>
        ) : (
          /* Image canvas */
          <div
            className="w-full h-full overflow-hidden cursor-crosshair"
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onContextMenu={(e) => e.preventDefault()}
            onClick={handleImageClick}
          >
            <div
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: "center center",
                width: "100%",
                height: "100%",
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={imgRef}
                src={imageSrc}
                alt="Egg image"
                style={{
                  maxWidth: "100%",
                  maxHeight: "100%",
                  display: "block",
                  userSelect: "none",
                  pointerEvents: "none",
                }}
                draggable={false}
              />

              {/* Dots overlay — same size/position as img */}
              <svg
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: "100%",
                  pointerEvents: "none",
                  overflow: "visible",
                }}
              >
                {dots.map((dot, idx) => {
                  if (!imgRef.current) return null;
                  // Use pre-transform (offset) values — the SVG is inside the
                  // transformed div, so its coordinate space is pre-transform.
                  // getBoundingClientRect() would return scaled viewport coords
                  // which shift with zoom; offsetWidth/Left are invariant to CSS transform.
                  const imgEl = imgRef.current;
                  const cx = imgEl.offsetLeft + (dot.x / 100) * imgEl.offsetWidth;
                  const cy = imgEl.offsetTop + (dot.y / 100) * imgEl.offsetHeight;
                  return (
                    <g key={dot.id}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={dotRadius / zoom}
                        fill={dotColor}
                        opacity={0.85}
                        stroke="white"
                        strokeWidth={2 / zoom}
                      />
                      <text
                        x={cx}
                        y={cy + 5 / zoom}
                        textAnchor="middle"
                        fontSize={10 / zoom}
                        fill="white"
                        fontWeight="bold"
                        style={{ userSelect: "none" }}
                      >
                        {idx + 1}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        )}
      </main>

      {/* Footer hint */}
      {imageSrc && (
        <footer className="shrink-0 text-center text-xs text-gray-500 py-2 bg-gray-900 border-t border-gray-800">
          Left-click to add dot · Click dot to remove · Scroll to zoom · Middle-click drag to pan · Arrow keys to move
        </footer>
      )}
    </div>
  );
}
