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
  const palette = {
    outline: [7, 8, 10], shadow: [17, 17, 19], wool: [30, 31, 33],
    fold: [47, 51, 56], rim: [66, 69, 74], cuff: [232, 231, 226],
    skinShadow: [146, 88, 60], skin: [192, 128, 90], highlight: [222, 156, 113]
  };

  function polygon(tone, points) {
    const [red, green, blue] = palette[tone];
    const minY = Math.max(0, Math.floor(Math.min(...points.map((point) => point[1]))));
    const maxY = Math.min(canvas.height, Math.ceil(Math.max(...points.map((point) => point[1]))));
    for (let y = minY; y < maxY; y += 1) {
      const crossings = [];
      for (let i = 0; i < points.length; i += 1) {
        const [ax, ay] = points[i];
        const [bx, by] = points[(i + 1) % points.length];
        if ((ay > y + .5) === (by > y + .5)) continue;
        crossings.push(ax + (bx - ax) * (y + .5 - ay) / (by - ay));
      }
      crossings.sort((a, b) => a - b);
      for (let i = 0; i < crossings.length; i += 2) {
        const left = Math.max(0, Math.ceil(crossings[i] - .5));
        const right = Math.min(canvas.width, Math.ceil(crossings[i + 1] - .5));
        for (let x = left; x < right; x += 1) {
          const pixel = (y * canvas.width + x) * 4;
          frame.data[pixel] = red;
          frame.data[pixel + 1] = green;
          frame.data[pixel + 2] = blue;
          frame.data[pixel + 3] = 255;
        }
      }
    }
  }

  function trouserLeg(hip, ankle, lift, far, sway) {
    const cuff = 157 - lift;
    const toe = far ? 12 : 10;
    const draw = (tone, points) => polygon(tone, points.map(([x, y]) => [x + insetX, y + 4]));
    draw('outline', [[hip - 11 + sway, 119], [hip + 11 + sway, 118], [ankle + 8, cuff - 3],
      [ankle + toe, cuff], [ankle + toe + 3, cuff + 5], [ankle + toe + 2, cuff + 8],
      [ankle - 11, cuff + 8], [ankle - 12, cuff + 5], [ankle - 9, cuff - 1]]);
    draw('shadow', [[hip - 9 + sway, 120], [hip + 9 + sway, 119], [ankle + 6, cuff - 1],
      [ankle - 7, cuff], [ankle - 8, cuff - 4]]);
    draw('wool', [[hip - 8 + sway, 121], [hip + 5 + sway, 120], [ankle + 3, cuff - 6],
      [ankle + 1, cuff - 2], [ankle - 6, cuff - 2], [ankle - 5, cuff - 8]]);
    draw('fold', [[hip - 6 + sway, 124], [hip - 2 + sway, 124], [ankle - 2, cuff - 10],
      [ankle - 5, cuff - 5], [ankle - 5, cuff - 10]]);
    draw('wool', [[ankle - 7, cuff + 1], [ankle + 6, cuff], [ankle + toe + 1, cuff + 4],
      [ankle + toe, cuff + 6], [ankle - 10, cuff + 6], [ankle - 10, cuff + 4]]);
    draw('fold', [[ankle - 6, cuff + 2], [ankle + 6, cuff + 1], [ankle + toe, cuff + 3], [ankle - 6, cuff + 4]]);
    draw('rim', [[ankle + 4, cuff + 3], [ankle + toe, cuff + 3], [ankle + toe + 1, cuff + 4], [ankle + 4, cuff + 4]]);
  }

  function wavingHand(angle, sway, bob, fabric) {
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const elbowX = insetX + sway + 9;
    const elbowY = 4 + bob + 81;
    const draw = (tone, points) => polygon(tone, points.map(([x, y]) =>
      [elbowX + x * cos - y * sin * .62, elbowY + x * sin + y * cos]));

    draw('outline', [[-8, -5], [7, -6], [8, 9], [7, 27], [4, 31], [-7, 31], [-9, 24], [-10, 8]]);
    draw('wool', [[-7, -4], [5, -4], [6, 10], [5, 27], [-6, 28], [-7, 22], [-8, 8]]);
    draw('fold', [[-6, 0], [-2, 2], [0, 10], [-1, 18], [-3, 24], [-6, 24], [-6, 11]]);
    draw('shadow', [[-1, 7], [5, 3], [5, 17], [2, 25], [-1, 25], [0, 17]]);
    draw('cuff', [[-6, 27 + fabric * .2], [5, 26], [6, 30], [-5, 31]]);
    draw('outline', [[-6, 30], [6, 30], [8, 33], [9, 39], [7, 42], [5, 40], [5, 47],
      [2, 48], [0, 46], [-2, 50], [-5, 49], [-5, 45], [-7, 47], [-10, 45], [-9, 36]]);
    draw('skinShadow', [[-5, 31], [5, 31], [7, 34], [8, 39], [7, 40], [4, 37], [4, 46],
      [2, 47], [0, 43], [-2, 49], [-4, 48], [-4, 43], [-7, 46], [-9, 44], [-8, 36]]);
    draw('skin', [[-5, 32], [4, 32], [5, 36], [3, 40], [2, 45], [1, 43], [0, 39],
      [-3, 44], [-3, 47], [-4, 45], [-4, 40], [-7, 43], [-7, 36]]);
    draw('highlight', [[-6, 35], [-3, 33], [2, 34], [2, 36], [-2, 37], [-5, 39], [-6, 38]]);
  }

  return ({ sway = 0, bob = 0, fabric = 0, waveAngle = null, stride = 0, mouth = false } = {}) => {
    const output = frame.data;
    output.fill(0);
    polygon('shadow', [[insetX + 9, 166], [insetX + 67, 163], [insetX + 79, 168],
      [insetX + 63, 172], [insetX + 16, 172]]);
    trouserLeg(57, 56 - stride * 6, Math.max(0, -stride) * 4, true, sway);
    trouserLeg(42, 37 + stride * 6, Math.max(0, stride) * 4, false, sway);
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
        const sourceY = Math.round(row - fabric * hem * freeEdge * .55);
        if (sourceX < 0 || sourceX >= width || sourceY < 0 || sourceY >= height) continue;
        const sleeveEdge = 14 + ease((sourceY - 88) / 26) * 9;
        if (waveAngle !== null && sourceY >= 80 && sourceX < sleeveEdge) continue;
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
    if (waveAngle !== null) wavingHand(waveAngle, sway, bob, fabric);
    ctx.putImageData(frame, 0, 0);
  };
}
