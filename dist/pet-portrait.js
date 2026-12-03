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
  // Reserve extra room on the side where the hand reaches out mid-wave.
  const insetX = (canvas.width - width) / 2 + 8;
  const shadow = [17, 17, 19, 255];
  const elbow = { x: 8.5, y: 81 };
  const wristJoint = { x: 13.5, y: 115.5 };
  const armTop = 79;
  const armWidth = 26;
  const armHeight = 139 - armTop;
  // Trace the dark seam between the near sleeve and the jacket at two-pixel intervals.
  const seam = [20, 18, 17, 17, 17, 17, 17, 16, 17, 17, 17, 18,
    18, 19, 19, 19, 19, 20, 21, 22, 24, 24, 24];
  const handRows = [
    '.......oskkkskkksxssso....',
    '.......oskkkskkksxksso....',
    '........oskkkskkskksso....',
    '........oskkkskkskso.....',
    '.........oskskkskso......',
    '..........osssssso.......',
    '...........oooooo........'
  ];
  const handColors = {
    o: [10, 10, 12, 255], x: [114, 68, 47, 255],
    s: [146, 88, 60, 255], k: [192, 128, 90, 255],
    h: [213, 147, 108, 255]
  };
  const arm = new Uint8ClampedArray(armWidth * armHeight * 4);

  function sleeveRight(y) {
    const row = Math.max(0, (y - 80) / 2);
    return Math.round(seam[Math.min(seam.length - 1, Math.round(row))]);
  }

  for (let y = armTop; y < height; y += 1) {
    const start = y * width * 4;
    arm.set(pixels.subarray(start, start + sleeveRight(y) * 4), (y - armTop) * armWidth * 4);
  }
  handRows.forEach((line, row) => {
    [...line].forEach((key, x) => {
      if (handColors[key]) arm.set(handColors[key], ((height + row - armTop) * armWidth + x) * 4);
    });
  });
  const openPalm = [
    '.........oskkkkso........',
    '........oskkkkkso........',
    '.......oskkkkkkkso.......',
    '.......oskkhkkkkso.......',
    '......oskkhhkkkkssoo.....',
    '......oskhhkkkkksksso....',
    '......oskkskkkkskksso....',
    '......oskksskkskkssoo....',
    '......oskkkkkkksssoo.....',
    '......oskkkskkksso.......',
    '......oskkkskkksso.......',
    '......oskkkskkksso.......',
    '......osksosksokso.......',
    '......osko.oskokso.......',
    '......osko.oskokso.......',
    '.......oo..oskokso.......',
    '...........oskokso.......',
    '...........oskooo........',
    '...........osko..........',
    '...........ooo...........',
    '.........................'
  ];
  const openArm = arm.slice();
  openArm.fill(0, (118 - armTop) * armWidth * 4);
  openPalm.forEach((line, row) => {
    [...line].forEach((key, x) => {
      if (handColors[key]) openArm.set(handColors[key], ((118 + row - armTop) * armWidth + x) * 4);
    });
  });

  function groundShadow(points) {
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
          frame.data.set(shadow, pixel);
        }
      }
    }
  }

  function paintArm(angle, wrist, sway, bob) {
    const raised = angle !== null;
    const cos = Math.cos(angle ?? 0);
    const sin = Math.sin(angle ?? 0);
    const depth = 1 - .38 * sin ** 2;
    const open = raised && angle > 1.18;
    const texture = open ? openArm : arm;
    const wristCos = Math.cos(wrist);
    const wristSin = Math.sin(wrist);
    const originX = insetX + elbow.x + sway * 1.28;
    const originY = 4 + elbow.y + bob;
    for (let y = Math.max(0, Math.floor(originY - 56)); y < Math.ceil(originY + 56); y += 1) {
      for (let x = Math.max(0, Math.floor(originX - 42)); x < Math.min(canvas.width, Math.ceil(originX + 36)); x += 1) {
        const dx = (x - originX) / depth;
        const dy = y - originY;
        const armX = elbow.x + dx * cos + dy * sin;
        const armY = elbow.y - dx * sin + dy * cos;
        let sourceX = Math.round(armX);
        let sourceY = Math.round(armY);
        // The cuff follows the forearm. The hand pivots independently at the wrist.
        if (raised && sourceY >= 113) {
          const handX = armX - wristJoint.x;
          const handY = armY - wristJoint.y;
          const mappedY = wristJoint.y - handX * wristSin + handY * wristCos;
          if (mappedY >= 116) {
            sourceX = Math.round(wristJoint.x + handX * wristCos + handY * wristSin);
            sourceY = Math.round(mappedY);
          } else if (sourceY >= 116) {
            continue;
          }
        }
        if (sourceX < 0 || sourceX >= armWidth || sourceY < (raised ? armTop : height) || sourceY >= armTop + armHeight) continue;
        if (open && sourceY >= 118) {
          const spread = ease((angle - 1.18) / 1.3);
          sourceY = 118 + Math.round((sourceY - 118) / (.72 + .28 * spread));
          if (sourceY >= armTop + armHeight) continue;
        }
        const from = ((sourceY - armTop) * armWidth + sourceX) * 4;
        if (texture[from + 3] === 0) continue;
        const to = (y * canvas.width + x) * 4;
        frame.data[to] = texture[from];
        frame.data[to + 1] = texture[from + 1];
        frame.data[to + 2] = texture[from + 2];
        frame.data[to + 3] = 255;
      }
    }
  }

  return ({ sway = 0, bob = 0, fabric = 0, waveAngle = null, wrist = 0, stride = 0, mouth = 0 } = {}) => {
    const output = frame.data;
    output.fill(0);
    groundShadow([[insetX + 12, 215], [insetX + 59, 213], [insetX + 79, 218],
      [insetX + 63, 221], [insetX + 18, 221]]);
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
        if (waveAngle !== null && sourceY >= 81 && sourceX < sleeveRight(sourceY)) continue;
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
    paintArm(waveAngle, wrist, sway, bob);
    ctx.putImageData(frame, 0, 0);
  };
}
