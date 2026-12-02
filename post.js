// Posprocesado en una sola pasada, para que el celular aguante: resplandor, color, viñeta,
// desenfoque de velocidad, tinte de Verity y distorsión al chocar.
import * as THREE from 'three';

const vertice = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const fragmento = /* glsl */`
uniform sampler2D mapa;
uniform vec2 texel;
uniform float velocidad, verity, golpe, tiempo;
varying vec2 vUv;

// lo que brilla (solo luces reales, faroles, neones, ventanas y faros por encima del cielo),
// tomado de versiones pequeñas de la imagen (los mipmaps ya vienen borrosos)
vec3 brillo(float nivel) {
  vec2 o = texel * exp2(nivel) * 0.85;
  vec3 s = textureLod(mapa, vUv + vec2(o.x, o.y), nivel).rgb + textureLod(mapa, vUv + vec2(-o.x, o.y), nivel).rgb
         + textureLod(mapa, vUv + vec2(o.x, -o.y), nivel).rgb + textureLod(mapa, vUv - o, nivel).rgb;
  vec3 prom = s * 0.25;
  float lum = dot(prom, vec3(0.2126, 0.7152, 0.0722));
  float umbral = 0.94;
  float suave = 0.12;
  float exceso = max(lum - umbral + suave, 0.0);
  float peso = (exceso * exceso) / (4.0 * suave + 0.0001);
  float aporte = max(lum - umbral, min(peso, max(lum - umbral + suave, 0.0)));
  return prom * (aporte / max(lum, 0.001));
}

void main() {
  vec2 d = vUv - 0.5;
  float borde = smoothstep(0.16, 0.7, length(d));
  vec3 c = textureLod(mapa, vUv, 0.0).rgb;
  if (golpe > 0.0) { // los colores se separan
    c.r = textureLod(mapa, vUv + d * golpe * 0.035, 0.0).r;
    c.b = textureLod(mapa, vUv - d * golpe * 0.035, 0.0).b;
  }
  if (velocidad > 0.0) { // los bordes se estiran hacia afuera; el centro queda nítido
    vec3 suma = c;
    for (int i = 1; i <= 5; i++) suma += textureLod(mapa, vUv - d * float(i) * 0.013 * velocidad * borde, 0.0).rgb;
    c = mix(c, suma / 6.0, borde);
  }
  c += (brillo(2.0) * 0.62 + brillo(4.0) * 0.55 + brillo(6.0) * 0.42);

  float luz = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(mix(vec3(luz), c, 1.16 - golpe * 0.9), 0.0);           // saturación
  c = pow(c / 0.18, vec3(1.06)) * 0.18;                           // contraste
  c *= 1.0 - 0.34 * smoothstep(0.34, 0.82, length(d));            // viñeta
  c += vec3(1.0, 0.62, 0.03) * verity * borde * (0.2 + 0.09 * sin(tiempo * 7.0));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

export function crearPost(renderer) {
  const destino = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
  });
  const material = new THREE.ShaderMaterial({
    vertexShader: vertice, fragmentShader: fragmento, depthTest: false, depthWrite: false,
    uniforms: { mapa: { value: destino.texture }, texel: { value: new THREE.Vector2() }, velocidad: { value: 0 }, verity: { value: 0 }, golpe: { value: 0 }, tiempo: { value: 0 } },
  });
  const cuadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  cuadro.frustumCulled = false;
  const fija = new THREE.OrthographicCamera();
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const tam = new THREE.Vector2();
  let activo = localStorage.getItem('homer.efectos') !== '0';
  return {
    activo: () => activo,
    alternar() { activo = !activo; localStorage.setItem('homer.efectos', activo ? '1' : '0'); },
    ajustar() {
      renderer.getDrawingBufferSize(tam);
      destino.setSize(tam.x, tam.y);
      material.uniforms.texel.value.set(1 / tam.x, 1 / tam.y);
    },
    // estado: { velocidad, verity, golpe } entre 0 y 1
    dibujar(escena, camara, { velocidad = 0, verity = 0, golpe = 0 } = {}) {
      if (!activo) return renderer.render(escena, camara);
      const u = material.uniforms;
      u.velocidad.value = quieto.matches ? 0 : velocidad;
      u.golpe.value = quieto.matches ? 0 : golpe;
      u.verity.value = verity;
      u.tiempo.value = performance.now() / 1000;
      renderer.setRenderTarget(destino);
      renderer.render(escena, camara);
      renderer.setRenderTarget(null);
      renderer.render(cuadro, fija);
    },
  };
}
