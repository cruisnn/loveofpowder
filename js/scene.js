// Everything drawn on the big canvas: sky, wordmark, the real Mt. Yotei, forest, powder and flakes.
import { clamp, smooth, mix } from './light.js';
import { drawWords } from './letters.js';
import { Snow } from './snow.js';

const RAD = Math.PI / 180;
const RMAX = 6500, RINGS = 160, SPOKES = 400, POW = 1.6, STRETCH = 1.5;   // must match tools/bake_mountain.py
const asset = (f) => new URL('../assets/' + f, import.meta.url).href;

const HEAD = `precision highp float;uniform vec2 uRes;uniform float uDpr,uTime;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
uniform float uPan;vec2 px(){return vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr;}
`;
const FULL = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

const SKY = HEAD + `uniform vec3 uT,uM,uH,uMist,uFar;uniform float uHor,uCloud,uStars,uDrift,uPhase;uniform vec4 uSun,uMoon,uBox;
uniform sampler2D uWords,uFall;uniform vec3 uGlow;
float hills(float x,float s){return noise(vec2(x*.0052*s,3.*s))*30.+noise(vec2(x*.016*s,9.*s))*13.;}
void main(){vec2 p=px();float t=clamp(p.y/uHor,0.,1.);
vec3 c=mix(uT,uM,smoothstep(0.,.62,t));c=mix(c,uH,smoothstep(.42,1.,t));
if(uStars>0.){vec2 g=floor(p/7.);float r=hash(g);vec2 o=(g+.5+.6*(vec2(hash(g+3.1),hash(g+8.7))-.5))*7.;
c+=uStars*step(.955,r)*smoothstep(1.25,.2,length(p-o))*(.45+.55*sin(uTime*(.6+r)+r*90.))*(1.-t)*vec3(.9,.95,1.);}
float d=length(p-uSun.xy);c+=uGlow*uSun.w*exp(-d/(uSun.z*3.2))*.55;c=mix(c,vec3(1.,.985,.93),uSun.w*smoothstep(uSun.z+.8,uSun.z-.8,d));
vec2 q=(p-uMoon.xy)/uMoon.z;float m2=dot(q,q);c+=vec3(.42,.55,.8)*uMoon.w*exp(-length(q)*.62)*.5;
if(m2<1.1){float z=sqrt(max(0.,1.-m2)),a=6.28318*uPhase;float lit=smoothstep(-.06,.12,q.x*sin(a)-z*cos(a));
c=mix(c,mix(vec3(.97,.985,1.),vec3(.8,.86,.96),smoothstep(.42,.66,fbm(q*2.1+4.))),uMoon.w*lit*smoothstep(1.03,.97,sqrt(m2)));}
float cl=fbm(vec2(p.x*.0042+uDrift*.03,p.y*.019+3.))+.35*noise(vec2(p.x*.011-uDrift*.02,p.y*.05));
float th=1.12-uCloud*.72;c=mix(c,mix(uH,vec3(1.),.42),smoothstep(th,th+.07,cl)*smoothstep(0.,.2,t)*(.5+.38*uCloud));
vec2 b=(p-uBox.xy)/uBox.zw;if(b.x>0.&&b.x<1.&&b.y>0.&&b.y<1.){vec4 w=texture2D(uWords,b);
float amt=texture2D(uFall,vec2((floor(w.b*15.94+.5)-.5)/16.,.5)).r;float k=1.-.9*amt;
c=mix(c,vec3(.026,.036,.06),smoothstep(.35,.65,w.r));c=mix(c,vec3(1.),smoothstep(k-.07,k-.01,w.g)*step(.02,amt));}
float h1=uHor-14.-hills(p.x,1.)*uRes.y*.0011;c=mix(c,mix(uFar,uH,.62),smoothstep(-.7,.7,p.y-h1));
float h2=uHor+2.-hills(p.x+400.,1.7)*uRes.y*.0008;c=mix(c,mix(uFar,uMist,.45),smoothstep(-.7,.7,p.y-h2));
c=mix(c,uMist,max(smoothstep(uHor-34.,uHor+18.,p.y)*.9,smoothstep(uHor+8.,uHor+70.,p.y)));
c+=(hash(gl_FragCoord.xy+fract(uTime))-.5)*.014;gl_FragColor=vec4(c,1.);}`;

