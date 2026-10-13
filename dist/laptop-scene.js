import * as THREE from './assets/vendor/three.module.min.js';

// An original, procedural model. All hardware shares one rig; only the lid hinges.
export function createLaptopScene(mount, screen, onFailure) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.setClearColor(0x000000, 0);
  mount.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
  const rig = new THREE.Group();
  scene.add(rig);
  const owned = new Set();
  const own = value => (owned.add(value), value);
  const metal = own(new THREE.MeshStandardMaterial({ color: 0x797c87, metalness: .92, roughness: .2 }));
  const edge = own(new THREE.MeshStandardMaterial({ color: 0xd4d7df, metalness: .95, roughness: .17 }));
  const dark = own(new THREE.MeshStandardMaterial({ color: 0x111217, metalness: .35, roughness: .32 }));
  const keyMaterial = own(new THREE.MeshStandardMaterial({ color: 0x202126, metalness: .15, roughness: .46 }));
  const trackMaterial = own(new THREE.MeshStandardMaterial({ color: 0x92959f, metalness: .8, roughness: .32 }));
  const glass = own(new THREE.MeshStandardMaterial({ color: 0x101017, metalness: .05, roughness: .2, emissive: 0x36303c, emissiveIntensity: .1 }));

  function panel(w, h, depth, radius, material, parent, x = 0, y = 0, z = 0) {
    const s = new THREE.Shape(), a = -w / 2, b = -h / 2, r = radius;
    s.moveTo(a + r, b); s.lineTo(a + w - r, b); s.quadraticCurveTo(a + w, b, a + w, b + r);
    s.lineTo(a + w, b + h - r); s.quadraticCurveTo(a + w, b + h, a + w - r, b + h);
    s.lineTo(a + r, b + h); s.quadraticCurveTo(a, b + h, a, b + h - r);
    s.lineTo(a, b + r); s.quadraticCurveTo(a, b, a + r, b);
    const geometry = own(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: .016, bevelThickness: .014, curveSegments: 5 }));
    geometry.translate(0, 0, -depth / 2);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); parent.add(mesh); return mesh;
  }
  const base = panel(6.4, 4.15, .19, .16, metal, rig, 0, 0, 0);
  base.rotation.x = -Math.PI / 2;
  const deck = panel(6.34, 4.08, .015, .14, edge, rig, 0, .109, 0);
  deck.rotation.x = -Math.PI / 2;
  const keyBed = panel(5.48, 1.94, .026, .12, dark, rig, 0, .138, -.52);
  keyBed.rotation.x = -Math.PI / 2;
  const keyGeo = own(new THREE.BoxGeometry(.32, .035, .29));
  const keys = new THREE.InstancedMesh(keyGeo, keyMaterial, 70);
  const dummy = new THREE.Object3D();
  for (let row = 0; row < 5; row++) for (let col = 0; col < 14; col++) {
    dummy.position.set((col - 6.5) * .372, .173, -1.23 + row * .35);
    dummy.updateMatrix(); keys.setMatrixAt(row * 14 + col, dummy.matrix);
  }
  rig.add(keys);
  const keyCanvas = document.createElement('canvas'); keyCanvas.width = 1024; keyCanvas.height = 512;
  const keyContext = keyCanvas.getContext('2d'); keyContext.fillStyle = '#a1a2af'; keyContext.font = '16px monospace'; keyContext.textAlign = 'center'; keyContext.textBaseline = 'middle';
  const legends = ['esc 1 2 3 4 5 6 7 8 9 0 - = ⌫', '⇥ Q W E R T Y U I O P [ ] |', '⇪ A S D F G H J K L ; \' ↵ ↵', '⇧ Z X C V B N M , . / ⇧ ↑ ⇧', 'fn ⌃ ⌥ ⌘ · · · · · · ⌘ ← ↓ →'];
  legends.forEach((row, r) => row.split(' ').forEach((letter, c) => {
    keyContext.fillText(letter, ((c - 6.5) * .372 / 5.48 + .5) * 1024, ((-.71 + r * .35) / 1.94 + .5) * 512);
  }));
  const keyTexture = own(new THREE.CanvasTexture(keyCanvas)); keyTexture.colorSpace = THREE.SRGBColorSpace;
  const labels = new THREE.Mesh(own(new THREE.PlaneGeometry(5.48, 1.94)), own(new THREE.MeshBasicMaterial({ map:keyTexture, transparent:true, depthWrite:false, opacity:.65 })));
  labels.rotation.x = -Math.PI / 2; labels.position.set(0, .197, -.52); rig.add(labels);
  const space = panel(2.05, .27, .035, .035, keyMaterial, rig, 0, .173, .52);
  space.rotation.x = -Math.PI / 2;
  const trackEdge = panel(2.45, 1.06, .018, .075, dark, rig, 0, .126, 1.23);
  trackEdge.rotation.x = -Math.PI / 2;
  const track = panel(2.42, 1.03, .018, .07, trackMaterial, rig, 0, .139, 1.23);
  track.rotation.x = -Math.PI / 2;
  const speakerGeometry = own(new THREE.PlaneGeometry(.024, .04));
  const speakers = new THREE.InstancedMesh(speakerGeometry, dark, 192);
  let n = 0;
  for (const side of [-1, 1]) for (let row = 0; row < 24; row++) for (let col = 0; col < 4; col++) {
    dummy.position.set(side * (2.91 + col * .045), .138, -1.45 + row * .078);
    dummy.rotation.set(-Math.PI / 2, 0, 0); dummy.updateMatrix(); speakers.setMatrixAt(n++, dummy.matrix);
  }
  rig.add(speakers);
  const hingeTube = new THREE.Mesh(own(new THREE.CylinderGeometry(.11, .11, 5.6, 20)), dark);
  hingeTube.rotation.z = Math.PI / 2; hingeTube.position.set(0, .16, -1.92); rig.add(hingeTube);
  for (const x of [-3.216, 3.216]) for (const z of [-.8, -.32]) {
    const port = new THREE.Mesh(own(new THREE.BoxGeometry(.014, .06, .25)), dark);
    port.position.set(x, -.006, z); rig.add(port);
  }
  const lid = new THREE.Group(); lid.position.set(0, .19, -1.94); rig.add(lid);
  panel(6.4, 4.06, .12, .15, metal, lid, 0, 2.03, -.03);
  panel(6.31, 3.97, .017, .12, edge, lid, 0, 2.03, .043);
  panel(6.21, 3.87, .018, .11, dark, lid, 0, 2.03, .067);
  const screenMesh = new THREE.Mesh(own(new THREE.PlaneGeometry(5.96, 3.555)), glass);
  screenMesh.position.set(0, 2.03, .085); lid.add(screenMesh);
  const webcam = new THREE.Mesh(own(new THREE.CircleGeometry(.025, 12)), own(new THREE.MeshBasicMaterial({ color: 0x375c64 })));
  webcam.position.set(0, 3.92, .084); lid.add(webcam);

  // Local generated textures are small and contain only decorative hardware detail.
  function textTexture(text, color, size = 256) {
    const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `400 ${size * .46}px Arial`; ctx.fillText(text, size / 2, size / 2);
    const texture = own(new THREE.CanvasTexture(canvas)); texture.colorSpace = THREE.SRGBColorSpace; return texture;
  }
  const logo = new THREE.Mesh(own(new THREE.PlaneGeometry(.95, .95)), own(new THREE.MeshStandardMaterial({ map: textTexture('jm', '#aeb0be'), transparent: true, metalness: .75, roughness: .25, depthWrite: false })));
  logo.rotation.set(0, Math.PI, Math.PI); logo.position.set(0, 2.03, -.105); lid.add(logo);
  const led = new THREE.Mesh(own(new THREE.PlaneGeometry(.35, .012)), own(new THREE.MeshBasicMaterial({ color: 0xe7a589 })));
  led.position.set(0, -.012, 2.096); rig.add(led);
  const outlineMaterial = own(new THREE.LineBasicMaterial({ color:0x665e56, transparent:true, opacity:0 }));
  const outlines = [];
  rig.traverse(object => { if (object.geometry?.type === 'ExtrudeGeometry') outlines.push(object); });
  const technicalEdges = outlines.map(object => {
    const lines = new THREE.LineSegments(own(new THREE.EdgesGeometry(object.geometry, 30)), outlineMaterial);
    lines.visible = false; object.add(lines); return lines;
  });

  const ambient = new THREE.HemisphereLight(0xe4e7ff, 0x776357, 2.2); scene.add(ambient);
  const keyLight = new THREE.DirectionalLight(0xf4edff, 4.5); keyLight.position.set(-4, 7, 5); scene.add(keyLight);
  const rim = new THREE.DirectionalLight(0xbcc9ff, 3.5); rim.position.set(5, 4, -4); scene.add(rim);
  const warm = new THREE.DirectionalLight(0xffad86, 2); warm.position.set(-5, 0, 2); scene.add(warm);

  // A generated studio environment produces metallic reflections without remote HDR assets.
  const studio = new THREE.Scene(); studio.background = new THREE.Color(0x36323c);
  const studioGeometry = new THREE.PlaneGeometry(12, 8);
  const studioMaterials = [];
  for (const [x, y, z, color, scale] of [[0, 8, 0, 0xffffff, 1], [-8, 2, 2, 0xe9e7ff, 1], [8, 1, -2, 0x8c98be, .7], [0, 0, -10, 0xffc09c, .5]]) {
    const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }); studioMaterials.push(material);
    const softbox = new THREE.Mesh(studioGeometry, material); softbox.position.set(x, y, z); softbox.lookAt(0, 0, 0); softbox.scale.setScalar(scale); studio.add(softbox);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio, .02, .1, 100); scene.environment = environment.texture;
  pmrem.dispose(); studioGeometry.dispose(); studioMaterials.forEach(m => m.dispose());

  const shadowCanvas = document.createElement('canvas'); shadowCanvas.width = 128; shadowCanvas.height = 128;
  const shadowContext = shadowCanvas.getContext('2d');
  const gradient = shadowContext.createRadialGradient(64, 64, 4, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(0,0,0,.42)'); gradient.addColorStop(.45, 'rgba(0,0,0,.24)'); gradient.addColorStop(1, 'rgba(0,0,0,0)');
  shadowContext.fillStyle = gradient; shadowContext.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(own(new THREE.PlaneGeometry(10.8, 7.5)), own(new THREE.MeshBasicMaterial({ map: own(new THREE.CanvasTexture(shadowCanvas)), transparent: true, depthWrite: false, opacity: .8 })));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -.55; scene.add(shadow);

  let width = 1, height = 1, mobile = false, disposed = false;
  const target = new THREE.Vector3();
  const projection = new THREE.Matrix4();
  // Pixel-local HTML coordinates -> screen-local coordinates -> clip coordinates.
  const pixelToScreen = new THREE.Matrix4().set(5.96 / 1000, 0, 0, -2.98, 0, -3.555 / 596, 0, 3.8075, 0, 0, 1, .09, 0, 0, 0, 1);
  const pixelToViewport = new THREE.Matrix4();
  const cssValues = new Array(16);
  function resize() {
    width = mount.clientWidth; height = mount.clientHeight; mobile = width <= 900;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.75));
    renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix();
    pixelToViewport.set(width / 2, 0, 0, width / 2, 0, -height / 2, 0, height / 2, 0, 0, 1, 0, 0, 0, 0, 1);
  }
  function update(state, showScreen, screenFocus) {
    if (disposed || document.hidden) return;
    rig.position.set(state.x, state.y, 0);
    rig.rotation.set(state.rx, state.ry, state.rz);
    lid.rotation.x = state.lid;
    const aspectDistance = Math.max(1, 1.35 / camera.aspect);
    camera.position.set(state.cx, state.cy, state.cz * aspectDistance);
    target.set(state.tx, state.ty, 0); camera.lookAt(target); camera.updateMatrixWorld();
    ambient.intensity = 2.2 + state.light * .7;
    outlineMaterial.opacity = state.light * .38;
    technicalEdges.forEach(lines => { lines.visible = state.light > .01; });
    warm.intensity = 2 - state.light * 1.2;
    renderer.toneMappingExposure = 1.2 + state.light * .12;
    shadow.position.x = state.x; shadow.material.opacity = .45 + state.light * .24;
    glass.emissiveIntensity = showScreen ? .55 : .08;
    scene.updateMatrixWorld(true);
    if (!screenFocus) {
      projection.copy(pixelToViewport).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(lid.matrixWorld).multiply(pixelToScreen);
      const e = projection.elements, divisor = e[15];
      for (let i = 0; i < 16; i++) cssValues[i] = e[i] / divisor;
      // Flatten clip-space depth: only perspective x/y/w is needed for the DOM surface.
      cssValues[2] = cssValues[6] = cssValues[14] = 0; cssValues[10] = 1;
      screen.style.transform = `matrix3d(${cssValues.join(',')})`;
    }
    if (!screenFocus) renderer.render(scene, camera);
    mount.dataset.drawCalls = renderer.info.render.calls;
    mount.dataset.triangles = renderer.info.render.triangles;
    mount.dataset.pixelRatio = renderer.getPixelRatio();
  }
  function contextLost(event) { event.preventDefault(); onFailure(); }
  renderer.domElement.addEventListener('webglcontextlost', contextLost);
  resize();
  return {
    update, resize,
    dispose() {
      if (disposed) return; disposed = true;
      renderer.domElement.removeEventListener('webglcontextlost', contextLost);
      keys.dispose(); speakers.dispose(); owned.forEach(value => value.dispose()); environment.dispose();
      renderer.dispose(); renderer.domElement.remove();
    }
  };
}
