const palette = {
  '#': '#0e1014',
  'o': '#858793',
  'd': '#22252d',
  'm': '#363b46',
  'l': '#555967',
  's': '#ad7253',
  'k': '#dc9d75',
  'h': '#efb58e',
  'w': '#f1e9df'
};

const turban = [
  '.....oooooooo.....',
  '...oo########oo...',
  '..o#ddmmmmdddd#o..',
  '.o#ddmlllmmdddd#o.',
  'o#ddmllmmdmmdddd#o',
  'o#dmllmdddmmmddd#o',
  'o#mlmmdddddmmlmd#o',
  'o#mmddddddddmmll#o',
  '.o##dddddddddm##o.',
  '..oo##########oo..'
];

export function createPetSprite(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  function block(color, x, y, width, height) {
    ctx.fillStyle = palette[color];
    ctx.fillRect(x, y, width, height);
  }

  return ({ arm = 0, step = 0, blink = false, speaking = false } = {}) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const x = 7 + step;
    const y = step ? 1 : 2;
    const rect = (color, left, top, width, height) => block(color, x + left, y + top, width, height);

    // The arm uses discrete poses, keeping every edge on the sprite grid.
    if (arm) {
      rect('o', 15, 19, 8, 6);
      rect('#', 16, 20, 7, 4);
      rect('m', 17, 20, 6, 3);
      rect('#', 21, 14 + arm, 4, 9 - arm);
      rect('l', 22, 16 + arm, 2, 6 - arm);
      rect('k', 21 + arm, 12 + arm, 4, 4);
      rect('h', 22 + arm, 12 + arm, 2, 2);
    } else {
      rect('o', 16, 20, 5, 10);
      rect('#', 17, 21, 3, 8);
      rect('m', 18, 21, 2, 6);
      rect('k', 17, 28, 3, 3);
    }
    rect('o', -3, 20, 5, 10);
    rect('#', -2, 21, 4, 8);
    rect('m', -1, 21, 2, 6);
    rect('k', -2, 28, 3, 3);

    rect('o', 1, 19, 16, 12);
    rect('#', 2, 20, 14, 12);
    rect('d', 3, 21, 12, 10);
    rect('m', 3, 21, 3, 7);
    rect('l', 5, 21, 2, 4);
    rect('w', 7, 21, 4, 7);
    rect('#', 8, 22, 2, 6);
    rect('m', 11, 21, 3, 4);
    rect('w', 12, 25, 2, 1);
    rect('d', 3, 31, 5, 4);
    rect('d', 10, 31, 5, 4);
    rect('o', 2, 34, 6, 1);
    rect('o', 10, 34, 6, 1);
    rect('#', 2, 35, 6, 1);
    rect('#', 10, 35, 6, 1);

    rect('#', 2, 8, 14, 12);
    rect('s', 3, 9, 12, 10);
    rect('k', 4, 9, 10, 8);
    rect('h', 5, 11, 2, 4);
    rect('#', 5, 12, 2, blink ? 1 : 2);
    rect('#', 11, 12, 2, blink ? 1 : 2);
    rect('s', 8, 14, 2, 2);
    rect('d', 4, 16, 10, 4);
    rect('#', 6, 20, 6, 1);
    rect(speaking ? '#' : 'h', 8, 17, 3, speaking ? 2 : 1);
    turban.forEach((row, top) => {
      [...row].forEach((color, left) => {
        if (color !== '.') rect(color, left, top, 1, 1);
      });
    });
  };
}