const PEAK_V = 'attribute vec3 a;uniform mat4 uVP;varying vec2 vEN;varying float vH;void main(){vEN=a.xy;vH=a.z;gl_Position=uVP*vec4(a.x,a.z*1.5,-a.y,1.);}';
const PEAK = HEAD + `varying vec2 vEN;varying float vH;uniform sampler2D uMap;uniform vec3 uSunD,uKeyD,uL,uMd,uS,uD,uTree,uMist;uniform float uSunW,uFog,uFogH;
void main(){float r=length(vEN)/6500.;vec2 d=vEN/max(1.,length(vEN));vec2 u=.5+.5*d*pow(r,.65)*vec2(1.,-1.);float v=clamp(u.y,.002,.998)/3.;
float nx=texture2D(uMap,vec2(u.x,v)).r*2.-1.,ny=texture2D(uMap,vec2(u.x,v+.33333)).r*2.-1.,re=texture2D(uMap,vec2(u.x,v+.66667)).r*2.-1.;
vec3 n=vec3(nx,sqrt(max(.02,1.-nx*nx-ny*ny)),ny);float l=mix(dot(n,uKeyD),dot(n,uSunD),uSunW)+re*.2;
float g=(noise(vEN*.012)-.5)*.1;l+=g;
vec3 c=mix(uD,uS,smoothstep(.02,.13,l));c=mix(c,uMd,smoothstep(.25,.36,l));c=mix(c,uL,smoothstep(.46,.58,l));
float hh=vH+(noise(vEN*.006)-.5)*340.+re*130.;float f=smoothstep(1080.,560.,hh);
float st=noise(vec2(vEN.x*.05+vEN.y*.05,vH*.016));f*=smoothstep(.2,.62,st+f*.5);
c=mix(c,mix(uTree,uS,.12+.5*smoothstep(.1,.6,l)),f*.86);
float m=smoothstep(uFogH+330.,uFogH,vH+(fbm(vEN*.0011+uTime*.012)-.5)*300.);m=max(m,smoothstep(.76,.97,r));m=max(m,uFog*smoothstep(2300.,300.,vH));
c=mix(c,uMist,clamp(m,0.,1.));gl_FragColor=vec4(c,1.);}`;

