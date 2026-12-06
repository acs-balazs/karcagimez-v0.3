import { removeBackground } from '@imgly/background-removal';

self.onmessage = async ({ data }) => {
  try {
    const { blob, quality } = data;
    const transparentBlob = await removeBackground(blob, {
      model: 'isnet_fp16',
      progress: (key, current, total) => {
        if (total > 0) {
          self.postMessage({
            type: 'progress',
            progress: Math.min(75, Math.round((current / total) * 75)),
            detail: key,
          });
        }
      },
    });

    const bitmap = await createImageBitmap(transparentBlob);
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(bitmap, 0, 0);
    bitmap.close();

    erodeAlphaEdges(context, canvas.width, canvas.height, 2);
    self.postMessage({ type: 'progress', progress: 96, detail: 'encoding' });

    const result = await canvas.convertToBlob({
      type: 'image/webp',
      quality,
    });
    self.postMessage({ type: 'result', blob: result });
  } catch (error) {
    self.postMessage({
      type: 'error',
      message: error instanceof Error ? error.message : 'A háttér eltávolítása nem sikerült.',
    });
  }
};

function erodeAlphaEdges(context, width, height, radius) {
  const imageData = context.getImageData(0, 0, width, height);
  const alpha = new Uint8ClampedArray(width * height);

  for (let index = 0; index < alpha.length; index += 1) {
    alpha[index] = imageData.data[index * 4 + 3];
  }

  const horizontalMin = new Uint8ClampedArray(alpha.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let minimum = 255;
      const from = Math.max(0, x - radius);
      const to = Math.min(width - 1, x + radius);
      for (let neighborX = from; neighborX <= to; neighborX += 1) {
        minimum = Math.min(minimum, alpha[y * width + neighborX]);
      }
      horizontalMin[y * width + x] = minimum;
    }
  }

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (y < radius || y >= height - radius || x < radius || x >= width - radius) {
        imageData.data[(y * width + x) * 4 + 3] = 0;
        continue;
      }

      let minimum = 255;
      for (let neighborY = y - radius; neighborY <= y + radius; neighborY += 1) {
        minimum = Math.min(minimum, horizontalMin[neighborY * width + x]);
      }
      imageData.data[(y * width + x) * 4 + 3] =
        minimum < 180 ? Math.max(0, minimum - 60) : minimum;
    }

    if (y % 64 === 0) {
      self.postMessage({
        type: 'progress',
        progress: 75 + Math.round((y / height) * 20),
        detail: 'eroding',
      });
    }
  }

  context.putImageData(imageData, 0, 0);
}
