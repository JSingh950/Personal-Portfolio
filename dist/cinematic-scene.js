import * as THREE from './assets/vendor/three.module.min.js';

const container = document.querySelector('#scene-wrap');
const canvas = document.querySelector('#hero-canvas');
let renderer;

try {
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.5;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, .1, 60);
  camera.position.set(0, 1.1, 8.5);
  camera.lookAt(0, -.05, 0);

  const studio = new THREE.Scene();
  studio.background = new THREE.Color('#183b67');
  const roomGeometry = new THREE.BoxGeometry(20, 20, 20);
  const roomMaterial = new THREE.MeshBasicMaterial({ color: '#18253c', side: THREE.BackSide });
  studio.add(new THREE.Mesh(roomGeometry, roomMaterial));
  const panels = [];
  function panel(color, intensity, width, height, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
    mesh.position.set(x,y,z); mesh.lookAt(0,0,0); studio.add(mesh); panels.push(mesh);
  }
  panel('#c0e7ff', 5, 5, 9, -5, 5, 5);
  panel('#4386ff', 5, 4, 11, 6, 2, 0);
  panel('#edf6ff', 3, 8, 3, 0, 7, -3);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio, .035);
  scene.environment = environment.texture;
  pmrem.dispose(); roomGeometry.dispose(); roomMaterial.dispose();
  panels.forEach(p => { p.geometry.dispose(); p.material.dispose(); });

  // One shared beveled geometry, instanced 27 times: an original modular sculpture.
  const shape = new THREE.Shape();
  shape.moveTo(-.32,-.32); shape.lineTo(.32,-.32); shape.lineTo(.32,.32); shape.lineTo(-.32,.32); shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: .64, bevelEnabled: true, bevelThickness: .035, bevelSize: .035, bevelSegments: 3, steps: 1, curveSegments: 1 });
  geometry.translate(0,0,-.32);
  const material = new THREE.MeshStandardMaterial({ color: '#a3caff', metalness: .78, roughness: .19, emissive: '#163b8c', emissiveIntensity: .26 });
  const blocks = new THREE.InstancedMesh(geometry, material, 27);
  blocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  blocks.frustumCulled = false;
  const group = new THREE.Group();
  group.add(blocks); scene.add(group);
  const poses = [[],[],[]];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 27; i++) {
    const x = i % 3 - 1, y = Math.floor(i / 3) % 3 - 1, z = Math.floor(i / 9) - 1;
    poses[0].push(new THREE.Vector3(x * .77, y * .77, z * .77));
    poses[1].push(new THREE.Vector3(x * 1.05, y * .61 + (x + 1) * .32 - .32, z * 1.05));
    const v = 1 - 2 * (i + .5) / 27;
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    poses[2].push(new THREE.Vector3(Math.cos(angle)*Math.sqrt(1-v*v)*1.8, v*1.8, Math.sin(angle)*Math.sqrt(1-v*v)*1.8));
    blocks.setColorAt(i, new THREE.Color(i % 7 === 0 ? '#b2edff' : i % 3 === 0 ? '#6188e7' : '#8cbcff'));
  }
  const linePositions = new Float32Array(26 * 6);
  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3).setUsage(THREE.DynamicDrawUsage));
  const lineMaterial = new THREE.LineBasicMaterial({ color: '#77aaff', transparent: true, opacity: .24 });
  const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
  lines.frustumCulled = false; group.add(lines);

  const floorGeometry = new THREE.PlaneGeometry(24,24,48,48);
  const floorMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `uniform float time; varying vec2 vUv; void main(){vUv=uv;vec3 p=position;p.z=sin(p.x*1.6+time*.3)*cos(p.y*.9-time*.2)*.035;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 vUv; void main(){vec2 g=abs(fract(vUv*42.-.5)-.5);float line=1.-smoothstep(.015,.045,min(g.x,g.y));float fade=pow(max(0.,1.-length((vUv-.5)*2.)),2.);gl_FragColor=vec4(.19,.43,.87,fade*(.035+line*.23));}`
  });
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI/2; floor.position.y = -2.1; scene.add(floor);
  const starGeometry = new THREE.BufferGeometry();
  const starPositions = new Float32Array(110*3);
  // Deterministic positions avoid visual changes on reload.
  for(let i=0;i<110;i++){starPositions[i*3]=Math.sin(i*27.17)*5;starPositions[i*3+1]=Math.cos(i*19.3)*2.7;starPositions[i*3+2]=Math.sin(i*11.1)*3-2;}
  starGeometry.setAttribute('position',new THREE.BufferAttribute(starPositions,3));
  const starMaterial = new THREE.PointsMaterial({color:'#80bfff',size:.018,transparent:true,opacity:.65,depthWrite:false});
  const stars = new THREE.Points(starGeometry,starMaterial); scene.add(stars);
  const keyLight = new THREE.DirectionalLight('#b4eaff',4); keyLight.position.set(-3,4,5); scene.add(keyLight);
  const edgeLight = new THREE.DirectionalLight('#366eff',5); edgeLight.position.set(4,1,-2); scene.add(edgeLight);
  scene.add(new THREE.AmbientLight('#82abff',1.1));

  let visible = true;
  let paused = document.body.classList.contains('motion-paused') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let elapsed = 0, previous = 0, disposed = false;
  const state = { pose: 0, scroll: 0 };
  let poseTween, scrollTween;
  const pointer = new THREE.Vector2(), currentPointer = new THREE.Vector2();
  const positions = Array.from({length:27},()=>new THREE.Vector3());

  function renderFrame(now = 0) {
    if(disposed) return;
    const dt = Math.min((now-previous)/1000 || 0,.04); previous=now;
    if(!paused) elapsed+=dt;
    currentPointer.lerp(pointer,.04);
    group.rotation.set(.14 + currentPointer.y*.12, -.55 + Math.sin(elapsed*.12)*.18 + currentPointer.x*.18 + state.scroll*.28, -.08);
    group.position.y=Math.sin(elapsed*.65)*.06 + .16;
    const a=Math.min(1,Math.floor(state.pose)), b=Math.min(2,a+1), mix=state.pose-a;
    const spread=paused?0:state.scroll*.1;
    for(let i=0;i<27;i++){
      const pos=positions[i].lerpVectors(poses[a][i],poses[b][i],mix).multiplyScalar(1+spread);
      dummy.position.copy(pos);
      dummy.rotation.set(0,Math.max(0,state.pose-1)*i*.13,0);
      dummy.scale.setScalar(1-Math.max(0,state.pose-1)*.4);
      dummy.updateMatrix(); blocks.setMatrixAt(i,dummy.matrix);
      if(i>0){pos.toArray(linePositions,(i-1)*6);positions[i-1].toArray(linePositions,(i-1)*6+3);}
    }
    blocks.instanceMatrix.needsUpdate=true;
    lineGeometry.attributes.position.needsUpdate=true;
    lineMaterial.opacity=Math.max(0,state.pose-1)*.25;
    floorMaterial.uniforms.time.value=elapsed;
    renderer.render(scene,camera);
  }
  function updateLoop(){previous=0;renderer.setAnimationLoop(!paused&&visible&&!document.hidden?renderFrame:null);if(visible&&!document.hidden)renderFrame();}
  function resize(){const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.position.z=camera.aspect<1?9:8.5;camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderFrame();}
  function pointerMove(event){if(paused||event.pointerType==='touch')return;const r=container.getBoundingClientRect();pointer.set(THREE.MathUtils.clamp((event.clientX-r.left)/r.width*2-1,-1,1),THREE.MathUtils.clamp((event.clientY-r.top)/r.height*2-1,-1,1));}
  function pointerLeave(){pointer.set(0,0);}
  function configureScroll(){
    scrollTween?.scrollTrigger?.kill(); scrollTween?.kill(); state.scroll=0;
    if(!paused&&window.gsap&&window.ScrollTrigger){
      window.gsap.registerPlugin(window.ScrollTrigger);
      scrollTween=window.gsap.to(state,{scroll:1,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:.8}});
    }
  }
  function motionChange(event){paused=event.detail.paused;poseTween?.progress(1);configureScroll();updateLoop();}
  function changePose(event){poseTween?.kill();if(paused||!window.gsap){state.pose=event.detail.pose;renderFrame();}else{poseTween=window.gsap.to(state,{pose:event.detail.pose,duration:1.4,ease:'power2.inOut',overwrite:true});}}
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(container);
  const intersectionObserver=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;updateLoop();},{threshold:0});intersectionObserver.observe(container);
  const hero=document.querySelector('.hero');
  hero.addEventListener('pointermove',pointerMove,{passive:true});hero.addEventListener('pointerleave',pointerLeave);
  window.addEventListener('motionchange',motionChange);window.addEventListener('scenepose',changePose);document.addEventListener('visibilitychange',updateLoop);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();renderer.setAnimationLoop(null);container.classList.remove('ready');});
  canvas.addEventListener('webglcontextrestored',()=>{container.classList.add('ready');updateLoop();});
  resize();configureScroll();updateLoop();container.classList.add('ready');
  canvas.dataset.scene='modular-systems';
  canvas.dataset.triangleBudget=String(geometry.attributes.position.count/3*27+48*48*2);
  canvas.dataset.drawCalls=String(renderer.info.render.calls);
  window.addEventListener('pagehide',event=>{
    if(event.persisted)return;disposed=true;renderer.setAnimationLoop(null);poseTween?.kill();scrollTween?.scrollTrigger?.kill();scrollTween?.kill();
    resizeObserver.disconnect();intersectionObserver.disconnect();hero.removeEventListener('pointermove',pointerMove);hero.removeEventListener('pointerleave',pointerLeave);
    window.removeEventListener('motionchange',motionChange);window.removeEventListener('scenepose',changePose);document.removeEventListener('visibilitychange',updateLoop);
    [geometry,material,lineGeometry,lineMaterial,floorGeometry,floorMaterial,starGeometry,starMaterial,environment].forEach(resource=>resource.dispose());renderer.dispose();
  });
} catch(error){renderer?.dispose();container.classList.remove('ready');console.info('3D unavailable; showing the static geometric illustration.');}
