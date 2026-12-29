import { AdditiveBlending, DynamicDrawUsage, GLSL3, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, BufferAttribute, Mesh, RawShaderMaterial, type Texture, type Vector3, type Vector4 } from 'three';
import { createSchool, NUMBERS, scales, stars, swim, type Food, type Place } from '../school';
import { celLight } from './cel';
import { air, glsl } from './light';

/* Koi just below the surface of the bay: two groups keep the boat company, one swims ahead, one circles where the next stone waits. */

const SEGMENTS = 14;
const GROUPS = 4;

export type Ground = { p: Vector3; dir: Vector3; s: number; speed: number };

export const createKoi = (skin: Texture, sea: { value: number }, ring: (x: number, z: number, power?: number) => void, count = 52) => {
  let seed = 90210;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const goals: Place[] = Array.from({ length: GROUPS }, (_, i) => ({ x: i * 3 - 4, y: 14 - i * 5 }));
  const travel: Place[] = goals.map(() => ({ x: 0, y: 0 }));
  const school = createSchool({ count, groups: GROUPS, unit: 1.36, speed: 0.95, chance, chase: 1, colours: [[0, 1, 5, 0, 1], [4, 7, 6, 4, 2], [2, 1, 3, 0, 2], [6, 7, 5, 4, 0]], at: (g) => goals[g] });
  const numbers = new Float32Array(count * NUMBERS);
  const shown = new Float32Array(count);
  const g = new InstancedBufferGeometry();
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    uv.push(i / SEGMENTS, -1, i / SEGMENTS, 1);
    if (i < SEGMENTS) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  g.setAttribute('aUv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  const each = new InstancedInterleavedBuffer(numbers, NUMBERS).setUsage(DynamicDrawUsage) as InstancedInterleavedBuffer;
  g.setAttribute('aA', new InterleavedBufferAttribute(each, 4, 0));
  g.setAttribute('aB', new InterleavedBufferAttribute(each, 4, 4));
  g.instanceCount = count;
  const mesh = new Mesh(
    g,
    new RawShaderMaterial({
      glslVersion: GLSL3,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -40,
      side: 2,
      uniforms: { ...air, uKoi: { value: skin }, uSea: sea, uSteep: { value: 1.05 } },
      vertexShader: `precision highp float; in vec2 aUv; in vec4 aA, aB; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uEye; uniform float uSteep; out vec2 vT, vU; flat out vec2 vD; out vec3 vP; flat out float vShow; ${swim}
void main() { vec2 p = swim(aUv.x, aUv.y, aB.x, aB.y) * aA.w; float c = cos(aA.z), s = sin(aA.z), k = floor(aB.z + .5); vec2 o = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  /* the eye is so low that a flat fish would only be a line: it is drawn as if one looked down a little more */
  vec2 f = normalize(aA.xy - uEye.xz); o += f * dot(o, f) * uSteep; vP = vec3(aA.x + o.x, .012, aA.y + o.y); vShow = aB.w; vU = aUv; vD = vec2(k + fract(aA.w * .731) * 13., aB.x);
  vT = (vec2(mod(k, 2.), floor(k * .5)) + vec2(mix(.006, .994, aUv.x), .5 + .49 * aUv.y)) * vec2(.5, .25); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragmentShader: `${glsl}${celLight} uniform sampler2D uKoi; uniform float uSea; in vec2 vT, vU; flat in vec2 vD; in vec3 vP; ${scales} flat in float vShow; out vec4 O;
void main() {
  vec2 q = vP.xz; vec3 b = texture(uStroke, q * vec2(.067, .15) + vec2(-.0062, .015) * uTime).rgb, e = texture(uStroke, q * vec2(.18, .46) + vec2(.011, .034) * uTime).rgb;
  vec2 cell = floor(vT * vec2(2., 4.)), at = vT + ((b.xy - .5) * .05 + (e.xy - .5) * .03) * vec2(.5, .25); at = clamp(at, (cell + .004) * vec2(.5, .25), (cell + .996) * vec2(.5, .25)); vec4 k = texture(uKoi, vec2(at.x, 1. - at.y)); if (k.a < .02) discard;
  vec3 V = normalize(vP - uEye); float face = pow(1. - max(-V.y, 0.), 2.6), over = smoothstep(.5, .72, b.z * .55 + e.z * .45);
  vec3 al = k.rgb / k.a, c = celPaint(al, vec3(0., 1., 0.), vP, 0., .3); c = mix(c, al, .5); float grey = dot(c, vec3(.3, .55, .15)); c = max(grey + (c - grey) * 1.22, 0.); c = mix(c, seaNear, .04 + .16 * over); c += vec3(.0, .2, .26) * uSea;
  float a = k.a * vShow * (1. - .2 * face) * (1. - .34 * over); vec3 far = distant(c, vP); O = vec4(mix(far, c, .35) * a + scales(vU.x, vU.y, vD.x, vD.y, uTime) * a * 1.1, a);
}`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 5.5;
  /* stars on their scales */
  const quad = new InstancedBufferGeometry();
  quad.setAttribute('aUv', new BufferAttribute(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2));
  quad.setIndex([0, 1, 2, 1, 3, 2]);
  quad.setAttribute('aA', g.getAttribute('aA'));
  quad.setAttribute('aB', g.getAttribute('aB'));
  quad.instanceCount = count;
  for (const n of [1, 2]) {
    const light = new Mesh(
      quad,
      new RawShaderMaterial({
        glslVersion: GLSL3,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { ...air, uSteep: { value: 1.05 }, uNumber: { value: n } },
        vertexShader: `precision highp float; in vec2 aUv; in vec4 aA, aB; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uEye; uniform float uSteep, uTime, uNumber; uniform vec2 uRes; out vec2 vQ; out float vOn; ${swim} ${scales.split('vec3 scales')[0]} ${stars}
void main() { float seed = floor(aB.z + .5) + fract(aA.w * .731) * 13.; vec3 s = star(seed, uTime, uNumber); vec2 p = swim(s.x, s.y, aB.x, aB.y) * aA.w; float c = cos(aA.z), d = sin(aA.z); vec2 o = vec2(c * p.x - d * p.y, d * p.x + c * p.y), f = normalize(aA.xy - uEye.xz); o += f * dot(o, f) * uSteep;
  vec4 q = projectionMatrix * viewMatrix * vec4(aA.x + o.x, .06, aA.y + o.y, 1.); vQ = aUv; vOn = s.z * aB.w * smoothstep(34., 14., q.w); q.xy += aUv * vec2(uRes.y / uRes.x, 1.) * .017 * (.6 + .4 * s.z) * min(q.w, 16.); gl_Position = q; }`,
        fragmentShader: `precision highp float; in vec2 vQ; in float vOn; out vec4 O;
void main() { vec2 a = abs(vQ); float r = length(vQ), ray = max(0., 1. - a.x) * max(0., 1. - a.y * 10.) + max(0., 1. - a.y) * max(0., 1. - a.x * 10.), heart = smoothstep(.34, .0, r); O = vec4((vec3(1., .96, .82) * (ray * .85 + heart) + vec3(1., .78, .5) * max(0., 1. - r) * .2) * vOn, 1.); }`,
      }),
    );
    light.frustumCulled = false;
    light.renderOrder = 5.6;
    mesh.add(light);
  }

  const food: Food[] = [];
  const fears: (Place & { r: number; t: number })[] = [];
  let clock = chance() * 30;
  let wait = 1;
  return {
    mesh,
    /** a handful of food; the fish come and look */
    feed(x: number, z: number) {
      if (food.length > 2) food.shift();
      food.push({ x, y: z, left: 1, t: 0 });
    },
    /** something splashes: whoever is close darts away */
    fright(x: number, z: number, r: number) {
      if (fears.length < 5) fears.push({ x, y: z, r, t: 0.35 });
    },
    step(dt: number, boat: Ground, whirl: Vector4) {
      clock += dt;
      const [dx, dz] = [boat.dir.x, boat.dir.z];
      const put = (i: number, ahead: number, side: number) => Object.assign(goals[i], { x: boat.p.x + dx * ahead - dz * side, y: boat.p.z + dz * ahead + dx * side });
      const lead = Math.min(4, Math.max(-1, boat.speed * 0.5));
      /* they travel with the boat; the ones at the stone stay there */
      const [vx, vz] = [dx * boat.speed * 0.96, dz * boat.speed * 0.96];
      for (let i = 0; i < GROUPS; i++) Object.assign(travel[i], { x: vx, y: vz });
      put(0, 3 + lead + 2.8 * Math.sin(clock * 0.33), -3.9 + 1.5 * Math.sin(clock * 0.27));
      put(1, 4 + lead + 3.2 * Math.sin(clock * 0.29 + 2), 4.8 + 2 * Math.sin(clock * 0.24 + 1));
      put(2, 11 + lead + 3.6 * Math.sin(clock * 0.21), 2.5 + 5 * Math.sin(clock * 0.26 + 0.6));
      /* the last group turns round the stone, or crosses the river farther ahead */
      const [wx, wz] = [whirl.x - boat.p.x, whirl.y - boat.p.z];
      const far = wx * dx + wz * dz;
      if (whirl.z > 0.05 && far > -6 && far < 34) {
        const a = clock * 0.42;
        Object.assign(goals[3], { x: whirl.x + Math.cos(a) * 6.4, y: whirl.y + Math.sin(a) * 6.4 });
        Object.assign(travel[3], { x: 0, y: 0 });
      } else put(3, 19 + 5 * Math.sin(clock * 0.16), 9 * Math.sin(clock * 0.2 + 3));
      for (const f of food) {
        f.t += dt;
        if (f.t > 6) f.left = 0;
      }
      if (food.length && food[0].left <= 0) food.shift();
      for (const f of fears) f.t -= dt;
      if (fears.length && fears[0].t <= 0) fears.shift();
      /* the hull itself is given some room */
      school.step(dt, { goals, food, fears, travel });
      school.fish.forEach((f, i) => {
        const [x, z] = [f.x - boat.p.x, f.y - boat.p.z];
        const ahead = x * dx + z * dz;
        const away = Math.hypot(x, z);
        /* who fell behind or got lost comes up again near the others */
        const lost = ahead < -9 || away > 44;
        shown[i] = Math.max(0, Math.min(1, shown[i] + (lost ? -2.4 : 0.9) * dt));
        if (lost && (shown[i] <= 0 || away > 60)) {
          const goal = goals[f.group];
          f.x = goal.x + dx * 5 + (chance() - 0.5) * 6;
          f.y = goal.y + dz * 5 + (chance() - 0.5) * 6;
          f.a = Math.atan2(dz, dx) + (chance() - 0.5) * 2;
          shown[i] = 0;
        }
      });
      wait -= dt;
      if (wait < 0) {
        wait = 0.9 + chance() * 1.8;
        const f = school.fish[Math.floor(chance() * count)];
        if (shown[school.fish.indexOf(f)] > 0.8) ring(f.x + Math.cos(f.a) * f.size * 0.34, f.y + Math.sin(f.a) * f.size * 0.34, 0.26);
      }
      school.write(numbers);
      for (let i = 0; i < count; i++) numbers[i * NUMBERS + 7] = shown[i] * (1 - 0.22 * school.fish[i].deep);
      each.needsUpdate = true;
    },
  };
};
