// O nome escrito com os mesmos pontos de fabiorsjunior.com.br. WebGL puro, sem bibliotecas.
// Depois de formado, uma luz passa devagar pelo nome. Só anima com o nome na tela.
// Sem WebGL, fica o título comum.
(() => {
'use strict';
const nome = () => innerWidth < 640 ? 'Fabio|Romero' : 'Fabio Romero';   // "|" quebra a linha
const TROCA = 2.4;                                                     // segundos
const tela = document.getElementById('pontos');
const gl = tela.getContext('webgl', {alpha: true, premultipliedAlpha: false, antialias: false});
if (!gl) return;
const parado = matchMedia('(prefers-reduced-motion:reduce)').matches;
const T = innerWidth < 640 ? 3000 : 6000, SOLTOS = Math.round(T * .08);  // soltos: poeira em volta da palavra
const lapis = document.createElement('canvas').getContext('2d', {willReadFrequently: true});

// a conta de cada ponto é feita na placa de vídeo; o processador só entra na troca de palavra
const VERT = `attribute vec4 a;attribute vec4 b;attribute vec2 s;uniform vec2 L;uniform float p,t,r;varying vec2 v;
void main(){
  float e=clamp(p*1.5-s.x*.5,0.,1.);e=e*e*(3.-2.*e);
  vec2 q=mix(a.xy,b.xy,e);float voo=sin(3.14159*e);
  q+=voo*r*vec2(cos(s.y*6.28+q.y*.012),sin(s.y*12.57+q.x*.012))*(14.+34.*s.x);
  float alfa=mix(a.z,b.z,e);
  q+=vec2(sin(t*.7+s.y*40.),cos(t*.6+s.x*40.))*(alfa<.5?9.:.9);
  float brilho=.5+.5*sin(q.x*.008-t*1.1+q.y*.005);
  v=vec2(brilho*brilho*(3.-2.*brilho),alfa*(1.-.35*voo));
  gl_Position=vec4(q.x/L.x*2.-1.,1.-q.y/L.y*2.,0,1);
  gl_PointSize=mix(a.w,b.w,e)*r*(alfa<.5?.8:1.)+1.;
}`;
const FRAG = `precision mediump float;varying vec2 v;void main(){float d=length(gl_PointCoord-.5);
  gl_FragColor=vec4(mix(vec3(.06,.45,.43),vec3(.78,1.,.95),v.x),v.y*smoothstep(.5,.32,d));}`;
const prog = gl.createProgram();
[[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([tipo, fonte]) => {
  const o = gl.createShader(tipo); gl.shaderSource(o, fonte); gl.compileShader(o); gl.attachShader(prog, o); });
gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
gl.useProgram(prog);
const lugar = {}, u = n => lugar[n] || (lugar[n] = gl.getUniformLocation(prog, n));
const pilha = (nome, n) => { const buf = gl.createBuffer(), i = gl.getAttribLocation(prog, nome); gl.enableVertexAttribArray(i);
  return d => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); }; };
const envia = {a: pilha('a', 4), b: pilha('b', 4), s: pilha('s', 2)};
envia.s(Float32Array.from({length: T * 2}, Math.random));
gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

let L = 0, H = 0, dpr = 1, caixa;
function mede() {
  L = tela.clientWidth; H = tela.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2);
  tela.width = Math.round(L * dpr); tela.height = Math.round(H * dpr); gl.viewport(0, 0, tela.width, tela.height);
  caixa = {x: 0, w: L, y: H / 2, h: H};
}

function pontos(palavra) {
  const linhas = palavra.split('|'), W = Math.max(1, Math.ceil(caixa.w)), A = Math.max(1, Math.ceil(caixa.h)), fonte = n => `600 ${n}px Inter,system-ui,sans-serif`;
  lapis.canvas.width = W; lapis.canvas.height = A; lapis.font = fonte(100);
  const maior = Math.max(...linhas.map(l => lapis.measureText(l).width), 380);
  const n = Math.min(W / maior * 100, A / (linhas.length * 1.02 + .1));
  lapis.font = fonte(n); lapis.textBaseline = 'middle'; lapis.textAlign = 'center'; lapis.fillStyle = '#fff';
  linhas.forEach((l, i) => lapis.fillText(l, W / 2, A / 2 + (i - (linhas.length - 1) / 2) * n * 1.02));
  const px = lapis.getImageData(0, 0, W, A).data, dentro = (x, y) => px[((y | 0) * W + (x | 0)) * 4 + 3] > 120;
  let area = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 120) area++;
  const passo = Math.max(.5, Math.sqrt(area / (T - SOLTOS))), lista = [];
  for (let y = passo / 2; y < A; y += passo) for (let x = passo / 2; x < W; x += passo) if (dentro(x, y)) lista.push([x + caixa.x, y + caixa.y - A / 2, 1]);
  while (lista.length > T) lista.splice(Math.random() * lista.length | 0, 1);
  while (lista.length < T) lista.push([caixa.x + (Math.random() * 1.2 - .1) * W, caixa.y + (Math.random() * 1.5 - .75) * A, .2 + Math.random() * .28]);
  // ordenar pela largura faz a troca correr como uma varredura, sem virar um nó no meio
  lista.sort((p, q) => p[0] - q[0]);
  const d = new Float32Array(T * 4), tam = Math.max(1.1, passo * .8);
  lista.forEach((p, i) => d.set([p[0], p[1], p[2], tam], i * 4));
  return d;
}
const poeira = () => { const d = new Float32Array(T * 4); for (let i = 0; i < T; i++) d.set([caixa.x + (Math.random() * 1.3 - .15) * caixa.w, caixa.y + (Math.random() * 1.4 - .7) * caixa.h, .2, 1.5], i * 4); return d; };

let de, para, p = 0, relogio = 0, antes = 0;
function desenha() {
  gl.uniform2f(u('L'), L, H); gl.uniform1f(u('p'), p); gl.uniform1f(u('t'), relogio); gl.uniform1f(u('r'), dpr);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, T);
}
let visivel = true, rodando = false;
function quadro(ms) {
  if (!visivel || document.hidden) { rodando = false; return; }
  const passou = ms - antes;
  if (passou > (p < 1 ? 15 : 38)) {                                    // formando: fluido; depois: uns 25 quadros por segundo
    const dt = Math.min(.05, passou / 1000); antes = ms; relogio += dt; p = Math.min(1, p + dt / TROCA); desenha();
  }
  requestAnimationFrame(quadro);
}
function liga() { if (!parado && !rodando) { rodando = true; requestAnimationFrame(quadro); } }
document.addEventListener('visibilitychange', () => { if (de) liga(); });

const comeca = () => {
  mede(); de = poeira(); para = pontos(nome()); envia.a(de); envia.b(para);
  document.getElementById('nome').style.opacity = 0;                   // o título continua lá para leitores de tela e buscadores
  if (parado) { p = 1; desenha(); } else liga();
  let medida = L + 'x' + H;
  new ResizeObserver(() => {
    if (medida === tela.clientWidth + 'x' + tela.clientHeight) return;
    mede(); medida = L + 'x' + H; de = para = pontos(nome()); envia.a(de); envia.b(para); p = 1; desenha();
  }).observe(tela);
  new IntersectionObserver(e => { visivel = e[e.length - 1].isIntersecting; liga(); }).observe(tela);
};
Promise.race([document.fonts.load('600 40px Inter'), new Promise(r => setTimeout(r, 2500))]).then(comeca, comeca);
})();
