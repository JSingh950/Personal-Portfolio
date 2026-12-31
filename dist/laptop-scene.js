import * as THREE from './assets/vendor/three.module.min.js';
import { createLaptopWater } from './laptop-water.js?v=detail-pass-5';

// An original, procedural model. All hardware shares one rig; only the lid hinges.
export function createLaptopScene(mount, screen, onFailure) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = false;
  renderer.info.autoReset = false;
  renderer.setClearColor(0x000000, 0);
  mount.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
  const rig = new THREE.Group();
  scene.add(rig);
  const owned = new Set();
  const own = value => (owned.add(value), value);
  const water = createLaptopWater(own);
  // Soft contact shadow: a radial-gradient ellipse under the machine.
  // It lives outside the rig so pointer lean moves the laptop over its
  // own shadow instead of dragging the shadow with it.
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 256;
  const shadowCtx = shadowCanvas.getContext('2d');
  const shadowGradient = shadowCtx.createRadialGradient(128, 128, 10, 128, 128, 128);
  shadowGradient.addColorStop(0, 'rgba(0,0,0,.85)');
  shadowGradient.addColorStop(.55, 'rgba(0,0,0,.45)');
  shadowGradient.addColorStop(1, 'rgba(0,0,0,0)');
  shadowCtx.fillStyle = shadowGradient;
  shadowCtx.fillRect(0, 0, 256, 256);
  const shadowTexture = own(new THREE.CanvasTexture(shadowCanvas));
  const contactShadow = new THREE.Mesh(
    own(new THREE.PlaneGeometry(8.8, 5.8)),
    own(new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity: .5, depthWrite: false }))
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = -.98;
  scene.add(contactShadow);
  // Matte flats and a narrow reflected band give the silhouette an inked-metal finish.
  // Local bevel normals keep the bright reflection off the broad faces.
  const lightDirection = { value: new THREE.Vector3() };
  const worldLight = new THREE.Vector3(-.78, .52, -.34).normalize();
  const fillDirection = { value: new THREE.Vector3() };
  const worldFill = new THREE.Vector3(.73, .63, .23).normalize();
  function technicalMaterial(color, highlight = 1) {
    const material = own(new THREE.MeshToonMaterial({ color }));
    material.onBeforeCompile = shader => {
      shader.uniforms.technicalLight = lightDirection;
      shader.uniforms.technicalFill = fillDirection;
      shader.uniforms.technicalPeach = { value: new THREE.Color(0xffc5a6) };
      shader.uniforms.technicalHighlight = { value: highlight };
      shader.vertexShader = `varying float bevelWeight;\n${shader.vertexShader}`;
      shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `
        #include <beginnormal_vertex>
        vec3 objectAxes = abs(normalize(objectNormal));
        bevelWeight = 1.0 - max(objectAxes.x, max(objectAxes.y, objectAxes.z));
      `);
      shader.fragmentShader = `uniform vec3 technicalLight;\nuniform vec3 technicalFill;\nuniform vec3 technicalPeach;\nuniform float technicalHighlight;\nvarying float bevelWeight;\n${shader.fragmentShader}`;
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float facingLight = dot(normal, technicalLight);
        float band = facingLight > 0.33 ? 1.0 : (facingLight > -0.19 ? 0.68 : 0.36);
        vec3 viewRay = normalize(vViewPosition);
        vec3 reflectionAxis = normalize(technicalLight + viewRay);
        vec3 fillAxis = normalize(technicalFill + viewRay);
        float alignment = max(dot(normal, reflectionAxis), dot(normal, fillAxis) - 0.045);
        float bevel = step(0.105, bevelWeight);
        float reflection = bevel * (
          step(0.735, alignment) * 0.18 + step(0.815, alignment) * 0.82
        );
        outgoingLight = mix(diffuseColor.rgb * band, technicalPeach, reflection * technicalHighlight);
        #include <opaque_fragment>
      `);
    };
    material.customProgramCacheKey = () => 'inked-metal-v2';
    return material;
  }
  const metal = technicalMaterial(0x403d3b, .94);
  const edge = technicalMaterial(0x484442, .88);
  const dark = technicalMaterial(0x1e1d1c, .10);
  const keyMaterial = technicalMaterial(0x393634, .24);
  const hingeMaterial = technicalMaterial(0x45413f, .58);
  const lidInset = technicalMaterial(0x363331, .68);
  const trackMaterial = technicalMaterial(0x3b3836, .4);
  const glass = own(new THREE.MeshBasicMaterial({ color: 0x181817 }));
  const keyBase = new THREE.Color(0x393634), keyLit = new THREE.Color(0x51463e);
  const trackBase = new THREE.Color(0x3b3836), trackLit = new THREE.Color(0x4a4039);

  function panel(w, h, depth, radius, material, parent, x = 0, y = 0, z = 0, bevelSize = .028) {
    const s = new THREE.Shape(), a = -w / 2, b = -h / 2, r = radius;
    s.moveTo(a + r, b); s.lineTo(a + w - r, b); s.quadraticCurveTo(a + w, b, a + w, b + r);
    s.lineTo(a + w, b + h - r); s.quadraticCurveTo(a + w, b + h, a + w - r, b + h);
    s.lineTo(a + r, b + h); s.quadraticCurveTo(a, b + h, a, b + h - r);
    s.lineTo(a, b + r); s.quadraticCurveTo(a, b, a + r, b);
    const geometry = own(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize, bevelThickness: .017, curveSegments: 5 }));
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
  const keyGeo = own(new THREE.BoxGeometry(1, .035, 1));
  const rows = [
    ['esc', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '−', '=', ['⌫', 1.6]],
    [['tab', 1.5], 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '⌃'],
    [['caps', 1.75], 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", ['return', 1.85]],
    [['shift', 2.15], 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', ['shift', 2.45]],
    ['fn', '⌃', '⌥', ['⌘', 1.4], ['', 5.4], ['⌘', 1.4], '⌥', '←', '↑', '↓', '→']
  ];
  const dummy = new THREE.Object3D();
  const keys = own(new THREE.InstancedMesh(keyGeo, keyMaterial, rows.flat().length));
  const keyEdges = own(new THREE.EdgesGeometry(keyGeo));
  const keyEdgePositions = keyEdges.attributes.position.array;
  const inkPositions = [];
  const keyLegend = new THREE.Vector3();
  let keyIndex = 0;
  const keyTransforms = [];

  function hardwareGraphic(parent, w, h, px, py, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = px; canvas.height = py;
    paint(canvas.getContext('2d'));
    const map = own(new THREE.CanvasTexture(canvas));
    map.colorSpace = THREE.SRGBColorSpace;
    const material = own(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    const mesh = new THREE.Mesh(own(new THREE.PlaneGeometry(w, h)), material);
    parent.add(mesh);
    return mesh;
  }

  const legends = hardwareGraphic(rig, 5.48, 1.94, 1024, 512, ctx => {
    ctx.fillStyle = '#ded2c9';
    ctx.font = '19px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    rows.forEach((row, index) => {
      const widths = row.map(key => Array.isArray(key) ? key[1] : 1);
      const unit = 5.28 / widths.reduce((total, width) => total + width, 0);
      let edge = -2.64;
      row.forEach((key, col) => {
        const width = widths[col] * unit, x = edge + width / 2, z = -1.23 + index * .35;
        edge += width;
        dummy.position.set(x, .173, z);
        dummy.scale.set(width - .045, 1, .29);
        dummy.updateMatrix();
        keys.setMatrixAt(keyIndex++, dummy.matrix);
        keyTransforms.push({ x, z, width: width - .045 });
        for (let i = 0; i < keyEdgePositions.length; i += 3) {
          keyLegend.fromArray(keyEdgePositions, i).applyMatrix4(dummy.matrix);
          inkPositions.push(keyLegend.x, keyLegend.y, keyLegend.z);
        }
        const label = Array.isArray(key) ? key[0] : key;
        ctx.fillText(label, (x / 5.48 + .5) * 1024, ((z + .52) / 1.94 + .5) * 512);
      });
    });
  });
  dummy.scale.set(1, 1, 1);
  // Dished keycap tops: a slightly smaller, darker inset on every cap,
  // instanced as one draw and lifted with the backlight wave.
  const keyDish = new THREE.InstancedMesh(
    own(new THREE.PlaneGeometry(1, 1)),
    own(new THREE.MeshBasicMaterial({ color: 0x2c2927, transparent: true, opacity: .55, depthWrite: false })),
    keyTransforms.length
  );
  keyTransforms.forEach((key, index) => {
    dummy.position.set(key.x, .1915, key.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(Math.max(.05, key.width - .09), .2, 1);
    dummy.updateMatrix();
    keyDish.setMatrixAt(index, dummy.matrix);
  });
  dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
  rig.add(keyDish);
  legends.rotation.x = -Math.PI / 2;
  legends.position.set(0, .192, -.52);
  rig.add(keys);
  const trackEdge = panel(2.45, 1.06, .018, .075, dark, rig, 0, .126, 1.23);
  trackEdge.rotation.x = -Math.PI / 2;
  const track = panel(2.42, 1.03, .018, .07, trackMaterial, rig, 0, .139, 1.23);
  track.rotation.x = -Math.PI / 2;
  // Backlight wash sitting just under the keycaps, and a hairline rim that
  // traces the trackpad once the deck wakes. Both are driven by the
  // Anime.js hardware timeline, never by a free-running loop.
  const keyGlowPlane = new THREE.Mesh(
    own(new THREE.PlaneGeometry(5.44, 1.9)),
    own(new THREE.MeshBasicMaterial({ color: 0xffc5a6, transparent: true, opacity: 0, depthWrite: false }))
  );
  keyGlowPlane.rotation.x = -Math.PI / 2;
  keyGlowPlane.position.set(0, .153, -.52);
  rig.add(keyGlowPlane);
  const screenSpill = new THREE.Mesh(
    own(new THREE.PlaneGeometry(5.7, .85)),
    own(new THREE.MeshBasicMaterial({ color: 0xffc5a6, transparent: true, opacity: 0, depthWrite: false }))
  );
  screenSpill.rotation.x = -Math.PI / 2;
  screenSpill.position.set(0, .145, -1.52);
  rig.add(screenSpill);
  const trackRim = new THREE.LineSegments(
    own(new THREE.EdgesGeometry(new THREE.PlaneGeometry(2.44, 1.05))),
    own(new THREE.LineBasicMaterial({ color: 0xffc5a6, transparent: true, opacity: 0 }))
  );
  trackRim.rotation.x = -Math.PI / 2;
  trackRim.position.set(0, .152, 1.23);
  rig.add(trackRim);
  // Finger notch on the front lip: the physical affordance for opening.
  const notch = panel(.92, .07, .05, .03, dark, rig, 0, .085, 2.075);
  notch.rotation.x = -Math.PI / 2.6;
  notch.userData.noOutline = true;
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
  // Engraved sockets on both walls, with shaped openings and recessed contacts.
  for (const side of [-1, 1]) {
    const sockets = hardwareGraphic(rig, 2.5, .17, 512, 64, ctx => {
      const ports = side < 0
        ? [[81, 54, 'usb'], [159, 54, 'usb'], [254, 38, 'audio']]
        : [[93, 88, 'hdmi'], [218, 54, 'usb'], [315, 113, 'card']];
      for (const [x, width, kind] of ports) {
        ctx.beginPath();
        ctx.roundRect(x, 14, width, kind === 'card' ? 17 : 34, kind === 'audio' ? 17 : 5);
        ctx.fillStyle = '#151413';
        ctx.strokeStyle = '#918176';
        ctx.lineWidth = 3;
        ctx.fill();
        ctx.stroke();
        if (kind !== 'audio') {
          ctx.fillStyle = '#70635a';
          ctx.fillRect(x + width * .16, kind === 'card' ? 22 : 31, width * .68, 3);
        }
      }
    });
    sockets.rotation.y = side * Math.PI / 2;
    sockets.position.set(side * 3.224, 0, -.43);
  }
  const lid = new THREE.Group(); lid.position.set(0, .19, -1.94); rig.add(lid);
  panel(6.4, 4.06, .12, .15, metal, lid, 0, 2.03, -.03, .047);
  panel(5.94, 3.63, .012, .13, lidInset, lid, 0, 2.03, -.103);
  panel(6.31, 3.97, .017, .12, edge, lid, 0, 2.03, .043);
  panel(6.21, 3.87, .018, .11, dark, lid, 0, 2.03, .067);
  const screenMesh = new THREE.Mesh(own(new THREE.PlaneGeometry(5.96, 3.555)), glass);
  screenMesh.position.set(0, 2.03, .095); lid.add(screenMesh);
  const webcam = new THREE.Mesh(own(new THREE.CircleGeometry(.025, 12)), own(new THREE.MeshBasicMaterial({ color: 0x375c64, transparent: true, opacity: .55 })));
  webcam.position.set(0, 3.92, .094); lid.add(webcam);
  const webcamRing = new THREE.Mesh(
    own(new THREE.RingGeometry(.034, .046, 24)),
    own(new THREE.MeshBasicMaterial({ color: 0x8a7a6c, transparent: true, opacity: .5, side: THREE.DoubleSide }))
  );
  webcamRing.position.set(0, 3.92, .095); lid.add(webcamRing);
  const webcamGlint = new THREE.Mesh(
    own(new THREE.CircleGeometry(.008, 10)),
    own(new THREE.MeshBasicMaterial({ color: 0xd9f2f4, transparent: true, opacity: 0 }))
  );
  webcamGlint.position.set(.009, 3.929, .096); lid.add(webcamGlint);
  const mics = new THREE.InstancedMesh(own(new THREE.CircleGeometry(.006, 8)), dark, 4);
  [-.09, -.065, .065, .09].forEach((offset, index) => {
    dummy.position.set(offset, 3.92, .094);
    dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    mics.setMatrixAt(index, dummy.matrix);
  });
  lid.add(mics);

  // Local generated textures are small and contain only decorative hardware detail.
  function textTexture(text, color, size = 256) {
    const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `400 ${size * .46}px Arial`; ctx.fillText(text, size / 2, size / 2);
    const texture = own(new THREE.CanvasTexture(canvas)); texture.colorSpace = THREE.SRGBColorSpace; return texture;
  }
  const lidArtwork = hardwareGraphic(lid, 5.9, 3.59, 1024, 640, ctx => {
    // A machined border, inset screws and a matching metal badge.
    ctx.beginPath();
    ctx.roundRect(35, 28, 954, 584, 18);
    ctx.strokeStyle = '#201e1d';
    ctx.lineWidth = 3;
    ctx.stroke();
    for (const x of [61, 963]) for (const y of [54, 586]) {
      ctx.strokeStyle = '#201e1d';
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#1b1918';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.strokeStyle = '#a18c7b';
      ctx.lineWidth = 1.7;
      ctx.moveTo(x - 3, y + 2);
      ctx.lineTo(x + 3, y - 2);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.roundRect(438, 273, 148, 94, 10);
    ctx.fillStyle = '#292625';
    ctx.fill();
    ctx.strokeStyle = '#967d6d';
    ctx.stroke();
    ctx.fillStyle = '#dac1b0';
    ctx.font = '52px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JM', 510, 321);
    ctx.fillStyle = '#ffc5a6';
    ctx.fillRect(555, 301, 5, 5);
  });
  lidArtwork.rotation.set(0, Math.PI, Math.PI);
  lidArtwork.position.set(0, 2.03, -.127);
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 128;
  const glowCtx = glowCanvas.getContext('2d');
  const glowGradient = glowCtx.createRadialGradient(64, 64, 4, 64, 64, 64);
  glowGradient.addColorStop(0, 'rgba(255,197,166,.9)');
  glowGradient.addColorStop(.55, 'rgba(255,197,166,.35)');
  glowGradient.addColorStop(1, 'rgba(255,197,166,0)');
  glowCtx.fillStyle = glowGradient;
  glowCtx.fillRect(0, 0, 128, 128);
  const logoGlowPlane = new THREE.Mesh(
    own(new THREE.PlaneGeometry(1.5, 1.05)),
    own(new THREE.MeshBasicMaterial({ map: own(new THREE.CanvasTexture(glowCanvas)), transparent: true, opacity: 0, depthWrite: false }))
  );
  logoGlowPlane.rotation.y = Math.PI;
  logoGlowPlane.position.set(0, 2.03, -.13);
  lid.add(logoGlowPlane);
  const led = new THREE.Mesh(own(new THREE.PlaneGeometry(.35, .012)), own(new THREE.MeshBasicMaterial({ color: 0xe7a589, transparent: true, opacity: .35 })));
  led.position.set(0, -.012, 2.096); rig.add(led);
  const outlineMaterial = own(new THREE.LineBasicMaterial({ color:0x121110 }));
  const outlines = [];
  rig.traverse(object => { if (object.geometry?.type === 'ExtrudeGeometry' && !object.userData.noOutline) outlines.push(object); });
  outlines.forEach(object => {
    const lines = new THREE.LineSegments(own(new THREE.EdgesGeometry(object.geometry, 30)), outlineMaterial);
    object.add(lines);
  });
  // Batch key outlines into one line draw.
  const inkGeometry = own(new THREE.BufferGeometry());
  inkGeometry.setAttribute('position', new THREE.Float32BufferAttribute(inkPositions, 3));
  rig.add(new THREE.LineSegments(inkGeometry, outlineMaterial));

  // Small structural details give the intact machine a technical-drawing rhythm.
  const collarGeometry = own(new THREE.CylinderGeometry(.119, .119, .035, 16));
  const collars = new THREE.InstancedMesh(collarGeometry, hingeMaterial, 28);
  for (let i = 0; i < 28; i++) {
    dummy.position.set((i - 13.5) * .197, .16, -1.92);
    dummy.rotation.set(0, 0, Math.PI / 2); dummy.updateMatrix(); collars.setMatrixAt(i, dummy.matrix);
  }
  rig.add(collars);
  const caps = new THREE.InstancedMesh(own(new THREE.CylinderGeometry(.135, .135, .14, 16)), hingeMaterial, 2);
  const capRings = new THREE.InstancedMesh(
    own(new THREE.TorusGeometry(.135, .012, 6, 20)),
    own(new THREE.MeshBasicMaterial({ color: 0xffc5a6, transparent: true, opacity: .16 })), 2);
  [-1, 1].forEach((side, index) => {
    dummy.position.set(side * 2.87, .16, -1.92);
    dummy.rotation.set(0, 0, Math.PI / 2); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    caps.setMatrixAt(index, dummy.matrix);
    dummy.position.set(side * 2.945, .16, -1.92);
    dummy.rotation.set(0, Math.PI / 2, 0); dummy.updateMatrix();
    capRings.setMatrixAt(index, dummy.matrix);
  });
  rig.add(caps, capRings);

  const vents = new THREE.InstancedMesh(own(new THREE.BoxGeometry(.08, .018, .22)), dark, 40);
  for (let i = 0; i < 40; i++) {
    dummy.position.set((i - 19.5) * .135, .124, -1.73);
    dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); vents.setMatrixAt(i, dummy.matrix);
  }
  rig.add(vents);

  const boot = new THREE.Mesh(own(new THREE.PlaneGeometry(.58, .58)), own(new THREE.MeshBasicMaterial({ map:textTexture('JM', '#ffc5a6'), transparent:true, depthWrite:false, opacity:0 })));
  boot.position.set(0, 2.03, .099); lid.add(boot);
  const bootBar = new THREE.Mesh(own(new THREE.PlaneGeometry(.66, .012)),
    own(new THREE.MeshBasicMaterial({ color:0xffc5a6, transparent:true, depthWrite:false })));
  bootBar.position.set(0, 1.76, .099); lid.add(bootBar);
  const bootRing = new THREE.Mesh(
    own(new THREE.RingGeometry(.4, .408, 48, 1, Math.PI / 2, Math.PI * 2)),
    own(new THREE.MeshBasicMaterial({ color: 0xffc5a6, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }))
  );
  bootRing.position.set(0, 2.03, .099); lid.add(bootRing);
  const raycaster = new THREE.Raycaster();
  raycaster.params.Line.threshold = .03;
  const pointer = new THREE.Vector2();
  let lastKeyWave = -1;
  function hitTest(clientX, clientY) {
    if (disposed) return false;
    const rect = mount.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    scene.updateMatrixWorld(true);
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObject(rig, true).length > 0;
  }
  let width = 1, height = 1, mobile = false, disposed = false;
  let waterFrame = 0, lastWaterTick = 0, lastRender = -Infinity;
  let playWater = false, showModel = true;

  function render() {
    renderer.info.reset();
    renderer.clear();
    // Water has its own fixed camera. Composite the scroll-driven model over it.
    if (playWater) water.render(renderer);
    if (showModel) renderer.render(scene, camera);
    lastRender = performance.now();
  }

  function stopWater() {
    cancelAnimationFrame(waterFrame);
    waterFrame = 0;
    lastWaterTick = 0;
  }

  function driftWater(now) {
    if (disposed || document.hidden) {
      stopWater();
      return;
    }
    if (lastWaterTick) water.advance(Math.min(now - lastWaterTick, 64) / 1000);
    lastWaterTick = now;
    // Reuse the last model and camera pose, and let a recent scroll draw count.
    if (now - lastRender >= 30) render();
    waterFrame = requestAnimationFrame(driftWater);
  }

  function suspendHiddenWater() {
    if (document.hidden) stopWater();
  }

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
    water.resize(camera.aspect, mobile);
    pixelToViewport.set(width / 2, 0, 0, width / 2, 0, -height / 2, 0, height / 2, 0, 0, 1, 0, 0, 0, 0, 1);
  }
  function update(state, showScreen, screenFocus, animateWater) {
    if (disposed || document.hidden) return;
    showModel = !screenFocus;
    playWater = animateWater;
    water.setFinale(state.finale || 0);
    water.setOrbit(state.orbit || 0);
    if (playWater) {
      if (!waterFrame) waterFrame = requestAnimationFrame(driftWater);
    } else stopWater();
    const pointerX = state.pointerX || 0, pointerY = state.pointerY || 0;
    const flex = state.flex || 0;
    rig.position.set(state.x + pointerX * .055, state.y - pointerY * .035 - flex * .012 + (state.float || 0), 0);
    rig.rotation.set(state.rx + pointerY * .014 + flex * .006, state.ry + pointerX * .02, state.rz);
    lid.rotation.x = state.lid;
    const aspectDistance = Math.max(1, 1.35 / camera.aspect);
    camera.position.set(state.cx + pointerX * .1, state.cy - pointerY * .06, state.cz * aspectDistance);
    target.set(state.tx, state.ty, 0); camera.lookAt(target); camera.updateMatrixWorld();
    lightDirection.value.copy(worldLight).applyAxisAngle(THREE.Object3D.DEFAULT_UP, state.highlight + state.lightSweep).transformDirection(camera.matrixWorldInverse);
    fillDirection.value.copy(worldFill).transformDirection(camera.matrixWorldInverse);
    const deckGlow = state.deckGlow || 0, screenGlow = state.screenGlow || 0, hingeGlow = state.hingeGlow || 0, hover = state.hover || 0;
    legends.material.opacity = .68 + deckGlow * .32;
    keyMaterial.color.copy(keyBase).lerp(keyLit, deckGlow * .72);
    trackMaterial.color.copy(trackBase).lerp(trackLit, deckGlow * .55);
    led.material.opacity = Math.min(1, .32 + Math.max(hingeGlow, state.latchGlow || 0, hover) * .68);
    led.scale.x = 1 + hingeGlow * .18 + (state.latchGlow || 0) * .1;
    keyGlowPlane.material.opacity = deckGlow * .17;
    screenSpill.material.opacity = screenGlow * .1;
    const shadowSpread = state.shadow || 0;
    contactShadow.material.opacity = .52 - shadowSpread * .16 - (state.float || 0) * 1.4;
    contactShadow.scale.set(1 + shadowSpread * .14, 1 + shadowSpread * .2, 1);
    contactShadow.position.x = state.x * .82;
    contactShadow.position.z = -.25 - shadowSpread * .3;
    trackRim.material.opacity = (state.trackGlow || 0) * .55;
    logoGlowPlane.material.opacity = ((state.logoGlow || 0) + hover * .8) * .3;
    capRings.material.opacity = .16 + hover * .5 + hingeGlow * .3;
    webcam.material.opacity = .5 + screenGlow * .5;
    webcamRing.material.opacity = .35 + (state.cameraGlow || 0) * .5;
    webcamGlint.material.opacity = (state.cameraGlow || 0) * .85;
    // One diagonal backlight wave: keys lift a hair as the wavefront
    // passes, then settle. Recomputed only while the wave is moving.
    const keyWave = state.keyWave || 0;
    if (Math.abs(keyWave - lastKeyWave) > .0015) {
      lastKeyWave = keyWave;
      keyTransforms.forEach((key, index) => {
        const phase = (key.x + 2.74) / 5.48 * .72 + (key.z + 1.23) / 1.4 * .28;
        const lift = Math.max(0, 1 - Math.abs(keyWave * 1.24 - phase) / .16);
        dummy.position.set(key.x, .173 + lift * lift * .014, key.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(key.width, 1, .29);
        dummy.updateMatrix();
        keys.setMatrixAt(index, dummy.matrix);
        dummy.position.y += .0185;
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(Math.max(.05, key.width - .09), .2, 1);
        dummy.updateMatrix();
        keyDish.setMatrixAt(index, dummy.matrix);
        dummy.rotation.set(0, 0, 0);
      });
      keyDish.instanceMatrix.needsUpdate = true;
      dummy.scale.set(1, 1, 1);
      keys.instanceMatrix.needsUpdate = true;
    }
    glass.color.setRGB(
      .008 + state.screenPower * .006 + screenGlow * .012,
      .008 + state.screenPower * .005 + screenGlow * .008,
      .007 + state.screenPower * .004 + screenGlow * .006
    );
    boot.visible = state.screenPower > 0 && state.bootProgress < .995;
    boot.material.opacity = state.screenPower * (.72 + screenGlow * .28) * (1 - state.bootProgress * .42);
    bootBar.visible = boot.visible && state.bootProgress > 0;
    bootBar.scale.x = state.bootProgress;
    bootBar.position.x = .33 * (state.bootProgress - 1);
    bootBar.material.opacity = state.screenPower * .88;
    bootRing.visible = boot.visible;
    bootRing.material.opacity = state.screenPower * .5 * (1 - state.bootProgress);
    bootRing.rotation.z = -state.bootProgress * Math.PI * 1.5;
    bootRing.scale.setScalar(.92 + state.bootProgress * .08);
    scene.updateMatrixWorld(true);
    if (!screenFocus) {
      projection.copy(pixelToViewport).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(lid.matrixWorld).multiply(pixelToScreen);
      const e = projection.elements, divisor = e[15];
      for (let i = 0; i < 16; i++) cssValues[i] = e[i] / divisor;
      // Flatten clip-space depth: only perspective x/y/w is needed for the DOM surface.
      cssValues[2] = cssValues[6] = cssValues[14] = 0; cssValues[10] = 1;
      screen.style.transform = `matrix3d(${cssValues.join(',')})`;
    }
    render();
    mount.dataset.drawCalls = renderer.info.render.calls;
    mount.dataset.triangles = renderer.info.render.triangles;
    mount.dataset.pixelRatio = renderer.getPixelRatio();
    mount.dataset.lidDegrees = ((Math.PI / 2 - state.lid) * 180 / Math.PI).toFixed(1);
  }
  function contextLost(event) { event.preventDefault(); onFailure(); }
  renderer.domElement.addEventListener('webglcontextlost', contextLost);
  document.addEventListener('visibilitychange', suspendHiddenWater);
  resize();
  return {
    update, resize, hitTest,
    pulseWater() { water.pulse(); },
    dispose() {
      if (disposed) return; disposed = true;
      stopWater();
      document.removeEventListener('visibilitychange', suspendHiddenWater);
      renderer.domElement.removeEventListener('webglcontextlost', contextLost);
      speakers.dispose(); collars.dispose(); vents.dispose(); caps.dispose(); capRings.dispose(); mics.dispose(); keys.dispose(); keyDish.dispose(); owned.forEach(value => value.dispose());
      renderer.dispose(); renderer.domElement.remove();
    }
  };
}