const RIDGE = 'uniform vec4 uRidge;float ridge(float x){float u=x/uRidge.y;return uRidge.x+uRidge.z*(sin(u*3.3+.5)*.62+sin(u*8.7+2.)*.22)+uRidge.w*u*u;}\n';
const SLOPE = HEAD + RIDGE + `uniform sampler2D uTrack;uniform vec4 uField;uniform vec3 uSL,uSS,uSD,uMist,uLight;uniform float uSpark;
float roll(vec2 p){float x=p.x/uRes.x,v=max(0.,(p.y-ridge(p.x))/(uRes.y-uRidge.x)),z=log(v+.15);return z*1.95+.5*sin(x*3.3+z*1.1+.2)+.17*sin(x*8.1-z*2.3+1.7)+.05*sin(x*19.+z*5.);}
void main(){vec2 p=px()+vec2(0.,uPan);float ry=ridge(p.x),e=smoothstep(-.8,.8,p.y-ry);if(e<=0.)discard;float dep=clamp((p.y-ry)/(uRes.y-ry),0.,1.);
float a=roll(p),w=roll(p+vec2(0.,1.))-a,k=floor(a),f=a-k;float seen=smoothstep(.3,.72,noise(vec2(p.x/uRes.x*2.3+k*4.7,k*2.9+.5)));
float s=1.-seen*(.62*exp(-f*9.)+.38*exp(-f*2.6))*smoothstep(0.,w*1.4,f);s-=.13*smoothstep(.45,.8,noise(vec2(p.x*.012,a*9.)))*(.3+.7*dep);s-=.07*noise(vec2(p.x*.045+a*3.,a*46.));
vec4 t=texture2D(uTrack,(p-uField.xy)/uField.zw);vec2 q=(t.xy*255.-128.)/127.;vec3 n=normalize(vec3(-q*1.5,1.));float r=dot(n,uLight)/uLight.z;
vec3 c=mix(uSD,uSS,smoothstep(-.1,.5,s));c=mix(c,uSL,smoothstep(.42,.98,s));float dug=clamp((.5-t.z)*2.55,0.,1.);
c=mix(c,mix(uSS,uSD,.55),dug*.4);c=mix(c,uSD,smoothstep(.86,.0,r)*.92);c=mix(c,vec3(1.),smoothstep(1.1,1.6,r)*.85);
c=mix(c,uSS,smoothstep(.2,1.,dep)*.14);c=mix(c,mix(uMist,uSL,.35),smoothstep(.13,0.,dep)*.6);
vec2 g=floor(p/6.);float h=hash(g);vec2 o=(g+.5+.7*(vec2(hash(g+3.1),hash(g+8.7))-.5))*6.;
c+=step(.93,h)*smoothstep(.95,.25,length(p-o))*smoothstep(.35,1.,sin(uTime*(.7+h*2.)+h*900.+p.x*.02))*uSpark*(1.-dug);
c+=(hash(gl_FragCoord.xy)-.5)*.012;gl_FragColor=vec4(c*e,e);}`;
const TREE_V = 'attribute vec4 a;attribute vec2 b;uniform vec2 uRes;uniform float uPan;varying vec2 vU,vK;void main(){vU=a.zw;vK=b;gl_Position=vec4(a.x/uRes.x*2.-1.,1.-(a.y-uPan)/uRes.y*2.,0.,1.);}';
const TREE = 'precision mediump float;varying vec2 vU,vK;uniform sampler2D uT;uniform vec3 uC,uSn,uSh,uMi;uniform float uSide;void main(){vec4 t=texture2D(uT,vU);float s=fract(vU.x*4.);if(vK.x<0.){float a=t.r*-vK.x*(1.-vU.y*0.)*(.35+.65*vU.y);gl_FragColor=vec4(uSh*a,a);return;}float sh=mix(.8,1.,smoothstep(.42,.58,uSide>0.?s:1.-s));vec3 c=mix(uC,uSn*sh,smoothstep(.25,.6,t.g*vK.y*1.4));c=mix(c,uMi,vK.x);gl_FragColor=vec4(c*t.r,t.r);}';
const DOT_V = 'attribute vec4 a;uniform vec2 uRes;uniform float uDpr,uPan;varying float vA;void main(){vA=a.w;gl_PointSize=a.z*uDpr;gl_Position=vec4(a.x/uRes.x*2.-1.,1.-(a.y-uPan)/uRes.y*2.,0.,1.);}';
const DOT = 'precision mediump float;varying float vA;uniform vec3 uC;void main(){float d=length(gl_PointCoord-.5);float a=vA*smoothstep(.5,.18,d);gl_FragColor=vec4(uC*a,a);}';
const FLAKE_V = 'attribute vec4 a;uniform vec2 uRes;uniform float uDpr,uAmt,uFallen,uBlown;varying float vA;void main(){float d=a.z;float y=fract(a.y+uFallen*(.35+.75*d)/uRes.y);float x=fract(a.x+(uBlown*(.4+.7*d)+sin(uFallen*.02+a.w*40.)*9.*d)/uRes.x);vA=step(a.w,uAmt)*(.45+.5*d);gl_PointSize=mix(1.6,5.2,d*d)*uDpr;gl_Position=vec4(x*2.2-1.1,1.1-y*2.2,0.,1.);}';
const LINE_V = 'attribute vec4 a;uniform mat4 uVP;uniform float uSize,uTo;varying float vA;void main(){vA=step(a.w,uTo);gl_Position=uVP*vec4(a.x,a.z*1.5+26.,-a.y,1.);gl_Position.z-=.0009*gl_Position.w;gl_PointSize=uSize;}';

