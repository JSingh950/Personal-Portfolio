export const frameWidth = 138;
export const frameHeight = 224;
export const columns = 48;

export const smooth = (value) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

const waveLength = 1880;

function wavePose(ms) {
  const raise = (time) => smooth((time - 45) / 545) *
    (1 - smooth((time - 1205) / 620));
  const shoulder = raise(ms + 40);
  const elbow = raise(ms - 15);
  // One outward sweep and a smaller return, with the wrist following the forearm.
  const sweep = (time) => .16 * smooth((time - 565) / 230) -
    .23 * smooth((time - 795) / 290) + .07 * smooth((time - 1085) / 180);
  const forearm = sweep(ms);
  const wrist = .45 * sweep(ms - 45);
  const handOpen = smooth((ms - 290) / 335) * (1 - smooth((ms - 1290) / 400));
  return {
    shoulderTurn: .23 * shoulder + .21 * forearm,
    elbowBend: elbow > .002 ? 2.09 * elbow + forearm : null,
    fallbackWaveAngle: elbow > .13 ? 2.25 * (1 - elbow) + forearm : null,
    wrist,
    handOpen,
    sway: -.8 * raise(ms - 80),
    bob: -.5 * raise(ms - 95),
    fabric: 1.25 * (shoulder - elbow)
  };
}

function stancePose(ms, delayed) {
  const stride = Math.sin(ms / 1030 * 2 * Math.PI);
  const follow = Math.sin(delayed / 1030 * 2 * Math.PI);
  const settle = 1 - smooth((ms - 880) / 150);
  return {
    sway: 5 * stride * settle,
    bob: -1.5 * Math.abs(stride) * settle,
    step: Math.abs(stride) > .55 && settle > .5 ? Math.sign(stride) : 0,
    stride: stride * settle,
    fabric: 4 * (stride - follow) * settle
  };
}

function walkPose(ms, delayed, direction) {
  const t = ms / 1650;
  const envelope = Math.min(smooth(t * 6), smooth((1 - t) * 6));
  const gait = Math.sin(ms / 270 * Math.PI);
  const trailing = Math.sin(delayed / 270 * Math.PI);
  return {
    stride: gait * envelope * direction,
    step: Math.abs(gait) > .6 && envelope > .4 ? Math.sign(gait) * direction : 0,
    bob: -2 * Math.abs(gait) * envelope,
    sway: direction * 2 * envelope,
    fabric: 3.5 * (gait - trailing) * envelope
  };
}

export const clips = {
  idle: { row: 0, frames: 16, duration: 720, sample: (ms, delayed) => ({
    bob: -1.5 * Math.sin(ms / 720 * Math.PI),
    fabric: 1.8 * Math.sin(delayed / 720 * Math.PI)
  }) },
  wave: { row: 1, frames: columns, duration: waveLength, sample: wavePose },
  'walk-left': { row: 2, frames: 16, duration: 1650, sample: (ms, delayed) => walkPose(ms, delayed, -1) },
  'walk-right': { row: 3, frames: 16, duration: 1650, sample: (ms, delayed) => walkPose(ms, delayed, 1) },
  stance: { row: 4, frames: 16, duration: 1120, sample: stancePose },
  speech: { row: 5, frames: 3 }
};

export function sampleClip(clipName, ms) {
  return clips[clipName].sample(ms, Math.max(0, ms - 85));
}

export function clipFrame(clipName, ms) {
  const { row, frames, duration } = clips[clipName];
  return { row, column: Math.min(frames - 1, Math.round(ms / duration * (frames - 1))) };
}
