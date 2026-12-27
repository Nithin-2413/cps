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
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.1, 90),
    root = new T.Group();
  scene.add(root);
  const groups = Array.from({ length: 4 }, () => new T.Group());
  root.add(...groups);
  const mats = groups.map(
    () =>
      new T.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          time: { value: 0 },
          blue: { value: 0 },
          focus: { value: 0 },
        },
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
  );
  const lines = groups.map(
    () => new T.LineBasicMaterial({ transparent: true }),
  );
  function part(id, geo, x = 0, y = 0, z = 0, edge = true) {
    const m = new T.Mesh(geo, mats[id]);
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
  // time, normalized screen centre, distance, yaw, roll, field of view
  const poses = [
    [0, 0.65, 0.63, 6, -0.58, 0.72, 31],
    [1, 0.69, 0.53, 11.6, -0.42, 0.71, 36],
    [2, 0.64, 0.47, 4.55, -0.2, 1.12, 32],
    [3, 0.32, 0.5, 7.8, 1.21, 0.31, 42],
    [4, 0.28, 0.51, 17, 0.52, 0.54, 34],
    [5, 0.28, 0.51, 18, -0.52, 0.3, 34],
    [6, 0.53, 0.5, 5, -0.97, 0.82, 38],
  ];
  const phone = [
    [0, 0.65, 0.32, 7, -0.65, 0.72, 34],
    [1, 0.5, 0.31, 14, -0.52, 0.68, 43],
    [2, 0.51, 0.26, 5.6, -0.15, 0.58, 40],
    [3, 0.5, 0.29, 10, 1.28, 0.2, 42],
    [4, 0.5, 0.275, 20, 0.55, 0.42, 42],
    [5, 0.5, 0.27, 21, -0.44, 0.4, 42],
    [6, 0.5, 0.42, 7, -0.8, 0.72, 38],
  ];
  function draw(t, angle, focus, spread) {
    if (w !== canvas.clientWidth || h !== canvas.clientHeight) {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      renderer.setPixelRatio(
        Math.min(devicePixelRatio, 1.6, Math.sqrt(2500000 / (w * h))),
      );
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
    }
    const component = !!canvas.closest(".bench"),
      mobile = !component && w < 850,
      keys = mobile ? phone : poses,
      k = Math.min(5, Math.floor(t)),
      u = t - k,
      e = u * u * (3 - 2 * u);
    const [, x, y, d, yaw, roll, fov] = keys[k].map(
      (v, i) => v + (keys[k + 1][i] - v) * e,
    );
    camera.position.z = component
      ? Math.max(12, 14 / camera.aspect)
      : d *
        (mobile
          ? Math.max(1, 0.53 / camera.aspect)
          : Math.max(1, 1.52 / camera.aspect));
    camera.fov = fov;
    camera.setViewOffset(
      w,
      h,
      component ? 0 : w * (0.5 - x),
      component ? 0 : h * (0.5 - y),
      w,
      h,
    );
    camera.updateProjectionMatrix();
    root.rotation.set(t * 2.8, yaw + angle, roll, "ZYX");
    const blue =
      T.MathUtils.smoothstep(t, 3.35, 4.1) *
      (1 - T.MathUtils.smoothstep(t, 5, 6));
    const gap = (spread ?? T.MathUtils.smoothstep(t, 4.05, 4.9)) * blue;
    groups[2].position.x = -gap * 1.42;
    groups[3].position.x = gap * 1.42;
    mats.forEach((m, i) => {
      const selected = focus === Math.min(2, i);
      m.uniforms.time.value = t * 1.6;
      m.uniforms.blue.value = blue;
      m.uniforms.focus.value = +selected;
      lines[i].opacity = blue * (selected ? 0.95 : 0.36);
      lines[i].color.set(selected ? 0xcdeaff : 0x6994c4);
      lines[i].visible = blue > 0;
    });
    renderer.render(scene, camera);
  }
  addEventListener("pagehide", (e) => {
    if (!e.persisted) {
      scene.traverse((o) => o.geometry?.dispose());
      [...lines, ...mats].forEach((m) => m.dispose());
      renderer.dispose();
    }
  });
  return draw;
}
