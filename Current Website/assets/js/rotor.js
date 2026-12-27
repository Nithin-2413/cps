import { workshop } from "./drive.js";
import * as T from "./three.js";
const PI = Math.PI;
// Studio strip lights sampled along reflection vectors, with fine lathe marks.
export const vertexShader = `
varying vec3 n,v,p;
void main(){
 vec4 local=vec4(position,1.);
 vec3 localNormal=normal;
 #ifdef USE_INSTANCING
 local=instanceMatrix*local;
 localNormal=mat3(instanceMatrix)*normal;
 #endif
 vec4 a=modelViewMatrix*local;
 n=normalMatrix*localNormal;v=a.xyz;p=local.xyz;
 gl_Position=projectionMatrix*a;
}`;
export const fragmentShader = `
varying vec3 n,v,p;
uniform float time,blue,focus;
float strip(float x,float w){return exp(-x*x/w);}
void main(){
 vec3 N=normalize(n),V=normalize(-v),R=reflect(-V,N);
 float fres=pow(1.-abs(dot(N,V)),3.);
 float x=R.x*.8+R.y*.54+R.z*.21+.22*sin(time);
 float y=R.y-.43*R.x+.15*cos(time*.72);
 float grain=fract(sin(dot(floor(p*vec3(620.,200.,200.)),vec3(31.2,12.2,8.1)))*1782.);
 float grooves=sin(1350.*(p.x+.35*length(p.yz)));
 vec3 c=vec3(.085,.104,.14)+vec3(.36,.39,.44)*strip(x+.24,.09)
 +vec3(.86,.92,1.)*strip(x+.3,.006)+vec3(.65,.7,.79)*strip(y-.52,.035)
 +vec3(.96,.95,.93)*strip(y-.59,.0017)+vec3(.32,.41,.7)*strip(x-.68,.018)
 +vec3(.26,.38,.65)*fres;
 c*=.75+.09*grain+.056*grooves;
 c*=.64+.36*smoothstep(.66,1.17,length(p.yz));
 c=mix(c,c*vec3(.26,.43,.67)+vec3(.02,.06,.12)*focus,blue);
 gl_FragColor=vec4(c,1.);
}`;
export function create(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const low =
    innerWidth < 700 ||
    (info &&
      /swiftshader|llvmpipe/i.test(
        gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
      ));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.1, 90),
    root = new T.Group();
  scene.add(root);
  const groups = Array.from({ length: 4 }, () => new T.Group());
  root.add(...groups);
  // Reflect a procedural studio of long softboxes and a cool overhead strip.
  const studio = new T.Scene();
  studio.background = new T.Color(0x151b27);
  function softbox(x, y, z, w, h, intensity, color) {
    const panel = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        color: new T.Color(color).multiplyScalar(intensity),
        side: T.DoubleSide,
      }),
    );
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    studio.add(panel);
  }
  softbox(1, 6, 1, 18, 2.6, 5, 0xf4f7ff);
  softbox(-6, 1, 2, 1.5, 15, 4, 0xa4c7ff);
  softbox(6, 0, 1, 2, 15, 4, 0xf0efff);
  softbox(0, -6, -3, 15, 1, 4, 0x718ab9);
  softbox(0, 1, -6, 14, 3, 5, 0x8daaff);
  softbox(0, -3, 7, 12, 0.65, 2, 0xffffff);
  const pmrem = new T.PMREMGenerator(renderer);
  const env = pmrem.fromScene(studio, 0.025, 0.1, 40);
  pmrem.dispose();
  studio.children.forEach((o) => {
    o.geometry.dispose();
    o.material.dispose();
  });
  scene.environment = env.texture;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const key = new T.DirectionalLight(0xf2f6ff, 3);
  key.position.set(4, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(low ? 512 : 1024, low ? 512 : 1024);
  Object.assign(key.shadow.camera, {
    left: -5,
    right: 5,
    top: 5,
    bottom: -5,
    near: 0.1,
    far: 22,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.009;
  const rim = new T.DirectionalLight(0x6089ff, 4);
  rim.position.set(-3, 3, -4);
  scene.add(key, rim);
  const mats = groups.map((_, i) => {
    const steel = new T.MeshStandardMaterial({
      metalness: 0.91,
      roughness: i === 0 ? 0.24 : 0.18,
      color: 0xb8c3d6,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    steel.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec3 lathe;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n lathe=position;",
        );
      shader.fragmentShader =
        "varying vec3 lathe;\n" +
        shader.fragmentShader.replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\n roughnessFactor+=.026*sin(900.*(lathe.x+.3*length(lathe.yz)))+.013*fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*4375.);",
        );
    };
    return steel;
  });
  const lines = groups.map(
    () => new T.LineBasicMaterial({ transparent: true }),
  );
  function part(id, geo, x = 0, y = 0, z = 0, edge = true) {
    const m = new T.Mesh(geo, mats[id]);
    m.castShadow = m.receiveShadow = true;
    groups[id].add(m);
    m.position.set(x, y, z);
    if (edge)
      m.add(new T.LineSegments(new T.EdgesGeometry(geo, 18), lines[id]));
  }
  // Parametric helical profile with rolled edges and separate end faces.
  const N = 200,
    M = 110,
    verts = [],
    indices = [],
    curves = [];
  for (let j = 0; j <= M; j++) {
    const x = 4.4 * (j / M - 0.5),
      ring = [];
    for (let i = 0; i < N; i++) {
      const a = (2 * PI * i) / N,
        b = a + x * 0.69,
        r =
          1.08 +
          0.28 * Math.tanh(1.45 * Math.cos(5 * a)) -
          (j === 0 || j === M ? 0.025 : 0);
      const point = [x, r * Math.cos(b), r * Math.sin(b)];
      verts.push(...point);
      ring.push(new T.Vector3(...point));
      if (j < M) {
        const k = j * N + i,
          q = j * N + ((i + 1) % N);
        indices.push(k, q, k + N, q, q + N, k + N);
      }
    }
    if (j % 10 === 0)
      curves.push(
        new T.LineLoop(new T.BufferGeometry().setFromPoints(ring), lines[0]),
      );
    if (!j || j === M) {
      const shape = new T.Shape(ring.map((p) => new T.Vector2(p.y, p.z)));
      const cap = new T.ShapeGeometry(shape).rotateY(PI / 2).rotateX(PI / 2);
      if (!j) cap.scale(-1, 1, 1);
      part(0, cap, x);
    }
  }
  const body = new T.BufferGeometry();
  body.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  body.setIndex(indices);
  body.computeVertexNormals();
  part(0, body, 0, 0, 0, false);
  for (let i = 0; i < N; i += 5) {
    const points = Array.from({ length: M + 1 }, (_, j) =>
      new T.Vector3().fromArray(verts, 3 * (j * N + i)),
    );
    curves.push(
      new T.Line(new T.BufferGeometry().setFromPoints(points), lines[0]),
    );
  }
  groups[0].add(...curves);
  function turned(id, profile, sign) {
    const geo = new T.LatheGeometry(
      profile.map(([r, x]) => new T.Vector2(r, x)),
      80,
    ).rotateZ((-sign * PI) / 2);
    part(id, geo);
  }
  for (const sign of [-1, 1]) {
    const g = sign < 0 ? 2 : 3;
    turned(
      1,
      [
        [0.58, 2.16],
        [0.58, 2.24],
        [0.54, 2.28],
        [0.48, 2.28],
        [0.48, 2.91],
        [0.46, 2.94],
        [0.4, 2.94],
        [0.4, 3.18],
        [0.38, 3.2],
        [0.34, 3.2],
        [0.34, 3.76],
        [0.32, 3.78],
        [0.15, 3.78],
        [0.13, 3.76],
        [0.13, 3.44],
        [0, 3.44],
      ],
      sign,
    );
    for (const r of [0.49, 0.86])
      turned(
        g,
        [
          [r, 2.32],
          [r + 0.11, 2.32],
          [r + 0.13, 2.34],
          [r + 0.13, 2.77],
          [r + 0.11, 2.79],
          [r, 2.79],
          [r, 2.32],
        ],
        sign,
      );
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8;
      part(
        g,
        new T.SphereGeometry(0.123, 20, 14),
        sign * 2.56,
        0.74 * Math.cos(a),
        0.74 * Math.sin(a),
        false,
      );
    }
    for (let i = 0; i < 8; i++)
      part(
        1,
        new T.TorusGeometry(0.133, 0.009, 6, 40).rotateY(PI / 2),
        sign * (3.48 + i * 0.036),
        0,
        0,
        false,
      );
  }
  let w, h;
  // Each row is one scroll boundary. Lens shift stays independent of camera orbit.
  // Centre x/y, radius, yaw, roll, FOV, orbit azimuth, axial rotation.
  const poses = [
    [0.716, 0.48, 11.7, 0.54, 0.73, 33, 0, 0.34],
    [0.69, 0.5, 10.3, -0.6, 0.14, 39, 0.24, 2.3],
    [0.69, 0.49, 9.6, -0.35, -0.26, 40, 0.75, 2.3 + 2 * PI],
    [0.74, 0.5, 4.7, -0.15, 1.03, 32, 0.12, 10.2],
    [0.285, 0.49, 10.7, 0.83, 0.48, 39, -0.34, 12.5],
    [0.29, 0.5, 17, 0.3, 0.26, 35, 1.32, 16.6],
    [0.72, 0.5, 11.6, 0.5, 0.84, 36, -0.12, 19.5],
  ];
  const phone = [
    [0.5, 0.3, 16, 41],
    [0.5, 0.31, 16, 45],
    [0.5, 0.31, 15, 46],
    [0.5, 0.27, 6, 40],
    [0.5, 0.3, 13, 42],
    [0.5, 0.265, 21, 44],
    [0.5, 0.285, 16, 42],
  ];
  const grid = new T.GridHelper(70, 70, 0x89bdff, 0x5682bf);
  grid.position.y = -2.65;
  grid.material.transparent = true;
  grid.material.depthWrite = false;
  scene.add(grid);
  const target = new T.Vector3();
  let work;
  function draw(t, angle, focus, spread) {
    if (w !== canvas.clientWidth || h !== canvas.clientHeight) {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      renderer.setPixelRatio(
        Math.min(
          devicePixelRatio,
          1.6,
          Math.sqrt((low ? 740000 : 2500000) / (w * h)),
        ),
      );
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
    }
    const component = !!canvas.closest(".bench"),
      mobile =
        !component &&
        w < 850 &&
        !(canvas.closest(".rolling") && w > h && h <= 585),
      k = Math.min(5, Math.floor(t)),
      u = t - k,
      e = u * u * (3 - 2 * u);
    let [x, y, d, yaw, roll, fov, orbit, spin] = poses[k].map((v, i) =>
      T.MathUtils.lerp(v, poses[k + 1][i], e),
    );
    // Clear the foreground copy before the two cross-stage traversals finish.
    if (k === 3 || k === 5) {
      const pan = T.MathUtils.smoothstep(u, 0, 0.52);
      x = T.MathUtils.lerp(poses[k][0], poses[k + 1][0], pan);
      if (k === 3) d = T.MathUtils.lerp(poses[k][2], poses[k + 1][2], pan);
    }
    // Uniform angular travel through the full revolution.
    spin = T.MathUtils.lerp(poses[k][7], poses[k + 1][7], u);
    if (mobile)
      [x, y, d, fov] = phone[k].map((v, i) =>
        T.MathUtils.lerp(v, phone[k + 1][i], e),
      );
    const reel = canvas.closest(".rolling");
    const history = reel?.id === "legacy";
    const closing = !!reel || !!canvas.closest(".finale");
    const sweep = Math.sin(angle * Math.PI * 2);
    const passage = T.MathUtils.smoothstep(Math.abs(angle - 0.5), 0.5, 0.85);
    const auxiliary = component || closing;
    if (auxiliary) orbit = 0;
    groups.forEach((group, i) => (group.visible = !closing || i === 2));
    const radius = reel
      ? T.MathUtils.lerp((mobile ? 8.1 : 5.3) + sweep * 0.8, 1.25, passage)
      : closing
        ? mobile
          ? 6.4
          : 4.5
        : component
          ? Math.max(12, 14 / camera.aspect)
          : d * Math.max(1, (mobile ? 0.53 : 1.52) / camera.aspect);
    target.set(0, 0, 0);
    camera.position.set(
      radius * Math.sin(orbit),
      auxiliary ? 0 : 0.68 * Math.sin(t * 1.8),
      radius * Math.cos(orbit),
    );
    camera.lookAt(target);
    grid.visible = !auxiliary && t > 3.55 && t < 5.65;
    grid.material.opacity =
      0.32 *
      T.MathUtils.smoothstep(t, 3.55, 4.5) *
      (1 - T.MathUtils.smoothstep(t, 5, 5.65));
    camera.fov = fov;
    camera.setViewOffset(
      w,
      h,
      reel
        ? w * (mobile ? 0 : history ? 0.245 : -0.235) * (1 - passage)
        : closing
          ? w * (mobile ? 0 : -0.24)
          : component
            ? 0
            : w * (0.5 - x),
      reel
        ? h * (mobile ? 0.23 : -0.035) * (1 - passage)
        : closing
          ? h * (mobile ? 0.24 : 0)
          : component
            ? 0
            : h * (0.5 - y),
      w,
      h,
    );
    camera.updateProjectionMatrix();
    root.rotation.set(spin, yaw + angle, roll, "ZYX");
    const blue =
      T.MathUtils.smoothstep(t, 3.87, 4.52) *
      (1 - T.MathUtils.smoothstep(t, 5, 5.56));
    const gap = (spread ?? T.MathUtils.smoothstep(t, 4.4, 4.95)) * blue;
    if (closing) root.rotation.set(t, 1.22 + angle * 0.62, roll, "ZYX");
    if (reel)
      root.rotation.set(
        angle * 8,
        (history ? -1 : 1) *
          T.MathUtils.lerp(1.25 + 0.83 * sweep, PI / 2, passage),
        angle * 2,
        "ZYX",
      );
    groups[2].position.x = closing ? 2.56 : -gap * 1.42;
    groups[3].position.x = gap * 1.42;
    key.position.set(4 * Math.cos(t * 1.4), 6, 4 + 2 * Math.sin(t));
    rim.position.set(-4, 2 + 3 * Math.sin(t * 1.6), -4);
    rim.color.setHSL(0.61 - 0.53 * Math.exp(-5 * (t - 3) ** 2), 0.72, 0.68);
    renderer.toneMappingExposure =
      0.77 +
      0.44 * T.MathUtils.smoothstep(t, 0, 0.95) +
      0.2 * Math.sin(t * 2.3);
    if (reel) {
      key.position.set(6 * sweep, 4, 5);
      rim.color.setHSL(history ? 0.08 : 0.6, 0.88, 0.64);
      renderer.toneMappingExposure = 1.23 + 0.18 * sweep;
    }
    mats.forEach((m, i) => {
      const selected = focus === Math.min(2, i);
      m.color
        .set(i === 0 ? 0xc7cede : 0x96a1b6)
        .lerp(new T.Color(selected ? 0x184372 : 0x0c1a32), blue);
      m.envMapIntensity = (1 - 0.83 * blue) * (i === 0 ? 1 : 0.88);
      lines[i].opacity = blue * (selected ? 0.95 : 0.36);
      lines[i].color.set(selected ? 0xcdeaff : 0x6994c4);
      lines[i].visible = blue > 0;
    });
    root.visible = !reel;
    if (reel) {
      work ??= workshop(scene, camera, key, rim);
      work(angle, history, w, h);
    } else if (work) work.hide();
    renderer.render(scene, camera);
    if (location.search.includes("verify"))
      canvas.dataset.render = JSON.stringify({
        t,
        spin,
        orbit,
        radius,
        light: renderer.toneMappingExposure,
        triangles: renderer.info.render.triangles,
        frame: renderer.info.render.frame,
      });
  }
  addEventListener("pagehide", (e) => {
    if (!e.persisted) {
      scene.traverse((o) => o.geometry?.dispose());
      [...lines, ...mats].forEach((m) => m.dispose());
      work?.dispose();
      key.shadow.dispose();
      env.dispose();
      renderer.dispose();
    }
  });
  return draw;
}
