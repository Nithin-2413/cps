import * as T from "./three.js";
import { create, vertexShader, fragmentShader } from "./rotor.js?v=8";
export function study(canvas, kind) {
  if (kind === "rotor") {
    const draw = create(canvas);
    return (t) => draw(1 + t * 0.4, t * 3, 0, 0);
  }
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  const scene = new T.Scene(),
    root = new T.Group(),
    camera = new T.PerspectiveCamera(34, 1, 0.1, 45);
  scene.add(root);
  const mat = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    side: T.DoubleSide,
    uniforms: { time: { value: 0 }, blue: { value: 0 }, focus: { value: 0 } },
  });
  const tau = Math.PI * 2;
  function mesh(geo, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(geo, mat);
    root.add(m);
    m.position.set(x, y, z);
    return m;
  }
  function tube(r, l, y, b = r) {
    mesh(new T.CylinderGeometry(r, b, l, 80), 0, y);
  }
  function ring(r, w, y) {
    mesh(new T.TorusGeometry(r, w, 12, 80), 0, y).rotation.x = Math.PI / 2;
  }
  function repeat(count, r, geo, y) {
    const m = new T.InstancedMesh(geo, mat, count);
    const helper = new T.Object3D();
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count;
      helper.position.set(r * Math.sin(a), y, r * Math.cos(a));
      helper.rotation.y = a;
      helper.updateMatrix();
      m.setMatrixAt(i, helper.matrix);
    }
    root.add(m);
  }
  if (kind === "filter" || kind === "motor") {
    tube(0.86, 3, 0);
    repeat(
      kind === "filter" ? 80 : 32,
      0.92,
      new T.BoxGeometry(0.035, 2.88, 0.24),
      0,
    );
    for (const side of [-1, 1]) {
      tube(1.09, 0.17, 1.5 * side);
      ring(1.04, 0.045, 1.59 * side);
      if (kind === "motor") {
        tube(0.34, 0.84, side * 1.85);
        repeat(8, 0.86, new T.CylinderGeometry(0.06, 0.1, 0.06, 6), 1.6 * side);
      } else ring(0.8, 0.1, side * 1.61);
    }
  } else if (kind === "wheel" || kind === "flange") {
    const wheel = kind === "wheel",
      r = wheel ? 1.66 : 1.48;
    const outline = new T.Shape();
    outline.absarc(0, 0, r, 0, tau, false);
    function hole(x, y, radius) {
      const path = new T.Path();
      path.absarc(x, y, radius, 0, tau, true);
      outline.holes.push(path);
    }
    hole(0, 0, wheel ? 1.46 : 0.65);
    if (!wheel)
      for (let i = 0; i < 8; i++)
        hole(
          1.18 * Math.sin((i * tau) / 8),
          1.18 * Math.cos((i * tau) / 8),
          0.13,
        );
    const plate = new T.ExtrudeGeometry(outline, {
      depth: wheel ? 0.94 : 0.32,
      bevelSize: 0.023,
      bevelThickness: 0.03,
      bevelSegments: 3,
      curveSegments: 48,
    }).rotateX(-Math.PI / 2);
    mesh(plate, 0, -0.47);
    if (wheel) {
      repeat(10, 0.89, new T.BoxGeometry(0.15, 0.24, 1.32), 0.27);
      tube(0.5, 0.43, 0.24);
      repeat(5, 0.3, new T.CylinderGeometry(0.067, 0.067, 0.11, 6), 0.49);
      ring(1.6, 0.08, 0.48);
    } else {
      ring(0.8, 0.09, -0.12);
      ring(0.73, 0.06, -0.49);
    }
  } else if (kind === "nozzle") {
    tube(0.61, 1.64, -0.5);
    tube(0.45, 1.34, 0.99, 0.81);
    tube(0.82, 0.21, 0.32);
    for (let i = 0; i < 9; i++) ring(0.61, 0.045, -1.26 + i * 0.09);
    ring(0.36, 0.075, 1.65);
    ring(0.16, 0.08, 1.67);
  } else {
    tube(0.88, 1.66, -0.5);
    tube(0.53, 0.86, 0.75, 0.88);
    repeat(56, 0.88, new T.BoxGeometry(0.042, 1.32, 0.05), -0.5);
    repeat(3, 0.25, new T.BoxGeometry(0.22, 0.65, 0.21), 1.42);
    ring(0.82, 0.08, 0.35);
    ring(0.82, 0.06, -1.28);
  }
  let w, h;
  addEventListener("pagehide", (e) => {
    if (!e.persisted) {
      root.children.forEach((m) => {
        m.geometry.dispose();
        m.dispose?.();
      });
      mat.dispose();
      renderer.dispose();
    }
  });
  return (t) => {
    if (w !== canvas.clientWidth || h !== canvas.clientHeight) {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const distance = (9.6 - 2.5 * Math.sin(t * Math.PI)) * Math.max(1, h / w);
    const orbit = (t - 0.5) * (kind === "wheel" ? -1.7 : 1.6);
    camera.position.set(
      distance * Math.sin(orbit),
      1.6 * Math.cos(t * Math.PI),
      distance * Math.cos(orbit),
    );
    camera.lookAt(0, 0, 0);
    root.rotation.set(
      (kind === "wheel" || kind === "flange" ? 1.12 : 0.1) + t * 0.74,
      t * 4,
      -0.6 + t,
    );
    mat.uniforms.time.value = t * 3;
    renderer.render(scene, camera);
  };
}
