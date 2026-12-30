/**
 * Pixel-exact ID Card canvas renderer.
 *
 * Instead of html2canvas (which re-implements CSS layout and shifts text
 * baselines / transforms), this reads the EXACT sub-pixel layout rectangles
 * computed by the browser (including exact multi-line text wrapping via the
 * DOM Range API) and paints every layer onto a high-DPI HTML5 Canvas.
 */

const imageCache = new Map();

const loadImage = (src) =>
    new Promise((resolve) => {
        if (!src) return resolve(null);
        const cached = imageCache.get(src);
        if (cached && cached.complete && cached.naturalWidth > 0) {
            return resolve(cached);
        }
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
            if (!src.startsWith("blob:")) {
                imageCache.set(src, img);
            }
            resolve(img);
        };
        img.onerror = () => resolve(null);
        img.src = src;
    });

const svgElementToImage = (svgEl) =>
    new Promise((resolve) => {
        if (!svgEl) return resolve(null);
        try {
            const clone = svgEl.cloneNode(true);
            const rect = svgEl.getBoundingClientRect();
            if (!clone.getAttribute("xmlns")) {
                clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
            }
            if (!clone.getAttribute("width")) clone.setAttribute("width", String(rect.width || 72));
            if (!clone.getAttribute("height")) clone.setAttribute("height", String(rect.height || 72));
            const xml = new XMLSerializer().serializeToString(clone);
            const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const img = new Image();
            img.onload = () => {
                URL.revokeObjectURL(url);
                resolve(img);
            };
            img.onerror = () => {
                URL.revokeObjectURL(url);
                resolve(null);
            };
            img.src = url;
        } catch {
            resolve(null);
        }
    });

const buildClipPath = (ctx, x, y, w, h, shape, radiusPx) => {
    ctx.beginPath();
    if (shape === "circle") {
        ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        ctx.closePath();
        return;
    }
    const r = shape === "square" ? 0 : Math.min(radiusPx || 0, w / 2, h / 2);
    if (r <= 0) {
        ctx.rect(x, y, w, h);
    } else if (typeof ctx.roundRect === "function") {
        ctx.roundRect(x, y, w, h, r);
    } else {
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
    }
    ctx.closePath();
};

