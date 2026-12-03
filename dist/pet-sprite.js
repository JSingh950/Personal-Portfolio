// Byte's original sprite is painted onto an 84 × 90 pixel grid.
const color = {
  ink: '#101116',
  edge: '#555667',
  clothDark: '#191a21',
  cloth: '#262832',
  clothLight: '#3a3d4b',
  clothShine: '#666778',
  thread: '#858392',
  wrapShadow: '#18171b',
  wrapBlack: '#201f24',
  wrapFold: '#302d34',
  wrapLight: '#454049',
  wrapThread: '#625b63',
  underWrap: '#292c32',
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
  let deform;

  function rect(tone, x, y, width, height) {
    if (deform) {
      shape(tone, [[x, y], [x + width, y], [x + width, y + height], [x, y + height]]);
      return;
    }
    ctx.fillStyle = color[tone];
    ctx.fillRect(x, y, width, height);
  }

  // Rasterize silhouettes directly to whole pixels so diagonals stay crisp.
  function shape(tone, points) {
    if (deform) points = points.map(deform);
    ctx.fillStyle = color[tone];
    const ys = points.map((point) => point[1]);
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y += 1) {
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
    rect('clothLight', x + 5, y + 2, 5, 1);
    rect('thread', x + 6, y + 2, 2, 1);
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

  function raisedArm(waveAngle) {
    const cos = Math.cos(waveAngle);
    const sin = Math.sin(waveAngle);
    const foreshorten = 1 - .17 * Math.max(0, sin);
    deform = ([x, y]) => [
      55 + ((x - 55) * cos - (y - 49) * sin) * foreshorten,
      49 + (x - 55) * sin + (y - 49) * cos
    ];
    shape('edge', [[53, 47], [59, 45], [63, 51], [66, 39], [74, 42], [70, 56], [65, 61], [59, 61], [54, 56]]);
    shape('ink', [[54, 48], [59, 46], [63, 53], [67, 40], [73, 42], [69, 56], [65, 60], [60, 60], [55, 55]]);
    shape('cloth', [[55, 49], [59, 48], [63, 54], [68, 42], [72, 43], [68, 55], [64, 59], [60, 59]]);
    shape('clothLight', [[57, 49], [59, 49], [62, 55], [65, 54], [69, 43], [71, 44], [67, 55], [63, 57], [60, 56]]);
    rect('gold', 65, 56, 1, 1);

    shape('shirtShade', [[67, 38], [74, 39], [73, 43], [66, 41]]);
    rect('shirt', 68, 39, 5, 1);
    shape('ink', [[65, 32], [66, 29], [69, 29], [70, 31], [69, 26], [71, 25], [72, 27], [72, 23], [75, 23], [75, 26], [77, 25], [78, 28], [80, 27], [81, 30], [79, 36], [76, 40], [71, 41], [67, 38]]);
    shape('skinDark', [[66, 32], [67, 30], [69, 31], [71, 34], [70, 26], [71, 26], [73, 31], [73, 24], [74, 24], [75, 31], [76, 26], [77, 26], [77, 32], [79, 28], [80, 29], [78, 36], [75, 39], [71, 40], [68, 37]]);
    shape('skin', [[67, 32], [68, 31], [71, 35], [73, 32], [77, 33], [77, 36], [74, 38], [70, 38]]);
    rect('skinLight', 73, 26, 1, 3);
    rect('skinLight', 76, 28, 1, 3);
    rect('glint', 72, 35, 2, 2);
    deform = null;
  }

  function suit(step, fabric) {
    shoe(22, step < 0 ? 77 : 79, false);
    shoe(48, step > 0 ? 75 : 77, true);
    shape('edge', [[26, 63], [57, 63], [55, 70], [61, 79], [49, 81], [41, 73], [36, 82], [23, 81]]);
    shape('ink', [[27, 64], [56, 64], [54, 70], [59, 78], [50, 80], [41, 72], [35, 81], [24, 80]]);
    shape('cloth', [[28, 66], [40, 67], [35, 75], [33, 80], [25, 79], [27, 73]]);
    shape('clothDark', [[42, 67], [55, 65], [53, 71], [58, 78], [51, 79]]);
    shape('clothLight', [[29, 70], [34, 70], [32, 73], [30, 74], [28, 79], [26, 79]]);
    shape('clothLight', [[47, 70], [50, 70], [54, 77], [52, 78], [49, 75]]);
    rect('clothShine', 28, 77, 2, 1);
    rect('cloth', 26, 79, 7, 1);

    // The jacket pivots at the shoulders, with more travel at the free hem.
    deform = ([x, y]) => {
      const drape = Math.max(0, (y - 43) / 30);
      const side = x < 41 ? -1 : 1;
      return [x + fabric * drape ** 1.6, y + side * fabric * drape * .3];
    };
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
    rect('clothLight', 29, 61, 5, 1);
    rect('clothLight', 49, 64, 5, 1);
    rect('clothShine', 29, 66, 3, 1);
    rect('ink', 39, 65, 1, 3);
    rect('ink', 44, 64, 1, 3);
    rect('gold', 24, 48, 1, 1);
    deform = null;
  }

  function turban() {
    // The two sides overlap at the brow, with an undercap in the forehead opening.
    shape('ink', [[20, 31], [17, 25], [17, 17], [20, 11], [24, 7], [30, 4], [38, 1], [49, 1], [55, 4], [61, 9], [65, 16], [65, 24], [62, 33], [58, 36], [55, 29], [52, 25], [45, 22], [39, 23], [33, 27], [28, 34], [25, 36]]);
    shape('wrapBlack', [[21, 31], [18, 25], [18, 17], [21, 11], [25, 8], [31, 5], [38, 2], [49, 2], [55, 5], [60, 9], [64, 16], [64, 24], [61, 32], [58, 34], [55, 28], [52, 24], [45, 21], [39, 22], [33, 26], [28, 33], [25, 35]]);
    shape('underWrap', [[31, 28], [35, 22], [43, 17], [50, 20], [54, 25], [49, 24], [43, 23], [38, 24]]);

    // Right-hand folds descend and tuck around the temple.
    shape('wrapFold', [[42, 4], [50, 3], [55, 6], [60, 10], [63, 16], [63, 24], [60, 31], [58, 33], [57, 29], [60, 24], [60, 19], [58, 14], [54, 10], [47, 8]]);
    shape('wrapLight', [[49, 4], [54, 6], [59, 10], [62, 16], [62, 19], [60, 15], [57, 11], [53, 8], [49, 6]]);
    shape('wrapFold', [[39, 11], [46, 10], [53, 12], [58, 16], [61, 21], [59, 28], [57, 30], [56, 26], [57, 22], [55, 18], [51, 16], [45, 15]]);
    shape('wrapLight', [[46, 11], [53, 13], [58, 17], [60, 22], [58, 25], [58, 21], [55, 17], [51, 15], [46, 14]]);
    shape('wrapFold', [[39, 17], [46, 16], [51, 18], [56, 22], [58, 27], [59, 31], [58, 34], [55, 29], [53, 25], [49, 22], [43, 21]]);
    shape('wrapLight', [[46, 17], [51, 19], [55, 22], [56, 26], [53, 23], [49, 20], [45, 19]]);

    // Left pleats curve upward across the crown, then tuck over the right wrap.
    shape('wrapFold', [[18, 20], [20, 13], [25, 8], [31, 5], [40, 2], [48, 2], [46, 6], [41, 8], [34, 10], [27, 14], [22, 19], [19, 24]]);
    shape('wrapLight', [[20, 16], [23, 11], [27, 8], [34, 5], [41, 3], [45, 3], [40, 5], [34, 7], [28, 10], [24, 13], [21, 18]]);
    shape('wrapFold', [[19, 24], [23, 18], [29, 14], [36, 11], [43, 8], [48, 5], [49, 7], [47, 11], [42, 14], [35, 17], [28, 21], [23, 27], [22, 30]]);
    shape('wrapLight', [[21, 23], [26, 18], [32, 15], [39, 12], [44, 9], [47, 7], [46, 10], [42, 13], [36, 16], [30, 19], [25, 23], [22, 27]]);
    shape('wrapFold', [[22, 30], [26, 24], [31, 20], [37, 17], [43, 14], [47, 11], [46, 16], [43, 20], [39, 22], [34, 25], [30, 29], [27, 34], [25, 35]]);
    shape('wrapLight', [[24, 29], [28, 24], [33, 21], [39, 18], [44, 15], [43, 18], [39, 21], [34, 24], [29, 28], [26, 33]]);
    rect('wrapThread', 33, 6, 3, 1);
    rect('wrapThread', 25, 11, 2, 1);
    rect('wrapThread', 28, 18, 2, 1);
    rect('wrapThread', 31, 23, 2, 1);
    rect('wrapShadow', 57, 29, 1, 2);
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
    rect('skin', 48, 33, 4, 1);
    rect('skin', 51, 34, 2, 1);
    shape('beard', [[26, 31], [29, 33], [30, 36], [35, 38], [38, 35], [44, 35], [48, 37], [54, 34], [57, 31], [57, 38], [53, 43], [46, 46], [39, 46], [34, 44], [29, 41], [27, 37]]);
    shape('beardLight', [[29, 36], [32, 39], [36, 41], [42, 42], [48, 41], [54, 36], [53, 39], [49, 43], [42, 44], [35, 43], [31, 41]]);
    rect('skin', 39, 37, 6, 2);
    rect(speaking ? 'ink' : 'glint', 40, 37, 4, speaking && mouth ? 3 : 1);
    rect('beard', 38, 39 + Number(speaking && mouth), 8, 1);

    turban();
  }

  return ({ waveAngle = null, step = 0, sway = 0, bob = 0, fabric = 0, blink = false, speaking = false, mouth = false } = {}) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    shape('shadow', [[20, 84], [30, 82], [56, 81], [66, 83], [62, 86], [28, 88]]);
    ctx.save();
    ctx.translate(Math.round(sway), Math.round(bob));
    deform = ([x, y]) => [x - fabric * Math.max(0, (y - 48) / 24) * .45, y];
    loweredArm('near');
    if (waveAngle === null) {
      loweredArm('far');
      deform = null;
    } else {
      deform = null;
      raisedArm(waveAngle);
    }
    suit(step, fabric);
    head(blink, speaking, mouth);
    ctx.restore();
  };
};