export class Scene {
  constructor(canvas) {
    const o = { alpha: false, antialias: true, depth: true, powerPreference: 'high-performance' };
    const gl = this.gl = canvas.getContext('webgl', o) || canvas.getContext('experimental-webgl', o);
    if (!gl) throw new Error('no webgl');
    this.canvas = canvas;
    this.p = {
      sky: this.prog(FULL, SKY), peak: this.prog(PEAK_V, PEAK), slope: this.prog(FULL, SLOPE), tree: this.prog(TREE_V, TREE),
      dot: this.prog(DOT_V, DOT), flake: this.prog(FLAKE_V, DOT), line: this.prog(LINE_V, DOT),
    };
    this.quad = this.buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
    this.snow = new Snow(gl);
    this.wordTex = gl.createTexture(); this.fallTex = gl.createTexture(); this.treeTex = this.image(forestAtlas());
    const N = 1500, fl = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) fl[i] = Math.random();
    this.flakes = this.buf(fl); this.nFlakes = N; this.fallen = 0; this.blown = 0; this.drift = 0;
    this.spray = []; this.dots = this.buf(null, true); this.treeBuf = this.buf(null, true); this.trailBuf = gl.createBuffer(); this.trailTo = 0;
    this.lettersSnow = new Float32Array(16).fill(1);
    this.time = 0; this.pan = 0;
  }

  async load() {
    const [bin, img] = await Promise.all([
      fetch(asset('yotei.bin')).then((r) => { if (!r.ok) throw new Error('mountain'); return r.arrayBuffer(); }),
      new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = asset('yotei.webp'); }),
    ]);
    const gl = this.gl, q = this.heights = new Uint16Array(bin), v = new Float32Array(RINGS * SPOKES * 3), ix = new Uint16Array((RINGS - 1) * SPOKES * 6);
    let o = 0;
    for (let i = 0; i < RINGS; i++) for (let j = 0; j < SPOKES; j++) {
      const r = RMAX * Math.pow(i / (RINGS - 1), POW), a = j / SPOKES * 2 * Math.PI, k = i * SPOKES + j;
      v[k * 3] = r * Math.sin(a); v[k * 3 + 1] = r * Math.cos(a); v[k * 3 + 2] = q[k] / 10;
      if (i < RINGS - 1) { const n = i * SPOKES + (j + 1) % SPOKES; ix.set([k, k + SPOKES, n, n, k + SPOKES, n + SPOKES], o); o += 6; }
    }
    this.mesh = this.buf(v); this.ix = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ix); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); this.nIx = o;
    this.map = this.image(img);
    this.trail = this.route();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.trailBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.trail.flat()), gl.STATIC_DRAW);
  }

  /** Ground height in metres at a point east/north of the crater. */
  height(e, n) {
    const r = clamp(Math.pow(Math.hypot(e, n) / RMAX, 1 / POW), 0, 0.999) * (RINGS - 1), a = ((Math.atan2(e, n) / (2 * Math.PI) + 1) % 1) * SPOKES;
    const i = Math.floor(r), j = Math.floor(a), u = r - i, w = a - j, q = this.heights, at = (y, x) => q[y * SPOKES + x % SPOKES] / 10;
    return (at(i, j) * (1 - w) + at(i, j + 1) * w) * (1 - u) + (at(i + 1, j) * (1 - w) + at(i + 1, j + 1) * w) * u;
  }

  /** The climbing line: zigzags that tighten towards the crater rim, then round the rim to the highest point. Drawn for fun, not a route to follow. */
  route() {
    const out = [], n = 460, RIM = 0.92, add = (r, b, s) => { const e = r * Math.sin(b * RAD), m = r * Math.cos(b * RAD); out.push([e, m, this.height(e, m), s]); };
    const crest = (b) => { let best = 0, at = 0; for (let r = 260; r < 560; r += 10) { const h = this.height(r * Math.sin(b * RAD), r * Math.cos(b * RAD)); if (h > best) { best = h; at = r; } } return at; };
    const top = crest(296), swing = (s) => 296 + Math.asin(Math.sin(s * 34)) / 1.57 * (3.4 + 5.5 * s) * smooth(1, 0.93, s) + 5 * Math.sin(s * 3) * (1 - s);
    for (let i = 0; i <= n * RIM; i++) { const s = i / (n * RIM); add(5200 * Math.pow(1 - s, 0.86) + top * s, swing(s), s * RIM); }
    let r = top; for (let i = 1; i <= 90; i++) { const u = i / 90, b = 296 + 121 * u; r += (crest(b) - r) * 0.25; add(r, b, RIM + (1 - RIM) * u); }
    return out;
  }

  /** Where the climber stands, s from 0 at the bottom to 1 on the summit. */
  climber(s) {
    const t = this.trail; let i = 1; while (i < t.length - 1 && t[i][3] < s) i++;
    const a = t[i - 1], b = t[i], k = clamp((s - a[3]) / (b[3] - a[3])); return [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * k);
  }

  resize(W, H, dpr, lay) {
    this.W = W; this.H = H; this.lay = lay;
    this.sharpness(dpr);
    const c = document.createElement('canvas');
    drawWords(c, lay.words, lay.box.w / lay.words.w * dpr);
    this.image(c, this.wordTex);
    const top = lay.ridge - lay.ridgeAmp - 4;
    this.snow.resize(0, top, W, H - top + lay.pan);
    this.plant();
  }

  sharpness(dpr) { this.dpr = dpr; this.canvas.width = Math.round(this.W * dpr); this.canvas.height = Math.round(this.H * dpr); }

  ridge(x) {
    const { ridge, ridgeAmp, ridgeTilt } = this.lay, u = x / this.W;
    return ridge + ridgeAmp * (Math.sin(u * 3.3 + 0.5) * 0.62 + Math.sin(u * 8.7 + 2) * 0.22) + ridgeTilt * u * u;
  }

  /** Forest along the ridge plus a few big trees framing the run. */
  plant() {
    const { W, H, lay } = this, big = lay.wide ? 1.5 : 1, trees = [];
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const n = Math.round(W / (lay.wide ? 9 : 6.5));
    for (let i = 0; i < n; i++) {
      const x = (i + rnd()) / n * W, clump = 0.55 + 0.65 * Math.abs(Math.sin(x / W * 11 + 1) * Math.cos(x / W * 4.1));
      const h = (13 + 21 * rnd()) * big * clump + 6; trees.push({ x, y: this.ridge(x) + 2 + rnd() * 3, h, far: 0.34 * rnd() + 0.05, k: Math.floor(rnd() * 4) });
    }
    const side = lay.wide ? [[0.015, 0.2, 150], [0.05, 0.09, 104], [0.105, 0.035, 72], [0.985, 0.24, 165], [0.945, 0.1, 112], [0.9, 0.04, 78], [0.862, 0.02, 56]] : [[0.0, 0.17, 84], [0.055, 0.05, 54], [1.0, 0.24, 98], [0.95, 0.07, 62]];
    for (const [u, d, h] of side) { const x = u * W; trees.push({ x, y: this.ridge(x) + d * (H - lay.ridge), h: h * (lay.wide ? clamp(H / 800, 0.7, 1.25) : clamp(H / 660, 0.7, 1.15)), far: 0, k: Math.floor(rnd() * 4), big: true }); }
    this.trees = trees.map((t) => ({ ...t, w: t.h * 0.5, snow: 1, shake: 0 })).sort((a, b) => a.y - b.y);
  }

  treeAt(x, y) { return [...this.trees].reverse().find((t) => t.h > 18 && Math.abs(x - t.x) < Math.max(14, t.w * 0.42) && y < t.y + 4 && y > t.y - t.h * 0.95); }

  puff(x, y, n, o = {}) {
    const { vx = 0, vy = -60, spread = 70, size = 4, life = 0.8, g = 210 } = o;
    for (let i = 0; i < n && this.spray.length < 900; i++) {
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * spread;
      this.spray.push({ x: x + (Math.random() - 0.5) * (o.w || 6), y: y + (Math.random() - 0.5) * (o.h || 4), vx: vx + Math.cos(a) * r, vy: vy + Math.sin(a) * r * 0.7, s: size * (0.4 + Math.random()), t: 0, life: life * (0.5 + Math.random() * 0.8), g });
    }
  }

  camera(c) {
    const b = c.bearing * RAD, eye = [c.dist * Math.sin(b), c.eye * STRETCH, -c.dist * Math.cos(b)], look = [c.lookE || 0, c.look * STRETCH, -(c.lookN || 0)];
    let f = look.map((v, i) => v - eye[i]); const L = Math.hypot(...f); f = f.map((v) => v / L);
    const rl = Math.hypot(f[2], f[0]), r = [-f[2] / rl, 0, f[0] / rl], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const dot = (a) => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]), R = [...r, dot(r)], U = [...u, dot(u)], bk = f.map((v) => -v), B = [...bk, dot(bk)];
    const { W, H } = this, near = 60, far = 40000, x = 2 * c.f / W, sx = 1 - 2 * c.sx / W, y = 2 * c.f / H, sy = 2 * c.sy / H - 1, a = (far + near) / (near - far), d = 2 * far * near / (near - far);
    const rows = [R.map((v, i) => x * v + sx * B[i]), U.map((v, i) => y * v + sy * B[i]), B.map((v, i) => a * v + (i === 3 ? d : 0)), B.map((v) => -v)];
    this.vp = new Float32Array(16); rows.forEach((row, i) => row.forEach((v, j) => { this.vp[j * 4 + i] = v; }));
    this.cam = c; this.fwd = [f[0] / rl, -f[2] / rl]; this.facing = Math.atan2(f[0], -f[2]) / RAD; this.tilt = f[1] / rl;
  }

  /** Where a point on the mountain lands on the page, in pixels. */
  project(e, n, h) {
    const p = [e, h * STRETCH + 26, -n, 1], m = this.vp, r = [0, 1, 3].map((i) => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]);
    return [(r[0] / r[2] * 0.5 + 0.5) * this.W, (0.5 - r[1] / r[2] * 0.5) * this.H];
  }

  step(dt, env) {
    this.time += dt;
    this.fallen += dt * (34 + 120 * env.snow); this.blown += dt * env.wind * (60 + 260 * env.snow); this.drift += dt * (0.25 + Math.abs(env.wind) * 1.6);
    for (const s of this.spray) { s.t += dt; s.vy += s.g * dt; s.vx *= 1 - 1.6 * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.spray = this.spray.filter((s) => s.t < s.life);
    for (const t of this.trees) { t.shake = Math.max(0, t.shake - dt * 1.4); t.snow = Math.min(1, t.snow + dt * (0.02 + env.snow * 0.1)); }
    for (let i = 0; i < 16; i++) this.lettersSnow[i] = Math.min(1, this.lettersSnow[i] + dt * (0.045 + env.snow * 0.12));
  }

  draw(env) {
    const { gl, W, H, dpr, lay } = this, c = env.pal, cam = this.cam;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);

    // Sun and moon on the page. The sun is placed for real, the moon sits where it frames best.
    const d = ((env.sun.az - this.facing) % 360 + 540) % 360 - 180, horizon = cam.sy + cam.f * this.tilt;
    const inFront = Math.abs(d) < 75, sx = cam.sx + cam.f * Math.tan(clamp(d, -80, 80) * RAD), sy = horizon - cam.f * Math.tan(env.sun.alt * RAD);
    const nightness = smooth(-3, -9, env.sun.alt), r = lay.wide ? 34 : 21;
    const night = this.night = nightness;

    this.use('sky', { uT: c.T, uM: c.M, uH: c.H, uMist: c.mist, uFar: c.mS, uHor: horizon + lay.haze, uCloud: env.cloud, uStars: nightness * (1 - env.cloud * 0.8), uDrift: this.drift, uPhase: env.moon,
      uGlow: mix(c.H, [1, 0.9, 0.7], 0.5), uSun: [sx, sy, r, inFront ? smooth(-3, 0, env.sun.alt) * (1 - env.cloud * 0.75) : 0], uMoon: [lay.moon[0], lay.moon[1] - Math.max(0, this.pan) + (1 - nightness) * 90, r * 1.15, nightness * (1 - env.cloud * 0.7)],
      uBox: [lay.box.x, env.rise > 0.004 ? lay.box.y - Math.max(0, this.pan) + (1 - env.rise) * (lay.ridge - lay.box.y + 30) : -9999, lay.box.w, lay.box.h] });
    const amt = new Uint8Array(64); for (let i = 0; i < 16; i++) amt.fill(this.lettersSnow[i] * 255, i * 4, i * 4 + 4);
    this.tex(1, this.fallTex); this.params(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 16, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, amt);
    this.tex(0, this.wordTex); this.set('sky', { uWords: 0, uFall: 1 });
    const ground = lay.ridge - this.pan, below = clamp(ground + lay.ridgeAmp + lay.ridgeTilt + 4, 0, H);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, Math.floor((H - below) * dpr), this.canvas.width, Math.ceil(below * dpr) + 1); this.tri(); gl.disable(gl.SCISSOR_TEST);

    // Mt. Yotei
    if (this.mesh) {
      gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
      const [fe, fn] = this.fwd, toWorld = (x, y, z) => { const l = Math.hypot(x, y, z); return [(fn * x - fe * z) / l, y / l, (-fe * x - fn * z) / l]; };
      const a = env.sun.az * RAD, h = Math.max(4, env.sun.alt) * RAD, sun = [Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h)];
      this.use('peak', { uVP: this.vp, uSunD: sun, uKeyD: toWorld(0.86, 0.3, 0.42), uSunW: 0.62 * smooth(-3, 5, env.sun.alt) * (1 - env.cloud * 0.6) * smooth(-0.2, 0.35, -(sun[0] * fe + sun[2] * fn) + 0.25),
        uL: c.mL, uMd: c.mM, uS: c.mS, uD: c.mD, uTree: c.tree, uMist: c.mist, uFog: env.cloud * 0.28 + env.snow * 0.34, uFogH: 330 });
      this.tex(0, this.map); this.set('peak', { uMap: 0 });
      this.attr('peak', this.mesh, 'a', 3, 12, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ix); gl.drawElements(gl.TRIANGLES, this.nIx, gl.UNSIGNED_SHORT, 0);
      if (this.trailTo > 0) {
        this.blend(); this.use('line', { uVP: this.vp, uSize: 2.6 * dpr, uTo: this.trailTo, uC: [1, 0.31, 0.6] });
        this.attr('line', this.trailBuf, 'a', 4, 16, 0); gl.drawArrays(gl.POINTS, 0, this.trail.length);
      }
      gl.disable(gl.DEPTH_TEST);
    }

    // Powder. Light runs across the slope from the same side as the sun or moon.
    this.snow.flush(); this.blend();
    const la = night > 0.5 ? 52 * RAD : clamp(d, -120, 120) * RAD, lx = Math.sin(la), ly = -Math.max(0.25, Math.cos(la)), lz = 0.62, ll = Math.hypot(lx, ly, lz), light = [lx / ll, ly / ll, lz / ll];
    this.use('slope', { uRidge: [lay.ridge, W, lay.ridgeAmp, lay.ridgeTilt], uField: [this.snow.x, this.snow.y, this.snow.w, this.snow.h], uSL: c.sL, uSS: c.sS, uSD: c.sD, uMist: c.mist, uLight: light, uSpark: 0.9 - env.cloud * 0.4 });
    this.tex(0, this.snow.tex); this.set('slope', { uTrack: 0 });
    const above = clamp(ground - lay.ridgeAmp - 4, 0, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, this.canvas.width, Math.ceil((H - above) * dpr)); if (above < H) this.tri(); gl.disable(gl.SCISSOR_TEST);

    if (ground < H + 90) this.drawTrees(light, c, env);
    if (this.spray.length) {
      const v = new Float32Array(this.spray.length * 4);
      this.spray.forEach((s, i) => { const k = 1 - s.t / s.life; v.set([s.x, s.y, s.s * (1.5 - k * 0.5), Math.min(1, k * 1.6) * 0.92], i * 4); });
      gl.bindBuffer(gl.ARRAY_BUFFER, this.dots); gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW);
      this.use('dot', { uC: mix(c.sL, [1, 1, 1], 0.55) }); this.attr('dot', this.dots, 'a', 4, 16, 0); gl.drawArrays(gl.POINTS, 0, this.spray.length);
    }
    this.use('flake', { uC: mix(c.sL, [1, 1, 1], 0.7), uAmt: 0.035 + env.snow * 0.95, uFallen: this.fallen, uBlown: this.blown });
    this.attr('flake', this.flakes, 'a', 4, 16, 0); gl.drawArrays(gl.POINTS, 0, this.nFlakes);
  }

  drawTrees(light, c, env) {
    const { gl } = this, v = [], quad = (p, k, a, b) => { const u0 = k / 4 + 0.004, u1 = (k + 1) / 4 - 0.004, q = [[p[0], u0, 0], [p[1], u1, 0], [p[2], u1, 1], [p[3], u0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) v.push(q[i][0][0], q[i][0][1], q[i][1], q[i][2], a, b); };
    const strength = 0.34 * (1 - env.cloud * 0.8), sx = -light[0], sy = -light[1], L = 1.15;
    for (const t of this.trees) {
      const w = t.w / 2, tx = t.x + sx * t.h * L, ty = t.y - 2 + Math.max(0.16, sy) * t.h * L * 0.62;
      quad([[tx - w * 0.8, ty], [tx + w * 0.8, ty], [t.x + w * 0.8, t.y - 1], [t.x - w * 0.8, t.y - 1]], t.k, -strength * (t.big ? 1 : 0.7), 0);
    }
    for (const t of this.trees) {
      const w = t.w / 2, s = Math.sin(this.time * 46) * t.shake * 3 + Math.sin(this.time * 1.3 + t.x) * t.h * 0.006 * (1 + Math.abs(env.wind) * 4);
      quad([[t.x - w + s, t.y - t.h], [t.x + w + s, t.y - t.h], [t.x + w, t.y], [t.x - w, t.y]], t.k, t.far, t.snow);
    }
    const a = new Float32Array(v); gl.bindBuffer(gl.ARRAY_BUFFER, this.treeBuf); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW);
    this.use('tree', { uC: c.tree, uSn: mix(c.sL, c.mL, 0.5), uSh: c.sD, uMi: c.mist, uSide: light[0] }); this.tex(0, this.treeTex); this.set('tree', { uT: 0 });
    this.attr('tree', this.treeBuf, 'a', 4, 24, 0); this.attr('tree', this.treeBuf, 'b', 2, 24, 16); gl.drawArrays(gl.TRIANGLES, 0, a.length / 6);
  }

  // ---- small WebGL helpers ----
  prog(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, a = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) { const x = gl.getActiveUniform(p, i); u[x.name] = [gl.getUniformLocation(p, x.name), x.type]; }
    for (let i = 0, m = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES) || 0; i < m; i++) { const x = gl.getActiveAttrib(p, i); a[x.name] = gl.getAttribLocation(p, x.name); }
    return { p, u, a };
  }
  use(name, vals) { this.now = this.p[name]; this.gl.useProgram(this.now.p); this.set(name, { uRes: [this.W, this.H], uDpr: this.dpr, uTime: this.time % 3600, uPan: this.pan, ...vals }); }
  set(name, vals) {
    const gl = this.gl, { u } = this.p[name];
    for (const k in vals) {
      if (!u[k]) continue; const [l, t] = u[k], v = vals[k];
      if (t === gl.FLOAT) gl.uniform1f(l, v); else if (t === gl.SAMPLER_2D) gl.uniform1i(l, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v);
      else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, v); else if (t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v);
    }
  }
  attr(name, buf, at, n, stride, off) { const gl = this.gl, l = this.p[name].a[at]; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride, off); }
  tri() { const gl = this.gl, l = this.now.a.a; gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  blend() { const gl = this.gl; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
  buf(data) { const gl = this.gl, b = gl.createBuffer(); if (data) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); } return b; }
  tex(unit, t) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }
  params(f) { const gl = this.gl; for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  image(src, t = this.gl.createTexture()) {
    const gl = this.gl; this.tex(0, t); this.params(gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return t;
  }
}

/** Four spruces, cut in the same black-and-white zigzag as the logo. Red: tree. Green: snow on it. */
function forestAtlas() {
  const c = document.createElement('canvas'), x = c.getContext('2d'), S = 128, T = 256; c.width = S * 4; c.height = T;
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, T); x.globalCompositeOperation = 'lighter';
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 4; k++) {
    const cx = S * (k + 0.5), tiers = 5 + (k % 3), wide = 44 + rnd() * 12;
    x.fillStyle = '#f00'; x.fillRect(cx - 4, T - 26, 8, 26);
    for (let i = tiers - 1; i >= 0; i--) {
      const u = i / tiers, y0 = 6 + u * (T - 70), y1 = y0 + (T - 40) / tiers * 1.55, w = 9 + wide * Math.pow(u + 0.16, 0.85), l = w * (0.88 + rnd() * 0.24), r = w * (0.88 + rnd() * 0.24);
      const zig = [[-l, y1], [-l * 0.62, y1 - 9], [-l * 0.34, y1 + 5], [0, y1 - 7], [r * 0.3, y1 + 6], [r * 0.64, y1 - 9], [r, y1]];
      x.globalCompositeOperation = 'lighten'; x.fillStyle = '#f00'; x.beginPath(); x.moveTo(cx, y0); zig.forEach(([a, b]) => x.lineTo(cx + a, Math.min(b, T - 12))); x.closePath(); x.fill();
      const y2 = y0 + (y1 - y0) * 0.66, m = 0.66;
      x.fillStyle = '#ff0'; x.beginPath(); x.moveTo(cx, y0); [[-l * m, y2], [-l * m * 0.5, y2 - 8], [-l * m * 0.2, y2 + 9], [r * m * 0.18, y2 - 9], [r * m * 0.55, y2 + 4], [r * m, y2 - 2]].forEach(([a, b]) => x.lineTo(cx + a, b)); x.closePath(); x.fill();
    }
  }
  return c;
}
