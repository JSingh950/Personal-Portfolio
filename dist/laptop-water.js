import * as THREE from './assets/vendor/three.module.min.js';

export function createLaptopWater(own) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
  const uniforms = {
    phase: { value: 0 },
    impulse: { value: 0 },
    finale: { value: 0 },
    orbit: { value: 0 },
    reveal: { value: 0 },
    deep: { value: new THREE.Color('#122022') },
    silver: { value: new THREE.Color('#677879') },
    copper: { value: new THREE.Color('#d6a28a') }
  };
  const material = own(new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 surface;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        surface = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform float phase;
      uniform float impulse;
      uniform float finale;
      uniform float orbit;
      uniform float reveal;
      uniform vec3 deep;
      uniform vec3 silver;
      uniform vec3 copper;
      varying vec2 surface;

      void main() {
        vec2 q = surface;
        float reach = 1.0 - smoothstep(1.5, 11.0, length(q * vec2(.76, 1.0)));
        if (reach < .01) discard;

        // Interfering travelling waves bend the reflected strip into flowing folds.
        vec2 p = q;
        p.x += .58 * sin(q.y * .9 - phase * 1.8) + .21 * sin(q.y * 2.1 + phase);
        p.y += .36 * sin(q.x * .77 + phase * 1.35);
        float trough = sin(3.3 * p.y - .72 * p.x - phase * 2.6
                         + 1.08 * sin(p.x * 1.4 + phase * .8));
        float crosswave = sin(2.7 * p.y + .95 * p.x + phase * 1.55);
        float fold = .72 * trough + .28 * crosswave;

        float radius = length(q * vec2(.9, 1.22));
        float crest = sin(11.7 * radius - phase * 5.8 + .36 * sin(p.x * 2.2));
        float ring = smoothstep(.68, .99, crest)
                   * smoothstep(.48, 1.2, radius)
                   * (1.0 - smoothstep(1.6, 5.9, radius));
        // A click-to-open sends one stronger ring out from under the
        // machine, decaying back into the ambient ripple.
        float pulse = impulse * smoothstep(.55, .98, sin(9.0 * radius - phase * 9.0))
                    * (1.0 - smoothstep(1.2, 6.5, radius));
        float ribbon = smoothstep(.35, .95, fold);
        float glint = smoothstep(.72, 1.0, fold + ring * .21);
        float reflectedStrip = exp(-abs(p.x + p.y * .48 + .4) * .55);
        // Foam gathers where the surface meets the machine's footprint,
        // broken up by the same travelling waves so it never reads as a
        // painted ellipse.
        float footprint = length(q * vec2(.295, .44));
        float foamBand = smoothstep(.9, 1.0, footprint) * (1.0 - smoothstep(1.0, 1.22, footprint));
        float foamBreak = .55 + .45 * sin(14.0 * q.x + 9.0 * q.y - phase * 3.2);
        float foam = foamBand * foamBreak;
        // Sparse sparkle glints on the crests, denser as the finale
        // pullback reveals more of the surface.
        vec2 cell = floor(q * 9.5 + vec2(phase * .7, -phase * .45));
        float sparkleHash = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
        float sparkle = step(.986 - finale * .008, sparkleHash) * smoothstep(.25, .9, fold);
        // The open screen throws a warm reflection streak toward the
        // viewer; it strengthens through the finale pullback.
        float streak = exp(-abs(q.x - .34 * sin(q.y * 1.7 + phase * 1.9)) * 1.25)
                     * smoothstep(-1.6, .4, q.y) * (1.0 - smoothstep(2.2, 6.8, q.y));
        vec3 reflection = mix(silver, copper, reflectedStrip * .78);
        reflection = mix(reflection, copper, streak * (.25 + finale * .55));
        vec3 color = mix(deep, reflection, .29 + glint * .71);
        color = mix(color, vec3(.92, .88, .84), foam * .38);
        float shade = .10 + ribbon * .24 + glint * .52 + ring * .18 + pulse * .34
                    + foam * (.3 + orbit * .35) + sparkle * .34 + streak * (.1 + finale * .3) + ring * orbit * .22;
        gl_FragColor = vec4(color, reveal * reach * shade);
        #include <colorspace_fragment>
      }
    `
  }));
  const water = new THREE.Mesh(own(new THREE.PlaneGeometry(32, 32)), material);
  let baseReveal = .42, baseDistance = 11.2;
  water.rotation.x = -Math.PI / 2;
  water.position.y = -.68;
  scene.add(water);
  return {
    resize(aspect, mobile) {
      camera.aspect = aspect;
      baseDistance = 11.2 * Math.max(1, 1.35 / aspect);
      baseReveal = mobile ? .31 : .42;
      camera.position.set(.45, 5.4, baseDistance);
      camera.lookAt(0, .35, 0);
      camera.updateProjectionMatrix();
      uniforms.reveal.value = baseReveal * (1 + uniforms.finale.value * .4);
    },
    render(renderer) {
      // The water camera eases back and rises with the finale pullback
      // so the surface and the machine widen together.
      const f = uniforms.finale.value;
      camera.position.set(.45 + f * .35, 5.4 + f * 1.15, baseDistance * (1 + f * .16));
      camera.lookAt(0, .35 + f * .3, 0);
      renderer.render(scene, camera);
    },
    setOrbit(value) {
      uniforms.orbit.value = value;
    },
    setFinale(value) {
      uniforms.finale.value = value;
      uniforms.reveal.value = baseReveal * (1 + value * .4);
    },
    advance(seconds) {
      uniforms.phase.value += seconds * .42;
      uniforms.impulse.value *= Math.exp(-seconds * 1.15);
    },
    pulse() {
      uniforms.impulse.value = 1;
    }
  };
}
