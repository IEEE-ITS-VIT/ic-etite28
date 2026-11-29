"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { ZoomIn, ZoomOut, RotateCcw, Check, X, Move } from "lucide-react";

interface PhotoCropperModalProps {
  imageSrc: string;
  onCrop: (croppedB64: string) => void;
  onClose: () => void;
  title?: string;
  targetWidth?: number;
  targetHeight?: number;
}

export function PhotoCropperModal({
  imageSrc,
  onCrop,
  onClose,
  title = "Adjust, Zoom & Center Your Portrait Photo",
  targetWidth = 360,
  targetHeight = 480,
}: PhotoCropperModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imageObj, setImageObj] = useState<HTMLImageElement | null>(null);

  // Viewport dimensions on screen
  const viewWidth = 270;
  const viewHeight = 360; // 3:4 ratio

  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pinchDistRef = useRef<number | null>(null);

  // Load image
  useEffect(() => {
    if (!imageSrc) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      setImageObj(img);
      // Reset zoom and center
      setZoom(1);
      setPan({ x: 0, y: 0 });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  // Compute base cover scale
  const getBaseScale = useCallback(
    (img: HTMLImageElement) => {
      return Math.max(viewWidth / img.width, viewHeight / img.height);
    },
    [viewWidth, viewHeight]
  );

  // Draw on interactive viewport canvas
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageObj) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, viewWidth, viewHeight);

    // Background fill
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, viewWidth, viewHeight);

    const baseScale = getBaseScale(imageObj);
    const currentScale = baseScale * zoom;
    const drawW = imageObj.width * currentScale;
    const drawH = imageObj.height * currentScale;

    // Centered base position + user pan
    const drawX = (viewWidth - drawW) / 2 + pan.x;
    const drawY = (viewHeight - drawH) / 2 + pan.y;

    ctx.drawImage(imageObj, drawX, drawY, drawW, drawH);

    // Draw subtle portrait alignment guide (oval for head/face placement)
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);

    // Head oval guide
    ctx.beginPath();
    ctx.ellipse(viewWidth / 2, viewHeight * 0.44, viewWidth * 0.32, viewHeight * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Eye level horizontal guideline
    ctx.beginPath();
    ctx.moveTo(viewWidth * 0.28, viewHeight * 0.4);
    ctx.lineTo(viewWidth * 0.72, viewHeight * 0.4);
    ctx.stroke();

    ctx.restore();
  }, [imageObj, zoom, pan, viewWidth, viewHeight, getBaseScale]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Mouse event handlers for dragging
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    panStartRef.current = { ...pan };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: panStartRef.current.x + dx,
      y: panStartRef.current.y + dy,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch event handlers for mobile drag & pinch-to-zoom
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      dragStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      panStartRef.current = { ...pan };
      pinchDistRef.current = null;
    } else if (e.touches.length === 2) {
      setIsDragging(false);
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      pinchDistRef.current = dist;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 1 && isDragging) {
      const dx = e.touches[0].clientX - dragStartRef.current.x;
      const dy = e.touches[0].clientY - dragStartRef.current.y;
      setPan({
        x: panStartRef.current.x + dx,
        y: panStartRef.current.y + dy,
      });
    } else if (e.touches.length === 2 && pinchDistRef.current) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const ratio = dist / pinchDistRef.current;
      setZoom((prev) => Math.min(3.5, Math.max(1, prev * ratio)));
      pinchDistRef.current = dist;
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    pinchDistRef.current = null;
  };

  // Wheel zoom
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setZoom((prev) => Math.min(3.5, Math.max(1, prev + delta)));
  };

  // Reset adjustments
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Export cropped high-res image
  const handleApply = () => {
    if (!imageObj) return;

    const outCanvas = document.createElement("canvas");
    outCanvas.width = targetWidth;
    outCanvas.height = targetHeight;
    const outCtx = outCanvas.getContext("2d");
    if (!outCtx) return;

    // Fill white
    outCtx.fillStyle = "#ffffff";
    outCtx.fillRect(0, 0, targetWidth, targetHeight);

    const scaleFactor = targetWidth / viewWidth;
    const baseScale = Math.max(targetWidth / imageObj.width, targetHeight / imageObj.height);
    const currentScale = baseScale * zoom;
    const drawW = imageObj.width * currentScale;
    const drawH = imageObj.height * currentScale;

    const drawX = (targetWidth - drawW) / 2 + pan.x * scaleFactor;
    const drawY = (targetHeight - drawH) / 2 + pan.y * scaleFactor;

    outCtx.drawImage(imageObj, drawX, drawY, drawW, drawH);

    const compressed = outCanvas.toDataURL("image/jpeg", 0.9);
    onCrop(compressed);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 bg-slate-50">
          <div className="flex items-center gap-2">
            <Move className="h-4 w-4 text-brand-primary" />
            <h3 className="text-sm font-bold text-slate-800">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Instructions */}
        <div className="px-5 pt-3 text-xs text-slate-500">
          Drag to position your face inside the guide. Use the slider, buttons, or scroll wheel to zoom in or out.
        </div>

        {/* Viewport Canvas Frame */}
        <div className="flex flex-col items-center justify-center p-4">
          <div className="relative rounded-2xl overflow-hidden border-2 border-brand-primary shadow-lg bg-slate-900 cursor-grab active:cursor-grabbing select-none">
            <canvas
              ref={canvasRef}
              width={viewWidth}
              height={viewHeight}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onWheel={handleWheel}
              className="block"
              style={{ width: `${viewWidth}px`, height: `${viewHeight}px` }}
            />
            <div className="absolute bottom-2 left-2 right-2 flex justify-between items-center pointer-events-none text-[10px] font-semibold text-white/70 bg-black/40 backdrop-blur-sm px-2.5 py-1 rounded-full">
              <span>Passport 3:4 Crop</span>
              <span>{(zoom * 100).toFixed(0)}%</span>
            </div>
          </div>
        </div>

        {/* Controls Toolbar */}
        <div className="px-5 pb-4 space-y-3 bg-slate-50 border-t border-slate-100 pt-3">
          {/* Zoom Slider */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, z - 0.15))}
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              title="Zoom out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <input
              type="range"
              min="1"
              max="3"
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="flex-1 accent-brand-primary cursor-pointer h-1.5 bg-slate-200 rounded-lg"
            />
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3.5, z + 0.15))}
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              title="Zoom in"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              title="Reset position and zoom"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white shadow hover:bg-brand-primary/90 transition-all active:scale-95"
            >
              <Check className="h-3.5 w-3.5" />
              Apply &amp; Save Photo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
