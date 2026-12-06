export async function getCroppedWebpFile(
  imageSrc,
  pixelCrop,
  maxWidth = 1200,
  quality = 0.85,
  useAiBgRemoval = false,
  onProgress = null,
  signal = null,
) {
  throwIfAborted(signal);
  const image = await loadImage(imageSrc);
  const cropCanvas = document.createElement('canvas');
  const cropCtx = cropCanvas.getContext('2d');

  const scale = Math.min(
    1,
    maxWidth / pixelCrop.width,
    maxWidth / pixelCrop.height,
  );
  cropCanvas.width = Math.round(pixelCrop.width * scale);
  cropCanvas.height = Math.round(pixelCrop.height * scale);

  cropCtx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    cropCanvas.width,
    cropCanvas.height
  );

  if (!useAiBgRemoval) {
    return canvasToWebpFile(cropCanvas, quality);
  }

  const croppedBlob = await canvasToBlob(cropCanvas, 'image/png');
  throwIfAborted(signal);
  return applyBackgroundRemoval(croppedBlob, quality, onProgress, signal);
}

export function applyBackgroundRemoval(
  blob,
  quality = 0.85,
  onProgress = null,
  signal = null,
) {
  return new Promise((resolve, reject) => {
    throwIfAborted(signal);

    const worker = new Worker(
      new URL('./imageProcessing.worker.js', import.meta.url),
      { type: 'module' },
    );

    function cleanup() {
      signal?.removeEventListener('abort', handleAbort);
      worker.terminate();
    }

    function handleAbort() {
      cleanup();
      reject(new DOMException('A képfeldolgozás megszakítva.', 'AbortError'));
    }

    worker.onmessage = ({ data }) => {
      if (data.type === 'progress') {
        onProgress?.(data.progress);
        return;
      }

      cleanup();
      if (data.type === 'result') {
        resolve(new File([data.blob], 'termek.webp', { type: 'image/webp' }));
      } else {
        reject(new Error(data.message || 'A háttér eltávolítása nem sikerült.'));
      }
    };

    worker.onerror = (event) => {
      cleanup();
      reject(new Error(event.message || 'A képfeldolgozó worker hibát jelzett.'));
    };

    signal?.addEventListener('abort', handleAbort, { once: true });
    if (signal?.aborted) {
      handleAbort();
      return;
    }
    worker.postMessage({ blob, quality });
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Nem sikerült a ${type} kép létrehozása.`));
          return;
        }
        resolve(blob);
      },
      type,
      quality,
    );
  });
}

async function canvasToWebpFile(canvas, quality) {
  const blob = await canvasToBlob(canvas, 'image/webp', quality);
  return new File([blob], 'termek.webp', { type: 'image/webp' });
}

function throwIfAborted(signal) {
  if (signal?.aborted) {
    throw new DOMException('A képfeldolgozás megszakítva.', 'AbortError');
  }
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}
