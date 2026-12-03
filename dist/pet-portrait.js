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
  const armTop = 42;
  const handTop = 112;
  const restBottom = 131;
  const armBottom = 139;
  const armWidth = 31;
  // Trace the sleeve from the shoulder seam to the cuff, in source pixels.
  const seam = [
    29, 28, 27, 25, 24, 23, 22, 22, 23, 23, 23, 23, 23,
    23, 23, 22, 21, 20, 19, 19, 19, 19, 19, 19, 19, 19,
    18, 18, 18, 18, 18, 19, 19, 19, 19, 19
  ];
  const centerline = [
    [41.5, 22], [48, 17], [58, 14], [72, 12], [82, 9],
    [94, 9], [110, 11.5], [116, 13.5], [130.5, 16], [138.5, 17.4]
  ];
  // Match the full-body artwork to the portrait at the cuff. The right
  // edges trace the outline of the hand so no trousers move with the wrist.
  const handRight = [18, 19, 19, 19, 20, 21, 22, 23, 23, 24, 24, 25,
    25, 25, 25, 25, 24, 23, 22];
  const hand = document.createElement('canvas');
  hand.width = armWidth;
  hand.height = restBottom - handTop;
  const handCtx = hand.getContext('2d');
  handCtx.imageSmoothingEnabled = false;
  handCtx.drawImage(continuation, 260, 728, hand.width * 6, hand.height * 6, 0, 0, hand.width, hand.height);
  const handPixels = handCtx.getImageData(0, 0, hand.width, hand.height).data;
  const arm = new Uint8ClampedArray(armWidth * (armBottom - armTop) * 4);

  function sleeveRight(y) {
    return y >= handTop
      ? handRight[y - handTop]
      : seam[Math.round((y - armTop) / 2)];
  }

  for (let y = armTop; y < handTop; y += 1) {
    const start = y * width * 4;
    arm.set(pixels.subarray(start, start + sleeveRight(y) * 4), (y - armTop) * armWidth * 4);
  }
  for (let y = handTop; y < restBottom; y += 1) {
    for (let x = 0; x < sleeveRight(y); x += 1) {
      const from = ((y - handTop) * armWidth + x) * 4;
      if (handPixels[from + 3] < 180) continue;
      const to = ((y - armTop) * armWidth + x) * 4;
      arm.set(handPixels.subarray(from, from + 4), to);
      arm[to + 3] = 255;
    }
  }

  const handSteps = 6;
  const fingers = [
    { x: 8.7, spread: -1.8, length: 8, width: 3.3 },
    { x: 12.6, spread: -.85, length: 10.5, width: 3.2 },
    { x: 16.6, spread: .3, length: 12, width: 3.3 },
    { x: 20.6, spread: 1.5, length: 11, width: 3.5 }
  ];
  const skin = {
    outline: [44, 24, 18, 255],
    fingertip: [122, 64, 42, 255],
    shade: [139, 74, 47, 255],
    base: [195, 117, 77, 255],
    light: [218, 143, 97, 255]
  };

  function openingHand(amount) {
    const texture = arm.slice();
    // Keep the original cuff and the first pixels of the wrist in every pose.
    texture.fill(0, (119 - armTop) * armWidth * 4);
    const silhouette = new Uint8Array(armWidth * (armBottom - armTop));
    const paintShape = (points) => {
      for (let y = 118; y < armBottom; y += 1) {
        for (let x = 4; x < armWidth - 1; x += 1) {
          let inside = false;
          for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
            const [ax, ay] = points[i];
            const [bx, by] = points[j];
            if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
          }
          if (inside) silhouette[(y - armTop) * armWidth + x] = 1;
        }
      }
    };

    // Draw the palm, then extend the fingers from the knuckles at staggered rates.
    paintShape([[8, 118], [20, 118], [23, 121], [23, 125], [20, 128],
      [17, 129 - amount * 3], [12, 129 - amount * 3], [8, 126], [7, 122]]);
    for (const [index, finger] of fingers.entries()) {
      const extension = ease((amount - (3 - index) * .055) / .8);
      const tip = finger.x + finger.spread * extension;
      const y = 125 + finger.length * (.35 + .65 * extension);
      const half = finger.width / 2;
      paintShape([[finger.x - half - .5, 124], [finger.x + half + .2, 124],
        [tip + half, y - 1], [tip + half - .8, y], [tip - half + .75, y],
        [tip - half, y - 1]]);
    }
    const thumbTip = 23 + 5 * amount;
    paintShape([[19, 122], [23, 120], [thumbTip, 121 + 5 * amount],
      [thumbTip + 1, 123 + 5 * amount], [thumbTip - 1, 124 + 5 * amount],
      [23, 125], [21, 127]]);

    for (let y = 119; y < armBottom; y += 1) {
      for (let x = 6; x < armWidth - 1; x += 1) {
        const at = (y - armTop) * armWidth + x;
        if (!silhouette[at]) continue;
        const left = silhouette[at - 1];
        const right = silhouette[at + 1];
        const above = silhouette[at - armWidth];
        const below = silhouette[at + armWidth];
        const edge = !left || !right || !above || !below;
        const crease = (x === 19 && y >= 122 && y <= 124) || (x === 18 && y === 125);
        let color = skin.base;
        if (edge) color = y > 128 && left !== right ? skin.fingertip : skin.outline;
        else if (crease || x < 10 || !silhouette[at + 2]) color = skin.shade;
        else if (x >= 12 && x <= 17 && y < 128) color = skin.light;
        texture.set(color, at * 4);
      }
    }
    return texture;
  }

  // Bound the mesh to the opaque texels in each hand pose so it can follow
  // fingertips as they extend without adding geometry around the elbow.
  const armPoses = [arm, ...Array.from({ length: handSteps }, (_, i) => openingHand((i + 1) / handSteps))]
    .map((texture) => {
      const bounds = Array.from({ length: armBottom - armTop }, (_, row) => {
        let left = 0;
        let right = armWidth - 1;
        const alpha = (x) => texture[(row * armWidth + x) * 4 + 3];
        while (left < right && !alpha(left)) left += 1;
        while (right > left && !alpha(right)) right -= 1;
        return [left - .5, right + .5];
      });
      return { texture, bounds };
    });

  function armCenter(y) {
    const next = centerline.findIndex(([row]) => row >= y);
    if (next < 1) return centerline[0][1];
    const [start, left] = centerline[next - 1];
    const [end, right] = centerline[next];
    return left + (right - left) * (y - start) / (end - start);
  }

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

  function paintTriangle(a, b, c, texture) {
    const abX = b.x - a.x;
    const abY = b.y - a.y;
    const acX = c.x - a.x;
    const acY = c.y - a.y;
    const area = abX * acY - abY * acX;
    if (area <= 0) return;

    const left = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x)));
    const right = Math.min(canvas.width - 1, Math.floor(Math.max(a.x, b.x, c.x)));
    const top = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y)));
    const bottom = Math.min(canvas.height - 1, Math.floor(Math.max(a.y, b.y, c.y)));
    for (let y = top; y <= bottom; y += 1) {
      for (let x = left; x <= right; x += 1) {
        const dx = x - a.x;
        const dy = y - a.y;
        const u = (dx * acY - dy * acX) / area;
        const v = (abX * dy - abY * dx) / area;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;

        const col = Math.round(a.col + u * (b.col - a.col) + v * (c.col - a.col));
        const row = Math.round(a.row + u * (b.row - a.row) + v * (c.row - a.row));
        if (col < 0 || col >= armWidth || row < armTop || row >= armBottom) continue;
        const from = ((row - armTop) * armWidth + col) * 4;
        if (texture[from + 3]) frame.data.set(texture.subarray(from, from + 4), (y * canvas.width + x) * 4);
      }
    }
  }

  function paintArm(shoulderTurn, elbowBend, wrist, sway, bob, handOpen) {
    if (elbowBend === null) return;
    const { texture, bounds } = armPoses[Math.round(handOpen * handSteps)];
    const rootX = insetX + sway * 1.28;
    const rootY = 4 + bob;

    // The shoulder anchors the sleeve. Integrate down one continuous arm so
    // the bend, cuff and hand always share edges with the neighboring strip.
    const rotation = (y) => shoulderTurn * ease((y - 42) / 12) +
      elbowBend * ease((y - 59) / 40) + wrist * ease((y - 106) / 10);
    const depth = 1 - .34 * Math.sin(elbowBend) ** 2 - .05 * ease(elbowBend / 2) - .075 * handOpen;
    let row = armTop - .5;
    const shoulderX = armCenter(row);
    let x = shoulderX;
    let y = row;
    let previous;
    for (; row <= armBottom - .5; row += 1) {
      if (previous) {
        const dx = armCenter(row) - armCenter(row - 1);
        const angle = rotation(row - .5);
        x += dx * Math.cos(angle) - Math.sin(angle);
        y += dx * Math.sin(angle) + Math.cos(angle);
      }
      // Use the union of adjacent texel bounds at their shared edge.
      const above = bounds[Math.max(0, Math.floor(row) - armTop)];
      const below = bounds[Math.min(bounds.length - 1, Math.ceil(row) - armTop)];
      const angle = rotation(row);
      // Retain the forearm's perspective without squeezing the finger detail.
      const widthScale = depth + (1 - depth) * ease((row - 106) / 10);
      const edge = (col) => {
        const offset = col - armCenter(row);
        return {
          x: rootX + shoulderX + (x - shoulderX) * depth + offset * Math.cos(angle) * widthScale,
          y: rootY + y + offset * Math.sin(angle),
          col,
          row
        };
      };
      const left = edge(Math.min(above[0], below[0]));
      const right = edge(Math.max(above[1], below[1]));
      if (previous) {
        paintTriangle(previous.left, previous.right, left, texture);
        paintTriangle(previous.right, right, left, texture);
      }
      previous = { left, right };
    }
  }

  return ({
    sway = 0, bob = 0, fabric = 0, shoulderTurn = 0, elbowBend = null, wrist = 0, handOpen = 0, stride = 0, mouth = 0
  } = {}) => {
    const output = frame.data;
    output.fill(0);
    groundShadow([[insetX + 12, 215], [insetX + 59, 213], [insetX + 79, 218],
      [insetX + 63, 221], [insetX + 18, 221]]);
    paintArm(shoulderTurn, elbowBend, wrist, sway, bob, handOpen);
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
        if (sourceX < 0 || sourceX >= width || sourceY < 0 || sourceY >= armBottom) continue;
        const isArm = sourceY >= armTop && sourceX < sleeveRight(sourceY);
        if (isArm && elbowBend !== null) continue;
        const isHand = isArm && sourceY >= handTop;
        if (!isHand && sourceY >= height) continue;
        const texture = isHand ? arm : pixels;
        const from = isHand
          ? ((sourceY - armTop) * armWidth + sourceX) * 4
          : (sourceY * width + sourceX) * 4;
        if (!texture[from + 3]) continue;
        const openMouth = mouth > 0 && sourceY >= 32 && sourceY < 32 + mouth &&
          sourceX >= 46 && sourceX <= 50;
        output[to] = openMouth ? 36 : texture[from];
        output[to + 1] = openMouth ? 24 : texture[from + 1];
        output[to + 2] = openMouth ? 21 : texture[from + 2];
        output[to + 3] = texture[from + 3];
      }
    }
    ctx.putImageData(frame, 0, 0);
  };
}