const drawImageCover = (ctx, img, x, y, w, h) => {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const imgRatio = iw / ih;
    const boxRatio = w / h;
    let sx = 0;
    let sy = 0;
    let sw = iw;
    let sh = ih;
    if (imgRatio > boxRatio) {
        sw = ih * boxRatio;
        sx = (iw - sw) / 2;
    } else {
        sh = iw / boxRatio;
        sy = (ih - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
};

const applyTextTransform = (str, transform) => {
    if (transform === "uppercase") return str.toUpperCase();
    if (transform === "lowercase") return str.toLowerCase();
    if (transform === "capitalize") return str.replace(/\b\w/g, (c) => c.toUpperCase());
    return str;
};

const extractVisualLines = (textEl) => {
    const lines = [];
    const walker = document.createTreeWalker(textEl, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let node;

    while ((node = walker.nextNode())) {
        const raw = node.nodeValue || "";
        if (!raw) continue;

        let currentLine = null;

        for (let i = 0; i < raw.length; i++) {
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const rects = range.getClientRects();
            const r = rects[0];
            if (!r || (r.width === 0 && r.height === 0)) continue;

            if (!currentLine || Math.abs(r.top - currentLine.top) > Math.max(3, r.height * 0.35)) {
                if (currentLine) lines.push(currentLine);
                currentLine = {
                    node,
                    start: i,
                    end: i + 1,
                    top: r.top,
                };
            } else {
                currentLine.end = i + 1;
            }
        }
        if (currentLine) lines.push(currentLine);
    }

    return lines
        .map((ln) => {
            const rawSlice = (ln.node.nodeValue || "").slice(ln.start, ln.end);
            const leadTrim = rawSlice.length - rawSlice.trimStart().length;
            const trailTrim = rawSlice.length - rawSlice.trimEnd().length;
            const trimStart = ln.start + leadTrim;
            const trimEnd = ln.end - trailTrim;
            if (trimEnd <= trimStart) return null;

            range.setStart(ln.node, trimStart);
            range.setEnd(ln.node, trimEnd);
            const rect = range.getBoundingClientRect();
            return {
                text: (ln.node.nodeValue || "").slice(trimStart, trimEnd),
                rect,
            };
        })
        .filter(Boolean);
};

const drawPhotoNode = async (ctx, photoEl, stageRect) => {
    const rect = photoEl.getBoundingClientRect();
    const x = rect.left - stageRect.left;
    const y = rect.top - stageRect.top;
    const w = rect.width;
    const h = rect.height;
    if (w <= 0 || h <= 0) return;

    const cs = window.getComputedStyle(photoEl);
    const shape = photoEl.getAttribute("data-photo-shape") || "circle";
    const photoSrc = photoEl.getAttribute("data-photo-src") || "";
    const borderW = parseFloat(cs.borderTopWidth) || 0;
    const borderColor = cs.borderTopColor || "transparent";
    const radiusPx = parseFloat(cs.borderTopLeftRadius) || 0;

    // Inner content box (inside border)
    const ix = x + borderW;
    const iy = y + borderW;
    const iw = Math.max(0, w - borderW * 2);
    const ih = Math.max(0, h - borderW * 2);

    ctx.save();
    buildClipPath(ctx, ix, iy, iw, ih, shape, Math.max(0, radiusPx - borderW));
    ctx.clip();

    if (photoSrc) {
        const img = await loadImage(photoSrc);
        if (img) {
            drawImageCover(ctx, img, ix, iy, iw, ih);
        }
    } else {
        const fallbackSvg = photoEl.querySelector("svg");
        if (fallbackSvg) {
            const svgImg = await svgElementToImage(fallbackSvg);
            if (svgImg) {
                const sRect = fallbackSvg.getBoundingClientRect();
                ctx.drawImage(
                    svgImg,
                    sRect.left - stageRect.left,
                    sRect.top - stageRect.top,
                    sRect.width,
                    sRect.height
                );
            }
        }
    }
    ctx.restore();

    if (borderW > 0 && borderColor && borderColor !== "transparent" && borderColor !== "rgba(0, 0, 0, 0)") {
        ctx.save();
        const half = borderW / 2;
        buildClipPath(ctx, x + half, y + half, w - borderW, h - borderW, shape, Math.max(0, radiusPx - half));
        ctx.lineWidth = borderW;
        ctx.strokeStyle = borderColor;
        ctx.stroke();
        ctx.restore();
    }
};

export const renderIdCardToCanvas = async (stageEl, { scale = 3 } = {}) => {
    if (!stageEl) return null;
    if (document.fonts?.ready) {
        await document.fonts.ready;
    }

    const stageRect = stageEl.getBoundingClientRect();
    const stageW = stageEl.offsetWidth || Math.round(stageRect.width);
    const stageH = stageEl.offsetHeight || Math.round(stageRect.height);

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(stageW * scale);
    canvas.height = Math.round(stageH * scale);

    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // White base card surface
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, stageW, stageH);

    // 1. Base Background Image
    const bgEl = stageEl.querySelector('[data-idcard-bg="true"]');
    if (bgEl) {
        const bgImg = await loadImage(bgEl.getAttribute("src"));
        if (bgImg) {
            ctx.drawImage(bgImg, 0, 0, stageW, stageH);
        }
    }

    // 2. Photo Layer (Behind Overlay)
    const behindPhotos = stageEl.querySelectorAll('[data-idcard-photo="true"][data-behind-overlay="true"]');
    for (const pEl of behindPhotos) {
        await drawPhotoNode(ctx, pEl, stageRect);
    }

    // 3. Foreground Overlay Image (Transparent PNG)
    const overlayEl = stageEl.querySelector('[data-idcard-overlay="true"]');
    if (overlayEl) {
        const ovImg = await loadImage(overlayEl.getAttribute("src"));
        if (ovImg) {
            const ovRect = overlayEl.getBoundingClientRect();
            ctx.drawImage(
                ovImg,
                ovRect.left - stageRect.left,
                ovRect.top - stageRect.top,
                ovRect.width,
                ovRect.height
            );
        }
    }

    // 4. Photo Layer (Above Overlay)
    const abovePhotos = stageEl.querySelectorAll('[data-idcard-photo="true"][data-behind-overlay="false"]');
    for (const pEl of abovePhotos) {
        await drawPhotoNode(ctx, pEl, stageRect);
    }

    // 5. QR Code SVGs
    const qrEls = stageEl.querySelectorAll('[data-idcard-qr="true"]');
    for (const qrWrap of qrEls) {
        const svg = qrWrap.querySelector("svg");
        if (!svg) continue;
        const qrImg = await svgElementToImage(svg);
        if (qrImg) {
            const qRect = svg.getBoundingClientRect();
            ctx.drawImage(
                qrImg,
                qRect.left - stageRect.left,
                qRect.top - stageRect.top,
                qRect.width,
                qRect.height
            );
        }
    }

    // 6. Dynamic Text Fields (Exact browser visual line positions via DOM Range API)
    const textEls = stageEl.querySelectorAll('[data-idcard-text="true"]');
    for (const textEl of textEls) {
        const cs = window.getComputedStyle(textEl);
        const fontSizeNum = parseFloat(cs.fontSize) || 14;
        const fontStyle = cs.fontStyle && cs.fontStyle !== "normal" ? cs.fontStyle : "";
        const fontWeight = cs.fontWeight || "400";
        const fontFamily = cs.fontFamily || "sans-serif";
        const textTransform = cs.textTransform || "none";

        ctx.save();
        ctx.font = `${fontStyle} ${fontWeight} ${fontSizeNum}px ${fontFamily}`.trim();
        ctx.fillStyle = cs.color || "#0f172a";
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";

        const lines = extractVisualLines(textEl);
        for (const line of lines) {
            const displayText = applyTextTransform(line.text, textTransform);
            const metrics = ctx.measureText(displayText);
            const ascent =
                typeof metrics.fontBoundingBoxAscent === "number"
                    ? metrics.fontBoundingBoxAscent
                    : fontSizeNum * 0.8;
            const descent =
                typeof metrics.fontBoundingBoxDescent === "number"
                    ? metrics.fontBoundingBoxDescent
                    : fontSizeNum * 0.2;
            const fontBoxH = ascent + descent;

            const drawX = line.rect.left - stageRect.left;
            const drawY = line.rect.top - stageRect.top + (line.rect.height - fontBoxH) / 2 + ascent;
            ctx.fillText(displayText, drawX, drawY);
        }
        ctx.restore();
    }

    return canvas;
};
