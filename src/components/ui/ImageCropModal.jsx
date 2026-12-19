import React, { useState, useRef, useEffect } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";

const VIEWPORT_SIZE = 280;
const OUTPUT_SIZE = 512;

const ImageCropModal = ({
    activeModal,
    imageSrc,
    onClose,
    onCrop,
    title = "Crop Profile Photo",
    circular = true,
}) => {
    const imgRef = useRef(null);
    const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
    const [zoom, setZoom] = useState(1);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [dragging, setDragging] = useState(false);
    const dragStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 });

    useEffect(() => {
        if (activeModal) {
            setZoom(1);
            setOffset({ x: 0, y: 0 });
        }
    }, [activeModal, imageSrc]);

    const getBaseScale = (natW, natH) => {
        if (!natW || !natH) return 1;
        return Math.max(VIEWPORT_SIZE / natW, VIEWPORT_SIZE / natH);
    };

    const clampOffset = (nextX, nextY, nextZoom, nat = naturalSize) => {
        if (!nat.width || !nat.height) return { x: 0, y: 0 };
        const scale = getBaseScale(nat.width, nat.height) * nextZoom;
        const scaledW = nat.width * scale;
        const scaledH = nat.height * scale;
        const maxX = Math.max(0, (scaledW - VIEWPORT_SIZE) / 2);
        const maxY = Math.max(0, (scaledH - VIEWPORT_SIZE) / 2);
        return {
            x: Math.min(maxX, Math.max(-maxX, nextX)),
            y: Math.min(maxY, Math.max(-maxY, nextY)),
        };
    };

    const handleImageLoad = (e) => {
        const nat = { width: e.target.naturalWidth, height: e.target.naturalHeight };
        setNaturalSize(nat);
        setZoom(1);
        setOffset({ x: 0, y: 0 });
    };

    const handlePointerDown = (e) => {
        e.preventDefault();
        setDragging(true);
        dragStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            ox: offset.x,
            oy: offset.y,
        };
        e.currentTarget.setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e) => {
        if (!dragging) return;
        const dx = e.clientX - dragStartRef.current.x;
        const dy = e.clientY - dragStartRef.current.y;
        setOffset(clampOffset(dragStartRef.current.ox + dx, dragStartRef.current.oy + dy, zoom));
    };

    const handlePointerUp = () => {
        setDragging(false);
    };

    const handleZoomChange = (nextZoom) => {
        const clamped = Math.min(3, Math.max(1, Number(nextZoom)));
        setZoom(clamped);
        setOffset((prev) => clampOffset(prev.x, prev.y, clamped));
    };

    const handleWheel = (e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.1 : -0.1;
        handleZoomChange(zoom + delta);
    };

    const handleReset = () => {
        setZoom(1);
        setOffset({ x: 0, y: 0 });
    };

    const handleApply = () => {
        const img = imgRef.current;
        if (!img || !naturalSize.width || !naturalSize.height) return;

        const canvas = document.createElement("canvas");
        canvas.width = OUTPUT_SIZE;
        canvas.height = OUTPUT_SIZE;
        const ctx = canvas.getContext("2d");

        const scale = getBaseScale(naturalSize.width, naturalSize.height) * zoom;
        const displayW = naturalSize.width * scale;
        const displayH = naturalSize.height * scale;

        const imgLeftInViewport = VIEWPORT_SIZE / 2 - displayW / 2 + offset.x;
        const imgTopInViewport = VIEWPORT_SIZE / 2 - displayH / 2 + offset.y;

        const ratio = OUTPUT_SIZE / VIEWPORT_SIZE;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
        ctx.drawImage(
            img,
            imgLeftInViewport * ratio,
            imgTopInViewport * ratio,
            displayW * ratio,
            displayH * ratio
        );

        const croppedDataUrl = canvas.toDataURL("image/jpeg", 0.92);
        onCrop?.(croppedDataUrl);
    };

    const scale = getBaseScale(naturalSize.width, naturalSize.height) * zoom;
    const imgWidth = naturalSize.width ? naturalSize.width * scale : "auto";
    const imgHeight = naturalSize.height ? naturalSize.height * scale : "auto";

    return (
        <Modal
            activeModal={activeModal}
            onClose={onClose}
            title={title}
            className="max-w-md"
        >
            <div className="space-y-5">
                <p className="text-xs text-slate-500 dark:text-slate-400 text-center mb-0">
                    Drag to reposition and scroll or slide to zoom.
                </p>

                <div className="flex justify-center">
                    <div
                        className="relative overflow-hidden bg-slate-900 select-none touch-none rounded-2xl border border-slate-200 dark:border-slate-700"
                        style={{
                            width: VIEWPORT_SIZE,
                            height: VIEWPORT_SIZE,
                            cursor: dragging ? "grabbing" : "grab",
                        }}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                        onWheel={handleWheel}
                    >
                        {imageSrc && (
                            <img
                                ref={imgRef}
                                src={imageSrc}
                                alt="Crop preview"
                                onLoad={handleImageLoad}
                                draggable={false}
                                className="absolute max-w-none pointer-events-none select-none"
                                style={{
                                    width: imgWidth,
                                    height: imgHeight,
                                    left: "50%",
                                    top: "50%",
                                    transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                                }}
                            />
                        )}

                        {/* Crop guide overlay (SVG mask so it is unaffected by global box-shadow reset) */}
                        <svg
                            viewBox={`0 0 ${VIEWPORT_SIZE} ${VIEWPORT_SIZE}`}
                            className="absolute inset-0 w-full h-full pointer-events-none"
                            aria-hidden="true"
                        >
                            <defs>
                                <mask id="edunex-crop-mask">
                                    <rect width={VIEWPORT_SIZE} height={VIEWPORT_SIZE} fill="#ffffff" />
                                    {circular ? (
                                        <circle
                                            cx={VIEWPORT_SIZE / 2}
                                            cy={VIEWPORT_SIZE / 2}
                                            r={VIEWPORT_SIZE / 2 - 2}
                                            fill="#000000"
                                        />
                                    ) : (
                                        <rect x="2" y="2" width={VIEWPORT_SIZE - 4} height={VIEWPORT_SIZE - 4} fill="#000000" />
                                    )}
                                </mask>
                            </defs>
                            <rect
                                width={VIEWPORT_SIZE}
                                height={VIEWPORT_SIZE}
                                fill="rgba(15, 23, 42, 0.55)"
                                mask="url(#edunex-crop-mask)"
                            />
                            {circular ? (
                                <circle
                                    cx={VIEWPORT_SIZE / 2}
                                    cy={VIEWPORT_SIZE / 2}
                                    r={VIEWPORT_SIZE / 2 - 2}
                                    fill="none"
                                    stroke="rgba(255,255,255,0.9)"
                                    strokeWidth="2"
                                />
                            ) : (
                                <rect
                                    x="2"
                                    y="2"
                                    width={VIEWPORT_SIZE - 4}
                                    height={VIEWPORT_SIZE - 4}
                                    fill="none"
                                    stroke="rgba(255,255,255,0.9)"
                                    strokeWidth="2"
                                />
                            )}
                        </svg>
                    </div>
                </div>

                {/* Zoom Control */}
                <div className="flex items-center gap-3 px-2">
                    <Icon icon="ph:magnifying-glass-minus" className="w-5 h-5 text-slate-500 shrink-0" />
                    <input
                        type="range"
                        min={1}
                        max={3}
                        step={0.01}
                        value={zoom}
                        onChange={(e) => handleZoomChange(e.target.value)}
                        className="flex-1 accent-primary-600 cursor-pointer"
                        aria-label="Zoom"
                    />
                    <Icon icon="ph:magnifying-glass-plus" className="w-5 h-5 text-slate-500 shrink-0" />
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300 w-10 text-right tabular-nums">
                        {Math.round(zoom * 100)}%
                    </span>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                        type="button"
                        onClick={handleReset}
                        className="text-xs font-medium text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 transition-colors"
                    >
                        Reset
                    </button>
                    <div className="flex items-center gap-2.5">
                        <Button
                            text="Cancel"
                            className="btn-outline-secondary"
                            onClick={onClose}
                        />
                        <Button
                            text="Apply Crop"
                            icon="ph:crop-bold"
                            className="btn-primary"
                            onClick={handleApply}
                        />
                    </div>
                </div>
            </div>
        </Modal>
    );
};

export default ImageCropModal;
