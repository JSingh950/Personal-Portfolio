import { clips, columns, frameHeight, frameWidth, sampleClip } from './pet-poses.js?v=drawn-hand-wave';

export async function createPetAtlas(canvas) {
  const image = new Image();
  image.src = new URL('./assets/byte-sprite-sheet.png?v=drawn-hand-wave', import.meta.url);
  await image.decode();
  if (image.naturalWidth !== columns * frameWidth ||
      image.naturalHeight !== Object.keys(clips).length * frameHeight) {
    throw new Error('Byte sprite sheet dimensions do not match the frame grid.');
  }

  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const names = Object.keys(clips);
  const mouthX = 81;
  const mouthY = 36;
  return ({ row, column }, mouth) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image,
      column * frameWidth, row * frameHeight, frameWidth, frameHeight,
      0, 0, canvas.width, canvas.height);
    if (mouth && row !== clips.speech.row) {
      const clip = clips[names[row]];
      const pose = sampleClip(names[row], column * clip.duration / (clip.frames - 1));
      const x = Math.round(mouthX + (pose.sway ?? 0));
      const y = Math.round(mouthY + (pose.bob ?? 0));
      ctx.drawImage(image,
        mouth * frameWidth + mouthX, clips.speech.row * frameHeight + mouthY, 5, mouth,
        x, y, 5, mouth);
    }
  };
}
