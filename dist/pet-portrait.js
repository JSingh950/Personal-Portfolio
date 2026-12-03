const clamp = (value) => Math.max(0, Math.min(1, value));
const ease = (value) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

export async function createPetPortrait(canvas) {
  const image = new Image();
  image.src = new URL('./assets/byte-portrait-sprite.png', import.meta.url);
  await image.decode();

  // Crop to the supplied artwork and recover its original 3× pixel grid.
  const width = 84;
  const height = 124;
  const texture = document.createElement('canvas');
  texture.width = width;
  texture.height = height;
  const textureCtx = texture.getContext('2d');
  textureCtx.imageSmoothingEnabled = false;
  textureCtx.drawImage(image, 122, 28, 252, 372, 0, 0, width, height);
  const pixels = textureCtx.getImageData(0, 0, width, height).data;
  for (let i = 0; i < pixels.length; i += 4) {
    const gray = pixels[i];
    if ((gray === 42 || gray === 58) && pixels[i + 1] === gray && pixels[i + 2] === gray) {
      pixels[i + 3] = 0;
    }
  }

  const ctx = canvas.getContext('2d');
  const frame = ctx.createImageData(canvas.width, canvas.height);
  const insetX = (canvas.width - width) / 2;

  return ({ sway = 0, bob = 0, fabric = 0, greeting = 0, mouth = false } = {}) => {
    const output = frame.data;
    output.fill(0);
    for (let y = 0; y < canvas.height; y += 1) {
      const row = y - 4 - bob;
      const hem = ease((row - 64) / 51);
      const shoulder = ease((row - 36) / 28);
      const forearm = ease((row - 52) / 15) * (1 - ease((row - 89) / 19));
      for (let x = 0; x < canvas.width; x += 1) {
        const column = x - insetX - sway;
        const freeEdge = ease(Math.abs(column - 41) / 33);
        const sleeve = ease((column - 44) / 24) * forearm;
        const diagonal = Math.sin(row / 14 + column / 24);
        const sourceX = Math.round(column - shoulder * sway * .28 - fabric * (.56 * hem + .30 * sleeve) * diagonal);
        const sourceY = Math.round(row + greeting * sleeve * 6 - fabric * hem * freeEdge * .55);
        if (sourceX < 0 || sourceX >= width || sourceY < 0 || sourceY >= height) continue;
        const from = (sourceY * width + sourceX) * 4;
        if (!pixels[from + 3]) continue;
        const to = (y * canvas.width + x) * 4;
        const openMouth = mouth && sourceY === 32 && sourceX >= 46 && sourceX <= 50;
        output[to] = openMouth ? 36 : pixels[from];
        output[to + 1] = openMouth ? 24 : pixels[from + 1];
        output[to + 2] = openMouth ? 21 : pixels[from + 2];
        output[to + 3] = pixels[from + 3];
      }
    }
    ctx.putImageData(frame, 0, 0);
  };
}
