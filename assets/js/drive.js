import * as T from "./three.js";
const pi = Math.PI,
  tau = 2 * pi,
  smooth = T.MathUtils.smoothstep;
export function workshop(scene, camera, key, rim) {
  const group = (parent) => {
    const g = new T.Group();
    parent.add(g);
    return g;
  };
  const set = group(scene),
    drill = group(set),
    chuck = group(drill),
    bit = group(chuck),
    screw = group(set),
    plate = group(set);
  const grain = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 }, () => Math.random() * 255),
    256,
    256,
    T.RedFormat,
  );
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.repeat.set(6, 3);
  grain.needsUpdate = true;
  function finish(color, metalness, roughness, bumpScale = 0.001) {
    return new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      bumpMap: grain,
      bumpScale,
    });
  }
  const yellow = finish(0xffb000, 0.07, 0.33, 0.003),
    rubber = finish(0x17181b, 0.07, 0.54, 0.006),
    black = finish(0x252830, 0.45, 0.29),
    steel = finish(0xd1d9e2, 0.94, 0.2),
    dark = finish(0x525660, 0.89, 0.31),
    gold = finish(0xb79055, 0.9, 0.29);
  function part(g, geo, mat, x = 0, y = 0, z = 0) {
    const obj = new T.Mesh(geo, mat);
    obj.position.set(x, y, z);
    obj.castShadow = obj.receiveShadow = true;
    g.add(obj);
    return obj;
  }
  function turn(g, m, x, r, l, end = r, n = 64) {
    return part(g, new T.CylinderGeometry(end, r, l, n).rotateZ(-pi / 2), m, x);
  }
  function block(g, m, x, y, z, w, h, d, r = 0.05) {
    const shape = new T.Shape();
    shape.moveTo(-w / 2 + r, -h / 2 + r);
    shape.lineTo(w / 2 - r, -h / 2 + r);
    shape.lineTo(w / 2 - r, h / 2 - r);
    shape.lineTo(-w / 2 + r, h / 2 - r);
    shape.closePath();
    return part(
      g,
      new T.ExtrudeGeometry(shape, {
        depth: d - 2 * r,
        bevelSize: r,
        bevelThickness: r,
        bevelSegments: 4,
      }).center(),
      m,
      x,
      y,
      z,
    );
  }
  function radial(g, m, x, r, n, l, h, w) {
    const geo = new T.BoxGeometry(l, h, w);
    for (let i = 0; i < n; i++) {
      let a = (tau * i) / n;
      part(g, geo, m, x, r * Math.cos(a), r * Math.sin(a)).rotation.x = a;
    }
  }
  // Molded motor housing, vent fins, rubber overmold and reversible trigger.
  turn(drill, rubber, -1.52, 0.48, 0.28, 0.65);
  turn(drill, yellow, -1.25, 0.65, 0.32, 0.73);
  turn(drill, yellow, -0.48, 0.73, 1.24, 0.68);
  turn(drill, rubber, 0.19, 0.685, 0.09);
  turn(drill, yellow, 0.38, 0.69, 0.32, 0.61);
  turn(drill, black, 0.62, 0.615, 0.2, 0.55);
  radial(drill, rubber, -1.32, 0.69, 12, 0.27, 0.07, 0.085);
  for (const z of [-1, 1]) {
    block(drill, rubber, -0.42, 0, z * 0.68, 1.18, 0.49, 0.12, 0.055);
    for (let i = 0; i < 6; i++)
      block(
        drill,
        black,
        -0.84 + i * 0.16,
        0,
        z * 0.744,
        0.086,
        0.31,
        0.035,
        0.012,
      ).rotation.z = -0.28;
    for (let x of [-1.05, 0.16])
      for (let y of [-0.32, 0.32])
        part(
          drill,
          new T.CylinderGeometry(0.048, 0.048, 0.045, 6).rotateX(pi / 2),
          dark,
          x,
          y,
          z * 0.635,
        );
    block(
      drill,
      yellow,
      -0.53,
      -1.47,
      z * 0.306,
      0.54,
      1.75,
      0.1,
      0.045,
    ).rotation.z = -0.13;
  }
  block(drill, rubber, -0.54, -1.47, 0, 0.86, 2.18, 0.69, 0.16).rotation.z =
    -0.13;
  block(drill, yellow, -0.43, -0.64, 0, 1.24, 0.66, 0.97, 0.16);
  block(drill, rubber, 0.09, -0.91, 0, 0.45, 0.55, 0.59, 0.09).rotation.z =
    -0.17;
  block(drill, black, -0.08, -0.62, 0, 0.37, 0.17, 1.02, 0.055);
  for (let i = 0; i < 8; i++)
    block(
      drill,
      rubber,
      -0.53 - i * 0.017,
      -1.25 - i * 0.133,
      0,
      0.72,
      0.083,
      0.745,
      0.035,
    ).rotation.z = -0.22;
  block(drill, yellow, -0.47, -2.47, 0, 1.57, 0.48, 1.05, 0.14);
  block(drill, rubber, -0.32, -2.87, 0, 2.1, 0.77, 1.34, 0.13);
  block(drill, yellow, -0.32, -2.79, 0, 2.14, 0.45, 1.37, 0.1);
  block(drill, black, 0.685, -2.67, 0, 0.25, 0.22, 0.86, 0.055);
  for (let i = 0; i < 5; i++)
    block(drill, black, -1 + i * 0.21, -3.07, 0, 0.125, 0.2, 1.35, 0.03);
  turn(drill, rubber, 0.93, 0.565, 0.46);
  radial(drill, black, 0.91, 0.556, 18, 0.34, 0.06, 0.087);
  turn(drill, steel, 1.19, 0.53, 0.083);
  turn(chuck, black, 1.45, 0.48, 0.48, 0.43);
  radial(chuck, rubber, 1.45, 0.45, 48, 0.38, 0.035, 0.032);
  turn(chuck, dark, 1.81, 0.43, 0.26, 0.28);
  turn(chuck, steel, 1.973, 0.28, 0.075);
  turn(chuck, rubber, 2.02, 0.235, 0.035);
  radial(chuck, steel, 2.08, 0.129, 3, 0.19, 0.118, 0.118);
  turn(bit, dark, 2.45, 0.092, 0.75, 0.092, 6);
  turn(bit, steel, 2.87, 0.09, 0.11, 0.065, 6);
  turn(bit, steel, 3, 0.065, 0.16, 0.065, 6);
  // Right-handed thread. Four turns at 0.075 units per revolution.
  turn(screw, steel, 0, 0.18, 0.115);
  turn(screw, dark, -0.059, 0.068, 0.005, 0.068, 6);
  turn(screw, dark, 0.31, 0.084, 0.51);
  const helix = [];
  for (let i = 0; i <= 210; i++) {
    const a = (tau * i) / 30;
    helix.push(
      new T.Vector3(
        0.05 + (i * 0.075) / 30,
        0.09 * Math.cos(a),
        0.09 * Math.sin(a),
      ),
    );
  }
  part(
    screw,
    new T.TubeGeometry(new T.CatmullRomCurve3(helix), 210, 0.013, 5),
    steel,
  );
  block(plate, dark, 4.13, 0, 0, 1.37, 3.4, 2.3, 0.06);
  turn(plate, steel, 3.433, 0.24, 0.025);
  const bearing = group(scene),
    inner = group(bearing),
    outer = group(bearing),
    cage = group(bearing);
  function race(g, profile) {
    part(
      g,
      new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        112,
      ).rotateX(pi / 2),
      steel,
    );
  }
  race(outer, [
    [0.85, -0.25],
    [0.87, -0.27],
    [0.99, -0.27],
    [1.02, -0.24],
    [1.02, 0.24],
    [0.99, 0.27],
    [0.87, 0.27],
    [0.85, 0.25],
    [0.85, 0.09],
    [0.875, 0.055],
    [0.884, 0],
    [0.875, -0.055],
    [0.85, -0.09],
    [0.85, -0.25],
  ]);
  race(inner, [
    [0.47, -0.25],
    [0.49, -0.27],
    [0.61, -0.27],
    [0.63, -0.25],
    [0.63, -0.09],
    [0.605, -0.055],
    [0.596, 0],
    [0.605, 0.055],
    [0.63, 0.09],
    [0.63, 0.25],
    [0.61, 0.27],
    [0.49, 0.27],
    [0.47, 0.25],
    [0.47, -0.25],
  ]);
  for (const [g, r] of [
    [outer, 0.955],
    [inner, 0.54],
  ]) {
    for (let i = 0; i < 4; i++)
      part(
        g,
        new T.TorusGeometry(r + i * 0.006, 0.0016, 5, 100),
        dark,
        0,
        0,
        0.27,
      );
    for (let i = 0; i < 3; i++)
      part(
        g,
        new T.BoxGeometry(0.03, 0.009, 0.002),
        dark,
        r + 0.005,
        i * 0.019,
        0.271,
      );
  }
  const balls = [];
  for (let i = 0; i < 14; i++) {
    const a = (tau * i) / 14,
      b = a + pi / 14;
    const ball = part(
      cage,
      new T.SphereGeometry(0.144, 32, 22),
      steel,
      0.74 * Math.cos(a),
      0.74 * Math.sin(a),
    );
    balls.push(ball);
    part(
      cage,
      new T.CylinderGeometry(0.048, 0.048, 0.255, 18).rotateX(pi / 2),
      gold,
      0.74 * Math.cos(b),
      0.74 * Math.sin(b),
    );
  }
  for (const z of [-0.12, 0.12])
    part(cage, new T.TorusGeometry(0.74, 0.012, 8, 110), gold, 0, 0, z);
  function render(p, history, w, h) {
    const mobile = w < 850 && h > w;
    const u = history ? p : (p - 0.51) / 0.49;
    const q = Math.min(1, Math.max(0, p / 0.51));
    const center = new T.Vector3();
    let distance,
      azimuth,
      elevation,
      shift = mobile ? 0 : history ? 0.245 : -0.235;
    set.visible = !history && u < 0;
    const bridge = smooth(q, 0.88, 1);
    bearing.position.set(0, 0, 0);
    bearing.rotation.y = 0;
    bearing.scale.setScalar(1);
    plate.visible = screw.visible = q < 0.885;
    bearing.visible = !set.visible;
    if (set.visible) {
      // Align the bearing bore with the chuck before switching camera axes.
      bearing.visible = bridge > 0;
      bearing.rotation.y = pi / 2;
      bearing.position.x = 1.55;
      bearing.scale.setScalar(0.32 + 0.68 * bridge);
      inner.position.z = outer.position.z = 0;
      inner.rotation.z = outer.rotation.z = cage.rotation.z = 0;
      const drive = smooth(q, 0.58, 0.78),
        approach = smooth(q, 0.32, 0.58),
        withdraw = smooth(q, 0.78, 0.89),
        match = smooth(q, 0.89, 1);
      const zoom = smooth(q, 0.28, 0.57);
      drill.position.x =
        -0.95 * (1 - approach) + 0.3 * drive - 1.2 * withdraw - 7 * bridge;
      bit.position.x = 0.45 * (1 - smooth(q, 0.14, 0.34));
      screw.position.x = 3.064 + 0.3 * drive;
      screw.rotation.x = -tau * 4 * drive;
      chuck.rotation.x = screw.rotation.x + tau * smooth(q, 0.28, 0.54);
      plate.position.x = 8 * (1 - smooth(q, 0.23, 0.4)) + 9 * withdraw;
      screw.position.x += plate.position.x;
      center.set(-0.3 + 3.36 * zoom - 2.5 * withdraw, -1.18 * (1 - zoom), 0);
      center.x += 0.99 * bridge;
      distance = T.MathUtils.lerp(
        (9.8 - 6.75 * zoom) * (mobile ? 1.86 : 1.13),
        2.05 * (mobile ? 1.8 : 1),
        match,
      );
      azimuth =
        -0.64 +
        1.42 * smooth(q, 0, 0.29) -
        1.2 * zoom +
        1.99 * smooth(q, 0.83, 1);
      elevation = (0.25 - 0.22 * zoom) * (1 - match);
    } else {
      const spin = u * tau * 3,
        ratio = 0.144 / 0.74;
      // No-slip race contact at both tangencies. Ball spin is relative to its carrier.
      inner.rotation.z = spin;
      outer.rotation.z = -spin * 0.16;
      cage.rotation.z =
        ((1 - ratio) * spin + (1 + ratio) * outer.rotation.z) / 2;
      balls.forEach(
        (ball) =>
          (ball.rotation.z =
            ((-(1 - ratio) * (spin - outer.rotation.z)) / (2 * ratio)) *
            (1 + ratio)),
      );
      const macro = Math.exp(-((u - 0.52) ** 2) / 0.009);
      const split = history ? 0 : Math.exp(-((u - 0.805) ** 2) / 0.005);
      outer.position.z = -0.86 * split;
      inner.position.z = 0.86 * split;
      azimuth = 0.89 * Math.sin(u * tau) + 0.12 * split;
      elevation = 0.36 * Math.sin(u * pi);
      center.set(0.54 * macro, 0.39 * macro, 0);
      distance =
        (5.3 - 2.3 * macro + split * 0.85 - 3.25 * (1 - smooth(u, 0, 0.16))) *
        (mobile ? 1.8 : 1);
    }
    camera.position
      .set(
        Math.sin(azimuth) * distance,
        elevation * distance,
        Math.cos(azimuth) * distance,
      )
      .add(center);
    camera.lookAt(center);
    camera.fov = 36;
    camera.setViewOffset(w, h, w * shift, h * (mobile ? 0.235 : -0.025), w, h);
    camera.updateProjectionMatrix();
    key.position.set(5 * Math.sin(p * tau), 6, 4);
    rim.position.set(-4, 3, -4);
    rim.color.setHSL(history ? 0.09 : 0.61, 0.8, 0.68);
  }
  render.dispose = () => {
    grain.dispose();
    [yellow, rubber, black, steel, dark, gold].forEach((m) => m.dispose());
  };
  render.hide = () => {
    set.visible = false;
    bearing.visible = false;
  };
  return render;
}
