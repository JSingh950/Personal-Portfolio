const clamp = (value) => Math.max(0, Math.min(1, value));
const ease = (value) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

export async function createPetPortrait(canvas) {
  const image = new Image();
  image.src = new URL('./assets/byte-portrait-sprite.png', import.meta.url);
  const continuation = new Image();
  continuation.src = new URL('./assets/byte-full-body-reference.png', import.meta.url);
  await Promise.all([image.decode(), continuation.decode()]);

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

  // The original jacket overlaps the first few rows of the outpaint at the waist.
  const lower = document.createElement('canvas');
  lower.width = 60;
  lower.height = 94;
  const lowerCtx = lower.getContext('2d');
  lowerCtx.imageSmoothingEnabled = false;
  lowerCtx.drawImage(continuation, 320, 850, 420, 651, 0, 0, lower.width, lower.height);
  const legs = lowerCtx.getImageData(0, 0, lower.width, lower.height).data;

  const ctx = canvas.getContext('2d');
  const frame = ctx.createImageData(canvas.width, canvas.height);
  const insetX = (canvas.width - width) / 2;
  const palette = {
    outline: [7, 8, 10], shadow: [17, 17, 19], wool: [30, 31, 33],
    fold: [40, 42, 46], cuff: [232, 231, 226],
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

  function restingHand(sway, bob, fabric) {
    const draw = (tone, points) => polygon(tone, points.map(([x, y]) =>
      [insetX + sway * 1.28 + fabric * .25 + x, 4 + bob + y]));
    draw('outline', [[8, 122], [23, 122], [24, 126], [22, 130], [19, 132], [13, 132], [9, 129], [8, 126]]);
    draw('skinShadow', [[9, 122], [22, 122], [23, 126], [21, 129], [18, 131], [13, 131], [10, 128]]);
    draw('skin', [[11, 122], [20, 122], [21, 126], [19, 129], [14, 130], [12, 128]]);
    draw('skinShadow', [[12, 125], [13, 125], [15, 130], [14, 130]]);
    draw('skinShadow', [[16, 126], [17, 126], [18, 130], [17, 130]]);
  }

  function wavingHand(angle, wrist, sway, bob, fabric) {
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const elbowX = insetX + sway + 9;
    const elbowY = 4 + bob + 81;
    const wristCos = Math.cos(wrist);
    const wristSin = Math.sin(wrist);
    const draw = (tone, points) => polygon(tone, points.map(([x, y]) => {
      if (y >= 30) {
        const palmY = y - 30;
        [x, y] = [x * wristCos - palmY * wristSin, 30 + x * wristSin + palmY * wristCos];
      }
      return [elbowX + x * cos * .84 - y * sin * .62, elbowY + x * sin * .84 + y * cos * .88];
    }));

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

  return ({ sway = 0, bob = 0, fabric = 0, waveAngle = null, wrist = 0, stride = 0, mouth = 0 } = {}) => {
    const output = frame.data;
    output.fill(0);
    polygon('shadow', [[insetX + 12, 215], [insetX + 59, 213], [insetX + 79, 218],
      [insetX + 63, 221], [insetX + 18, 221]]);
    if (waveAngle === null) restingHand(sway, bob, fabric);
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
        const to = (y * canvas.width + x) * 4;
        const lowerRow = y - 4 - 120;
        const foot = ease(lowerRow / 78);
        const direction = column < 49 ? 1 : -1;
        const legX = Math.round(x - insetX - 18 - sway * (1 - foot) - stride * direction * foot * 3);
        const legY = Math.round(lowerRow - bob * (1 - foot) + Math.max(0, stride * direction) * foot * 3);
        if (legX >= 0 && legX < lower.width && legY >= 0 && legY < lower.height) {
          const leg = (legY * lower.width + legX) * 4;
          if (legs[leg + 3] > 140) {
            output[to] = legs[leg];
            output[to + 1] = legs[leg + 1];
            output[to + 2] = legs[leg + 2];
            output[to + 3] = 255;
          }
        }
        if (sourceX < 0 || sourceX >= width || sourceY < 0 || sourceY >= height) continue;
        const sleeveEdge = 14 + ease((sourceY - 88) / 26) * 9;
        if (waveAngle !== null && sourceY >= 80 && sourceX < sleeveEdge) continue;
        const from = (sourceY * width + sourceX) * 4;
        if (!pixels[from + 3]) continue;
        const openMouth = mouth > 0 && sourceY >= 32 && sourceY < 32 + mouth &&
          sourceX >= 46 && sourceX <= 50;
        output[to] = openMouth ? 36 : pixels[from];
        output[to + 1] = openMouth ? 24 : pixels[from + 1];
        output[to + 2] = openMouth ? 21 : pixels[from + 2];
        output[to + 3] = pixels[from + 3];
      }
    }
    if (waveAngle !== null) wavingHand(waveAngle, wrist, sway, bob, fabric);
    ctx.putImageData(frame, 0, 0);
  };
}
