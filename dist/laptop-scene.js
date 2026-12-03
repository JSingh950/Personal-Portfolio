import * as THREE from './assets/vendor/three.module.min.js';

// An original, procedural model. All hardware shares one rig; only the lid hinges.
export function createLaptopScene(mount, screen, onFailure) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x000000, 0);
  mount.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
  const rig = new THREE.Group();
  scene.add(rig);
  const owned = new Set();
  const own = value => (owned.add(value), value);
  // A three-band illustration shader: matte planes, ink contours, hard peach light.
  // Retaining Three's normal/instancing chunks keeps the hardware in a single rig.
  const lightDirection = { value: new THREE.Vector3() };
  const worldLight = new THREE.Vector3(-.62, .72, .31).normalize();
  function technicalMaterial(color, highlight = 1) {
    const material = own(new THREE.MeshToonMaterial({ color }));
    material.onBeforeCompile = shader => {
      shader.uniforms.technicalLight = lightDirection;
      shader.uniforms.technicalPeach = { value: new THREE.Color(0xffc5a6) };
      shader.uniforms.technicalHighlight = { value: highlight };
      shader.fragmentShader = `uniform vec3 technicalLight;\nuniform vec3 technicalPeach;\nuniform float technicalHighlight;\n${shader.fragmentShader}`;
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float facingLight = dot(normal, technicalLight);
        float band = facingLight > 0.35 ? 1.0 : (facingLight > -0.3 ? 0.76 : 0.48);
        // Only bevel normals facing the key direction enter the peach band.
        float highlight = smoothstep(0.90, 0.915, facingLight) * technicalHighlight;
        outgoingLight = mix(diffuseColor.rgb * band, technicalPeach, highlight);
        #include <opaque_fragment>
      `);
    };
    material.customProgramCacheKey = () => 'technical-cel-v1';
    return material;
  }
  const metal = technicalMaterial(0x494543);
  const edge = technicalMaterial(0x56504d);
  const dark = technicalMaterial(0x242322, .08);
  const keyMaterial = technicalMaterial(0x44403d, .16);
  const trackMaterial = technicalMaterial(0x4f4a46, .3);
  const glass = own(new THREE.MeshBasicMaterial({ color: 0x181817 }));

  function panel(w, h, depth, radius, material, parent, x = 0, y = 0, z = 0) {
    const s = new THREE.Shape(), a = -w / 2, b = -h / 2, r = radius;
    s.moveTo(a + r, b); s.lineTo(a + w - r, b); s.quadraticCurveTo(a + w, b, a + w, b + r);
    s.lineTo(a + w, b + h - r); s.quadraticCurveTo(a + w, b + h, a + w - r, b + h);
    s.lineTo(a + r, b + h); s.quadraticCurveTo(a, b + h, a, b + h - r);
    s.lineTo(a, b + r); s.quadraticCurveTo(a, b, a + r, b);
    const geometry = own(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: .022, bevelThickness: .014, curveSegments: 5 }));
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
  const keyContext = keyCanvas.getContext('2d'); keyContext.fillStyle = '#c1aba0'; keyContext.font = '16px monospace'; keyContext.textAlign = 'center'; keyContext.textBaseline = 'middle';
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
  const logo = new THREE.Mesh(own(new THREE.PlaneGeometry(.95, .95)), own(new THREE.MeshBasicMaterial({ map: textTexture('jm', '#b49a8c'), transparent: true, depthWrite: false })));
  logo.rotation.set(0, Math.PI, Math.PI); logo.position.set(0, 2.03, -.105); lid.add(logo);
  const led = new THREE.Mesh(own(new THREE.PlaneGeometry(.35, .012)), own(new THREE.MeshBasicMaterial({ color: 0xe7a589 })));
  led.position.set(0, -.012, 2.096); rig.add(led);
  // A narrow warm bevel on the light-facing side stays legible in the closed pose.
  const peach = own(new THREE.MeshBasicMaterial({ color: 0xffc5a6 }));
  const bevelLight = new THREE.Mesh(own(new THREE.BoxGeometry(.018, 3.61, .014)), peach);
  bevelLight.position.set(-3.198, 2.03, -.09); lid.add(bevelLight);
  const cornerLight = new THREE.Mesh(own(new THREE.BoxGeometry(.64, .022, .018)), peach);
  cornerLight.position.set(-2.68, 3.993, -.098); lid.add(cornerLight);
  const outlineMaterial = own(new THREE.LineBasicMaterial({ color:0x171716, transparent:true, opacity:.95 }));
  const outlines = [];
  rig.traverse(object => { if (object.geometry?.type === 'ExtrudeGeometry') outlines.push(object); });
  outlines.forEach(object => {
    const lines = new THREE.LineSegments(own(new THREE.EdgesGeometry(object.geometry, 30)), outlineMaterial);
    object.add(lines);
  });
  // Batch key outlines into one line draw instead of seventy separate objects.
  const keyEdges = own(new THREE.EdgesGeometry(keyGeo));
  const keyEdgePositions = keyEdges.attributes.position.array;
  const inkPositions = [];
  for (let row = 0; row < 5; row++) for (let col = 0; col < 14; col++) {
    for (let i = 0; i < keyEdgePositions.length; i += 3) {
      inkPositions.push(keyEdgePositions[i] + (col - 6.5) * .372, keyEdgePositions[i + 1] + .174, keyEdgePositions[i + 2] - 1.23 + row * .35);
    }
  }
  const inkGeometry = own(new THREE.BufferGeometry());
  inkGeometry.setAttribute('position', new THREE.Float32BufferAttribute(inkPositions, 3));
  rig.add(new THREE.LineSegments(inkGeometry, outlineMaterial));

  // Small structural details give the intact machine a technical-drawing rhythm.
  const collarGeometry = own(new THREE.CylinderGeometry(.119, .119, .035, 16));
  const collars = new THREE.InstancedMesh(collarGeometry, keyMaterial, 28);
  for (let i = 0; i < 28; i++) {
    dummy.position.set((i - 13.5) * .197, .16, -1.92);
    dummy.rotation.set(0, 0, Math.PI / 2); dummy.updateMatrix(); collars.setMatrixAt(i, dummy.matrix);
  }
  rig.add(collars);

  const vents = new THREE.InstancedMesh(own(new THREE.BoxGeometry(.08, .018, .22)), dark, 40);
  for (let i = 0; i < 40; i++) {
    dummy.position.set((i - 19.5) * .135, .124, -1.73);
    dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); vents.setMatrixAt(i, dummy.matrix);
  }
  rig.add(vents);

  const boot = new THREE.Mesh(own(new THREE.PlaneGeometry(.58, .58)), own(new THREE.MeshBasicMaterial({ map:textTexture('jm', '#ffc5a6'), transparent:true, depthWrite:false, opacity:0 })));
  boot.position.set(0, 2.03, .088); lid.add(boot);
  const shellMarker = mount.parentElement.querySelector('.shell-marker');
  const hingeMarker = mount.parentElement.querySelector('.hinge-marker');
  const markerPoint = new THREE.Vector3();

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
    lightDirection.value.copy(worldLight).applyAxisAngle(THREE.Object3D.DEFAULT_UP, state.highlight).transformDirection(camera.matrixWorldInverse);
    glass.color.setRGB(.008 + state.screenPower * .006, .008 + state.screenPower * .005, .007 + state.screenPower * .004);
    boot.visible = !showScreen && state.screenPower > 0;
    boot.material.opacity = state.screenPower;
    scene.updateMatrixWorld(true);
    if (state.markers > 0 && !mobile) {
      function placeMarker(element, parent, x, y, z) {
        markerPoint.set(x, y, z).applyMatrix4(parent.matrixWorld).project(camera);
        const px = Math.max(28, Math.min(width - 190, (markerPoint.x + 1) * width / 2));
        const py = Math.max(125, Math.min(height - 175, (1 - markerPoint.y) * height / 2));
        element.style.transform = `translate3d(${px}px,${py}px,0)`;
      }
      placeMarker(shellMarker, lid, -2.8, 3.6, -.1);
      placeMarker(hingeMarker, rig, 2.8, .2, -1.9);
    }
    if (screen && !screenFocus) {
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
    mount.dataset.lidDegrees = ((Math.PI / 2 - state.lid) * 180 / Math.PI).toFixed(1);
  }
  function contextLost(event) { event.preventDefault(); onFailure(); }
  renderer.domElement.addEventListener('webglcontextlost', contextLost);
  resize();
  return {
    update, resize,
    dispose() {
      if (disposed) return; disposed = true;
      renderer.domElement.removeEventListener('webglcontextlost', contextLost);
      keys.dispose(); speakers.dispose(); collars.dispose(); vents.dispose(); owned.forEach(value => value.dispose());
      renderer.dispose(); renderer.domElement.remove();
    }
  };
}
