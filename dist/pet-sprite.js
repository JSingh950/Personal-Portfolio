// Byte's original sprite is painted onto an 84 × 90 pixel grid.
const color = {
  ink: '#101116',
  edge: '#555667',
  clothDark: '#191a21',
  cloth: '#262832',
  clothLight: '#3a3d4b',
  clothShine: '#666778',
  thread: '#858392',
  beard: '#211b20',
  beardLight: '#453439',
  skinDark: '#9f583f',
  skin: '#ca805a',
  skinLight: '#e6a47b',
  glint: '#f6c69c',
  shirtShade: '#aba3a2',
  shirt: '#e8dfd3',
  gold: '#daa978',
  shadow: '#1a1919'
};

export function createPetSprite(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  function rect(tone, x, y, width, height) {
    ctx.fillStyle = color[tone];
    ctx.fillRect(x, y, width, height);
  }

  // Rasterize silhouettes directly to whole pixels so diagonals stay crisp.
  function shape(tone, points) {
    ctx.fillStyle = color[tone];
    const ys = points.map((point) => point[1]);
    for (let y = Math.min(...ys); y < Math.max(...ys); y += 1) {
      const scan = y + .5;
      const crossings = [];
      points.forEach(([x, top], index) => {
        const [endX, endY] = points[(index + 1) % points.length];
        if ((top <= scan && endY > scan) || (endY <= scan && top > scan)) {
          crossings.push(x + (endX - x) * (scan - top) / (endY - top));
        }
      });
      crossings.sort((a, b) => a - b);
      for (let i = 0; i < crossings.length; i += 2) {
        const left = Math.ceil(crossings[i] - .5);
        const right = Math.ceil(crossings[i + 1] - .5);
        ctx.fillRect(left, y, right - left, 1);
      }
    }
  }

  function shoe(x, y, facingRight) {
    const toe = facingRight ? 11 : 0;
    shape('edge', [[x + 2, y], [x + 12, y], [x + 15, y + 4], [x + 15, y + 7], [x, y + 7], [x, y + 3]]);
    rect('ink', x + 1, y + 3, 13, 3);
    rect('cloth', x + 2, y + 1, 10, 3);
    rect('clothShine', x + toe + 1, y + 3, 2, 1);
    rect('clothLight', x + 2, y + 5, 10, 1);
  }

  function loweredArm(side) {
    const ctxShift = side === 'near' ? 0 : 83;
    ctx.save();
    if (side === 'far') {
      ctx.translate(ctxShift, 0);
      ctx.scale(-1, 1);
    }
    shape('edge', [[24, 44], [28, 49], [25, 60], [23, 64], [16, 64], [15, 61], [17, 51], [20, 46]]);
    shape('ink', [[24, 45], [27, 49], [24, 60], [22, 63], [17, 63], [16, 61], [18, 51], [21, 47]]);
    shape('cloth', [[23, 47], [25, 50], [22, 61], [18, 61], [19, 53]]);
    shape('clothLight', [[22, 48], [24, 48], [21, 54], [20, 58], [18, 59], [19, 53]]);
    rect('shirtShade', 17, 61, 6, 2);
    shape('ink', [[17, 63], [23, 63], [24, 67], [21, 70], [17, 70], [15, 67]]);
    shape('skinDark', [[17, 64], [22, 64], [23, 67], [21, 69], [17, 69], [16, 67]]);
    rect('skinLight', 17, 64, 4, 2);
    rect('skin', 17, 66, 4, 2);
    ctx.restore();
  }

  function raisedArm(arm) {
    const reach = arm === 2 ? 3 : 0;
    const lift = arm === 2 ? -1 : 0;
    shape('edge', [[53, 47], [59, 45], [63, 51], [66 + reach, 39], [74 + reach, 42], [70, 56], [65, 61], [59, 61], [54, 56]]);
    shape('ink', [[54, 48], [59, 46], [63, 53], [67 + reach, 40], [73 + reach, 42], [69, 56], [65, 60], [60, 60], [55, 55]]);
    shape('cloth', [[55, 49], [59, 48], [63, 54], [68 + reach, 42], [72 + reach, 43], [68, 55], [64, 59], [60, 59]]);
    shape('clothLight', [[57, 49], [59, 49], [62, 55], [65, 54], [69 + reach, 43], [71 + reach, 44], [67, 55], [63, 57], [60, 56]]);
    rect('gold', 65, 56, 1, 1);

    ctx.save();
    ctx.translate(reach, lift);
    shape('shirtShade', [[67, 38], [74, 39], [73, 43], [66, 41]]);
    rect('shirt', 68, 39, 5, 1);
    shape('ink', [[66, 32], [67, 29], [69, 29], [70, 31], [71, 26], [73, 26], [74, 28], [76, 28], [77, 31], [76, 38], [73, 41], [68, 39]]);
    shape('skinDark', [[67, 32], [68, 30], [70, 33], [72, 27], [73, 27], [74, 29], [76, 29], [76, 34], [74, 38], [72, 40], [69, 38]]);
    shape('skin', [[68, 32], [70, 34], [72, 28], [73, 28], [73, 31], [74, 30], [75, 30], [75, 34], [73, 37], [70, 38]]);
    rect('skinLight', 72, 29, 1, 4);
    rect('glint', 71, 34, 2, 2);
    ctx.restore();
  }

  function suit(step) {
    shoe(25, step < 0 ? 77 : 79, false);
    shoe(44, step > 0 ? 77 : 79, true);
    shape('edge', [[26, 63], [57, 63], [55, 80], [44, 81], [40, 72], [37, 81], [26, 81]]);
    shape('ink', [[27, 64], [56, 64], [54, 80], [45, 80], [40, 71], [36, 80], [27, 80]]);
    shape('cloth', [[28, 66], [39, 67], [36, 75], [35, 79], [28, 79]]);
    shape('clothDark', [[41, 67], [55, 65], [53, 79], [46, 79]]);
    shape('clothLight', [[29, 70], [32, 70], [31, 78], [29, 78]]);
    rect('clothLight', 48, 73, 2, 6);
    rect('cloth', 29, 78, 6, 1);
    rect('cloth', 47, 78, 6, 1);

    shape('edge', [[33, 40], [49, 40], [58, 44], [60, 49], [58, 58], [59, 70], [54, 73], [44, 72], [41, 69], [37, 73], [25, 72], [23, 68], [24, 55], [22, 48], [25, 44]]);
    shape('ink', [[33, 41], [49, 41], [57, 45], [59, 49], [57, 58], [58, 70], [53, 72], [44, 71], [41, 68], [36, 72], [26, 71], [24, 68], [25, 55], [23, 48], [26, 45]]);
    shape('cloth', [[32, 43], [48, 42], [56, 46], [57, 51], [55, 59], [57, 69], [52, 71], [45, 70], [41, 67], [36, 71], [27, 70], [26, 67], [27, 55], [25, 49], [26, 46]]);
    shape('clothDark', [[43, 54], [54, 49], [55, 52], [53, 61], [55, 69], [47, 69], [42, 66]]);
    shape('clothLight', [[26, 47], [31, 44], [35, 44], [31, 47], [28, 51], [28, 58], [26, 61], [26, 53]]);
    shape('clothLight', [[28, 64], [34, 65], [38, 64], [35, 68], [28, 69]]);
    shape('shirtShade', [[33, 42], [49, 42], [47, 50], [41, 62], [36, 54]]);
    shape('shirt', [[34, 42], [47, 42], [44, 51], [41, 58], [37, 49]]);
    shape('clothDark', [[38, 45], [44, 45], [43, 48], [44, 53], [41, 57], [39, 54], [40, 48]]);
    shape('clothShine', [[31, 43], [35, 43], [37, 52], [41, 61], [35, 57], [30, 51], [32, 49], [28, 48]]);
    shape('clothLight', [[47, 43], [50, 44], [54, 49], [50, 50], [51, 52], [42, 62], [45, 54]]);
    rect('thread', 32, 46, 1, 2);
    rect('clothShine', 47, 51, 1, 3);
    rect('ink', 48, 56, 7, 2);
    shape('shirt', [[48, 55], [50, 53], [54, 55], [54, 56], [48, 56]]);
    rect('clothShine', 40, 63, 2, 2);
    rect('gold', 40, 63, 1, 1);
    rect('clothDark', 30, 62, 5, 1);
    rect('clothDark', 49, 63, 5, 1);
  }

  function head(blink, speaking, mouth) {
    shape('ink', [[24, 20], [57, 19], [62, 24], [61, 34], [57, 39], [52, 44], [44, 47], [35, 45], [28, 40], [22, 34], [21, 27]]);
    shape('skinDark', [[24, 23], [57, 21], [60, 26], [59, 33], [55, 38], [50, 42], [39, 44], [31, 40], [24, 34], [23, 28]]);
    shape('skin', [[27, 23], [54, 23], [57, 29], [55, 35], [50, 40], [39, 42], [32, 39], [28, 34]]);
    shape('skinLight', [[30, 24], [49, 23], [53, 27], [52, 32], [47, 32], [46, 36], [38, 37], [32, 34], [30, 30]]);
    rect('glint', 32, 25, 7, 2);
    rect('skinLight', 24, 28, 3, 4);
    rect('skinDark', 55, 29, 3, 3);
    rect('beard', 32, 27, 6, 2);
    rect('beard', 46, 26, 6, 2);
    rect('ink', 34, 30, 3, blink ? 1 : 3);
    rect('ink', 48, 29, 3, blink ? 1 : 3);
    if (!blink) {
      rect('shirt', 34, 30, 1, 1);
      rect('shirt', 48, 29, 1, 1);
    }
    rect('skinDark', 42, 31, 2, 4);
    rect('glint', 40, 33, 2, 2);
    rect('skinDark', 32, 34, 4, 1);
    shape('beard', [[26, 31], [29, 33], [30, 36], [35, 38], [38, 35], [44, 35], [48, 37], [54, 34], [57, 31], [57, 38], [53, 43], [46, 46], [39, 46], [34, 44], [29, 41], [27, 37]]);
    shape('beardLight', [[29, 36], [32, 39], [36, 41], [42, 42], [48, 41], [54, 36], [53, 39], [49, 43], [42, 44], [35, 43], [31, 41]]);
    rect('skin', 39, 37, 6, 2);
    rect(speaking ? 'ink' : 'glint', 40, 37, 4, speaking && mouth ? 3 : 1);
    rect('beard', 38, 39 + Number(speaking && mouth), 8, 1);

    shape('edge', [[24, 9], [31, 4], [42, 2], [51, 4], [58, 8], [63, 14], [64, 20], [62, 25], [55, 27], [46, 25], [39, 25], [32, 27], [24, 26], [20, 23], [19, 17]]);
    shape('ink', [[25, 10], [32, 5], [42, 3], [51, 5], [57, 9], [62, 14], [63, 20], [61, 24], [55, 26], [46, 24], [39, 24], [32, 26], [24, 25], [21, 22], [20, 17]]);
    shape('clothDark', [[25, 11], [33, 6], [43, 4], [51, 6], [57, 10], [61, 15], [62, 20], [59, 23], [55, 24], [46, 23], [40, 22], [31, 25], [24, 24], [22, 21], [21, 17]]);
    shape('cloth', [[23, 13], [30, 8], [40, 5], [47, 5], [42, 8], [33, 11], [26, 16], [23, 19], [22, 17]]);
    shape('clothLight', [[26, 11], [33, 7], [42, 5], [45, 6], [36, 8], [31, 10], [26, 14], [23, 15]]);
    shape('clothShine', [[29, 10], [36, 7], [40, 7], [35, 9], [29, 12], [26, 14], [25, 14]]);
    shape('cloth', [[22, 20], [29, 15], [38, 11], [49, 6], [54, 8], [44, 12], [35, 16], [29, 20], [25, 23]]);
    shape('clothLight', [[24, 20], [31, 16], [40, 12], [50, 8], [52, 8], [46, 11], [37, 15], [30, 19], [26, 22]]);
    shape('cloth', [[28, 24], [38, 17], [47, 12], [56, 9], [60, 14], [54, 16], [47, 18], [39, 23], [33, 25]]);
    shape('clothLight', [[33, 23], [42, 17], [51, 13], [57, 11], [58, 12], [51, 15], [44, 18], [37, 23]]);
    shape('cloth', [[45, 22], [53, 19], [61, 16], [62, 20], [58, 23], [53, 24]]);
    shape('clothLight', [[51, 22], [59, 18], [61, 18], [58, 21], [54, 23]]);
    rect('thread', 36, 7, 2, 1);
    rect('clothShine', 53, 14, 2, 1);
  }

  return ({ arm = 0, step = 0, blink = false, speaking = false, mouth = false } = {}) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    shape('shadow', [[24, 84], [32, 82], [53, 82], [61, 84], [57, 87], [28, 87]]);
    ctx.save();
    ctx.translate(step * 2, step ? -1 : 0);
    loweredArm('near');
    if (arm) raisedArm(arm);
    else loweredArm('far');
    suit(step);
    head(blink, speaking, mouth);
    ctx.restore();
  };
};
