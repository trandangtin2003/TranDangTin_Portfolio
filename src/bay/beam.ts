import { AdditiveBlending, GLSL3, Mesh, PlaneGeometry, RawShaderMaterial } from 'three';
import { air, glsl } from './light';

/** A column of lantern light over the next whirlpool: this way, please. */
export const createBeam = () => {
  const on = { value: 0 };
  const mesh = new Mesh(
    new PlaneGeometry(5, 10).translate(0, 5, 0),
    new RawShaderMaterial({
      glslVersion: GLSL3,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { ...air, uOn: on },
      /* it always faces the visitor, but stands upright */
      vertexShader: `precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uFlip; in vec3 position; out vec2 vQ; out vec3 vP; void main() { vec3 side = normalize(vec3(viewMatrix[0].x, 0., viewMatrix[2].x)); vec3 w = modelMatrix[3].xyz + side * position.x + vec3(0., position.y * uFlip, 0.); vQ = position.xy; vP = vec3(w.x, w.y * uFlip, w.z); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      fragmentShader: `${glsl}
uniform float uOn; in vec2 vQ; in vec3 vP; out vec4 O;
void main() {
  float y = vQ.y / 10., w = 1. + y * .5, x = vQ.x / w; vec3 b = texture(uStroke, vec2(x * .12 + .3, vQ.y * .03 - uTime * .035)).rgb;
  float k = (exp(-x * x * 5.5) * .55 + exp(-x * x * 1.15) * .4) * pow(1. - y, 1.5) * (.72 + .56 * smoothstep(.35, .7, b.x * .6 + b.z * .4)) * smoothstep(0., .02, y);
  /* sparks climb inside it */
  float m = 0.; for (int i = 0; i < 9; i++) { float f = float(i), t = fract(uTime * (.06 + .025 * h1(vec2(f, 3.))) + h1(vec2(f, 1.))); vec2 p = vec2((h1(vec2(f, 7.)) - .5) * 2.1 + sin(uTime * .9 + f * 2.) * .16, t * 8.); float d = length(vQ - p); m += smoothstep(.085, .02, d) * sin(t * 3.14) + exp(-d * d * 34.) * .3 * sin(t * 3.14); }
  float night = .5 + .5 * uStars; O = vec4((mix(vec3(1., .66, .3), vec3(1., .86, .56), exp(-x * x * 7.)) * k * (.74 + .3 * night) + vec3(1., .88, .56) * m * .9) * uOn * exp(-distance(vP, uEye) * .008), 1.);
}`,
    }),
  );
  mesh.renderOrder = 8;
  mesh.frustumCulled = false;
  return { mesh, on };
};
