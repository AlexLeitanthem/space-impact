function createCanvas(width, height) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
        return null;
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    return canvas;
}

function getElementSize(element) {
    return {
        width: element?.width || element?.naturalWidth || 1,
        height: element?.height || element?.naturalHeight || 1
    };
}

export function finalizeAsset(image, crop) {
    const sourceCanvas = createCanvas(crop.width, crop.height);
    const sourceContext = sourceCanvas?.getContext?.('2d');

    if (sourceContext) {
        sourceContext.imageSmoothingEnabled = true;
        sourceContext.drawImage(
            image,
            crop.x,
            crop.y,
            crop.width,
            crop.height,
            0,
            0,
            crop.width,
            crop.height
        );
    }

    return {
        image,
        crop,
        source: sourceCanvas || image,
        variants: new Map(),
        coverVariants: new Map()
    };
}

export function getAssetSource(asset) {
    return asset?.source || asset?.image || null;
}

export function getScaledSprite(asset, width, height, smoothing = true) {
    const source = getAssetSource(asset);
    if (!source) {
        return null;
    }

    const targetWidth = Math.max(1, Math.round(width));
    const targetHeight = Math.max(1, Math.round(height));
    const cacheKey = `${targetWidth}x${targetHeight}:${smoothing ? 1 : 0}`;

    if (asset.variants?.has(cacheKey)) {
        return asset.variants.get(cacheKey);
    }

    const spriteCanvas = createCanvas(targetWidth, targetHeight);
    const spriteContext = spriteCanvas?.getContext?.('2d');
    if (!spriteCanvas || !spriteContext) {
        return source;
    }

    spriteContext.imageSmoothingEnabled = smoothing;
    spriteContext.drawImage(source, 0, 0, targetWidth, targetHeight);
    asset.variants?.set(cacheKey, spriteCanvas);
    return spriteCanvas;
}

export function getCoverSprite(asset, width, height, focusX = 0.5, focusY = 0.5) {
    const source = getAssetSource(asset);
    if (!source) {
        return null;
    }

    const targetWidth = Math.max(1, Math.round(width));
    const targetHeight = Math.max(1, Math.round(height));
    const normalizedFocusX = Math.max(0, Math.min(1, focusX));
    const normalizedFocusY = Math.max(0, Math.min(1, focusY));
    const cacheKey = `${targetWidth}x${targetHeight}:${normalizedFocusX.toFixed(3)}:${normalizedFocusY.toFixed(3)}`;

    if (asset.coverVariants?.has(cacheKey)) {
        return asset.coverVariants.get(cacheKey);
    }

    const coverCanvas = createCanvas(targetWidth, targetHeight);
    const coverContext = coverCanvas?.getContext?.('2d');
    if (!coverCanvas || !coverContext) {
        return source;
    }

    const sourceSize = getElementSize(source);
    const sourceAspect = sourceSize.width / sourceSize.height;
    const targetAspect = targetWidth / targetHeight;

    let srcX = 0;
    let srcY = 0;
    let srcWidth = sourceSize.width;
    let srcHeight = sourceSize.height;

    if (sourceAspect > targetAspect) {
        srcWidth = sourceSize.height * targetAspect;
        srcX = (sourceSize.width - srcWidth) * normalizedFocusX;
    } else {
        srcHeight = sourceSize.width / targetAspect;
        srcY = (sourceSize.height - srcHeight) * normalizedFocusY;
    }

    coverContext.imageSmoothingEnabled = true;
    coverContext.drawImage(
        source,
        srcX,
        srcY,
        srcWidth,
        srcHeight,
        0,
        0,
        targetWidth,
        targetHeight
    );

    asset.coverVariants?.set(cacheKey, coverCanvas);
    return coverCanvas;
}
