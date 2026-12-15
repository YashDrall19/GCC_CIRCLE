import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const tau = Math.PI * 2;

// A ten-unit square lines up with the transparent glass and reflections in the CSS.
export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 60);
  camera.position.set(0, 3.3, 22);
  camera.lookAt(0, 0, 0);
  const world = new THREE.Group();
  scene.add(world);
  const key = new THREE.DirectionalLight(0xfff1d6, 2.25);
  key.position.set(-4, 8, 6);
  const rim = new THREE.DirectionalLight(0xacfaff, 2.5);
  rim.position.set(4, 4, -5);
  const glow = new THREE.PointLight(0xffbd55, 3, 9);
  glow.position.set(0, 2.7, 1.6);
  scene.add(new THREE.HemisphereLight(0xe0ffff, 0xc7a097, 1.35), key, rim, glow);

  const paint = (color: number, metalness = 0, roughness = 0.46) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const gold = paint(0xffbb43, 0.48, 0.23);
  const crimson = paint(0xc71329, 0.18, 0.24);
  const pine = [paint(0x085541), paint(0x087255), paint(0x138361)];
  const frost = paint(0xe8fbff);
  const coal = paint(0x162436);
  const wood = paint(0x88212c, 0.15);
  const pearl = paint(0xfff2c9, 0.24, 0.15);
  const ball = new THREE.SphereGeometry(1, 20, 14);
  const cube = new RoundedBoxGeometry(1, 1, 1, 2, 0.06);

  function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material,
    x: number, y: number, z: number) {
    const obj = new THREE.Mesh(geometry, material);
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  function sphere(parent: THREE.Object3D, material: THREE.Material, x: number, y: number, z: number, radius: number) {
    const obj = mesh(parent, ball, material, x, y, z);
    obj.scale.setScalar(radius);
    return obj;
  }
  function disc(radius: number, y: number, height: number, material: THREE.Material) {
    mesh(scene, new THREE.CylinderGeometry(radius, radius, height, 80), material, 0, y, 0);
  }
  disc(2.86, -3.59, 0.81, wood);
  disc(3.05, -4.02, 0.18, gold);
  disc(2.98, -3.22, 0.16, gold);
  disc(2.88, -3.81, 0.04, gold);
  disc(2.88, -3.42, 0.04, gold);
  sphere(scene, frost, 0, -3.04, 0, 1).scale.set(2.87, 0.46, 2.87);
  for (let i = 0; i < 36; i++) {
    const a = tau * i / 36;
    sphere(scene, gold, 2.86 * Math.sin(a), -3.615, 2.86 * Math.cos(a), 0.066);
  }

  // Each skirt tapers into the tier above it, with a scalloped, flared hem.
  const tree = new THREE.Group();
  tree.position.set(0, 0, -0.35);
  world.add(tree);
  mesh(tree, new THREE.CylinderGeometry(0.22, 0.3, 1.2), wood, 0, -2.25, 0);
  const bulbs: number[] = [];
  for (let tier = 0; tier < 5; tier++) {
    const radius = 2.07 - tier * 0.317;
    const bottom = -1.95 + tier * 0.91;
    const height = tier === 4 ? 1.51 : 2.14;
    const profile = [new THREE.Vector2(0, 0.05)];
    for (let j = 0; j <= 15; j++) {
      const t = j / 15;
      profile.push(new THREE.Vector2(radius * (1 - t) ** 1.45, t * height));
    }
    const skirt = new THREE.LatheGeometry(profile, 100);
    const verts = skirt.attributes.position;
    for (let i = 0; i < verts.count; i++) {
      const angle = Math.atan2(verts.getX(i), verts.getZ(i));
      const ripple = Math.cos(angle * 10 + tier) * (1 - verts.getY(i) / height) ** 3;
      verts.setY(i, verts.getY(i) + ripple * 0.105);
    }
    skirt.computeVertexNormals();
    mesh(tree, skirt, pine[tier % 3], 0, bottom, 0);
    const garland = [];
    for (let j = 0; j < 100; j++) {
      const a = tau * j / 100;
      const lift = 0.29 + 0.115 * Math.cos(5 * a + tier);
      const r = radius * (1 - lift / height) ** 1.45 + 0.09;
      const p = new THREE.Vector3(r * Math.sin(a), bottom + lift, r * Math.cos(a));
      garland.push(p);
      if (j % 5 === 0) bulbs.push(p.x, p.y, p.z);
    }
    mesh(tree, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garland, true), 100, 0.024, 5, true), gold, 0, 0, 0);
    const count = 13 - tier * 2;
    for (let i = 0; i < count; i++) {
      const a = i * tau / count + tier * 1.3;
      const r = radius * 0.68 + 0.055;
      sphere(tree, [crimson, gold, pearl][(i + tier) % 3], Math.sin(a) * r, bottom + height * 0.25, Math.cos(a) * r, 0.155 - tier * 0.012);
    }
  }
  const outline = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i * tau / 10;
    const r = i % 2 ? 0.25 : 0.53;
    const x = Math.sin(a) * r, y = Math.cos(a) * r;
    if (i === 0) outline.moveTo(x, y);
    else outline.lineTo(x, y);
  }
  outline.closePath();
  const starPaint = paint(0xffce4a, 0.32, 0.2);
  starPaint.emissive.setHex(0xff9d0b);
  const star = mesh(tree, new THREE.ExtrudeGeometry(outline, {
    depth: 0.13, bevelSize: 0.045, bevelThickness: 0.06, bevelSegments: 2,
  }), starPaint, 0, 3.42, 0);

  function parcel(x: number, z: number, size: number, color: THREE.Material, ribbon: THREE.Material) {
    const gift = new THREE.Group();
    gift.position.set(x, -2.76, z);
    gift.rotation.y = x * 0.38;
    gift.scale.setScalar(size);
    world.add(gift);
    mesh(gift, cube, color, 0, 0.45, 0).scale.set(1, 0.9, 1);
    mesh(gift, cube, color, 0, 0.9, 0).scale.set(1.06, 0.2, 1.06);
    for (const angle of [0, Math.PI / 2]) {
      const strip = mesh(gift, cube, ribbon, 0, 0.51, 0);
      strip.scale.set(0.16, 1.02, 1.08);
      strip.rotation.y = angle;
    }
    for (const sign of [-1, 1]) {
      const loop = mesh(gift, new THREE.TorusGeometry(0.17, 0.045, 8, 24), ribbon, sign * 0.16, 1.12, 0);
      loop.scale.y = 0.57;
      loop.rotation.z = sign * 0.43;
    }
  }
  parcel(-0.32, 1.53, 0.86, crimson, gold);
  parcel(0.58, 1.74, 0.61, pearl, crimson);
  parcel(1.51, 0.87, 1, gold, crimson);
  parcel(1.83, -0.23, 0.64, crimson, pearl);

  const snowman = new THREE.Group();
  snowman.position.set(-1.71, -2.77, 0.99);
  snowman.rotation.y = 0.31;
  world.add(snowman);
  sphere(snowman, frost, 0, 0.53, 0, 0.66);
  sphere(snowman, frost, 0, 1.37, 0, 0.5);
  for (const x of [-0.17, 0.17]) sphere(snowman, coal, x, 1.43, 0.46, 0.05);
  for (const y of [0.48,0.74]) sphere(snowman, coal, 0, y, 0.63, 0.063);
  mesh(snowman, new THREE.ConeGeometry(0.085, 0.38, 12), paint(0xf96d04), 0, 1.3, 0.61).rotation.x = 1.55;
  mesh(snowman, new THREE.TorusGeometry(0.41, 0.1, 10, 32), crimson, 0, 1.06, 0).rotation.x = Math.PI / 2;
  mesh(snowman, cube, crimson, 0.26, 0.83, 0.53).scale.set(0.19, 0.62, 0.13);
  mesh(snowman, new THREE.ConeGeometry(0.47, 0.71, 24), crimson, 0, 2.02, 0).rotation.z = 0.26;
  sphere(snowman, pearl, -0.1, 2.38, 0, 0.13);
  mesh(snowman, new THREE.TorusGeometry(0.43, 0.087, 10, 32), frost, 0, 1.68, 0).rotation.x = Math.PI / 2;

  // One draw call each for the twinkling bulbs and the snow inside the globe.
  function particles(parent: THREE.Object3D, positions: Float32Array, light: boolean) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { time: { value: 0 }, size: { value: 1 }, bulb: { value: light } },
      vertexShader: `
        uniform float size, time;
        uniform bool bulb;
        varying float intensity;
        void main(){
          intensity = bulb ? .74 + .26*sin(time*3. + position.y*13. + position.x*4.) : .8;
          gl_PointSize = size * intensity;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        uniform bool bulb;
        varying float intensity;
        void main(){
          float r = length(gl_PointCoord - .5)*2.;
          float alpha = bulb ? pow(max(0.,1.-r),3.) + 1.-smoothstep(.09,.17,r) : 1.-smoothstep(.5,1.,r);
          gl_FragColor = vec4(bulb ? vec3(1.,.76,.35) : vec3(.88,.99,1.),alpha*intensity);
        }`,
    });
    parent.add(new THREE.Points(geometry, material));
    return { geometry, material };
  }
  const lights = particles(tree, new Float32Array(bulbs), true);
  const flakes = Array.from({length: 230}, () => ({
    r: Math.sqrt(Math.random()) * 3.9, a: Math.random() * tau,
    phase: Math.random(), speed: 0.04 + Math.random() * 0.09,
  }));
  const positions = new Float32Array(flakes.length * 3);
  const snow = particles(scene, positions, false);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let start = -Infinity, revealed = false, target = 0, frame = 0;
  function render(now: number) {
    const time = reduced.matches ? 0 : now / 1000;
    const progress = reduced.matches ? 1 : Math.min(1, (now - start) / 1750);
    const flash = Math.sin(progress * Math.PI);
    const spin = (1 - Math.cos(progress * Math.PI)) / 2;
    world.rotation.y = tau * spin + Math.sin(time * 0.64) * 0.19 + target * 0.27;
    world.scale.setScalar(1 - flash * 0.06);
    star.rotation.y = Math.sin(time * 1.3) * 0.48;
    starPaint.emissiveIntensity = 0.42 + flash + 0.18 * Math.sin(time * 2);
    glow.intensity = (revealed ? 5 : 3) + flash * 24;
    lights.material.uniforms.time.value = time + spin * 4;
    flakes.forEach(({r, a, phase, speed}, i) => {
      const angle = a + time * 0.16 + spin * tau * (1 + speed * 6);
      const extent = Math.sqrt(15.6 - r*r);
      positions[3*i] = Math.sin(angle) * r;
      positions[3*i+1] = 0.6 + extent * (1 - 2 * ((phase + time * speed + spin) % 1));
      positions[3*i+2] = Math.cos(angle) * r;
    });
    snow.geometry.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }
  function tick(now: number) {
    render(now);
    if (!reduced.matches && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function restart() {
    cancelAnimationFrame(frame);
    tick(performance.now());
  }
  function resize() {
    const width = Math.max(1, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)));
    renderer.setSize(width, width, false);
    lights.material.uniforms.size.value = width * 0.063;
    snow.material.uniforms.size.value = width * 0.009;
    render(performance.now());
  }
  function move(event: PointerEvent) {
    if (!reduced.matches) target = event.clientX / window.innerWidth - 0.5;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  reduced.addEventListener('change', restart);
  document.addEventListener('visibilitychange', restart);
  window.addEventListener('pointermove', move);
  resize();
  restart();
  return {
    animate(busy: boolean, open: boolean) {
      revealed = open;
      start = busy ? performance.now() : -Infinity;
      if (reduced.matches) render(performance.now());
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reduced.removeEventListener('change', restart);
      document.removeEventListener('visibilitychange', restart);
      window.removeEventListener('pointermove', move);
      const resources = new Set<THREE.BufferGeometry | THREE.Material>();
      scene.traverse(obj => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          resources.add(obj.geometry);
          resources.add(obj.material);
        }
      });
      resources.forEach(resource => resource.dispose());
      renderer.dispose();
    },
  };
}
