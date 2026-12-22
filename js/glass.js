// Light through glass.
// Draws a real sun catcher from its own print file: which filament sits in which 0.2 mm layer,
// where the silver line runs, and what each mix measured when it was held up to a light.
// Plain WebGL 2, no library. Everything visible is driven by the numbers in `state`.

const HALF_MM = 117.5;            // the textures cover 235 mm, centred on the piece
const LAYER = 0.2 / HALF_MM;      // one printed layer in scene units
export const LOOP_Y = (111.9 - 5.5) / HALF_MM;  // the hanging loop
const CAM = 4;                    // camera distance; the picture plane is 1 unit high from its centre

export const defaultState = () => ({
  x: 0, y: 0, scale: 1,           // x in half-widths, y in half-heights, scale in half of the smaller side
  rx: 0, ry: 0, rz: 0,            // radians
  paper: 0,                       // 0 night, 1 light table
  draw: 1, ink: 0,                // how much of the lead line is drawn; 0 silver, 1 ink
  fill: 1, pick: [0, 0, 0], pickAmt: 0,
  explode: 0, zs: 1,              // gap between layers; how much to exaggerate the height
  layers: 10,                     // how many of the ten layers are printed
  light: 0, sunX: 0.40, sunY: -0.20, // sun behind the glass: how far it has swept, where it is hottest
  front: 0, bed: 0, nozzle: 0,
  rays: 0, bloom: 0.6, thread: 1, glow: 0,
  rayX: 0.8, rayY: 1.25,          // where the rays come from, on screen
});

const VS = `#version 300 es
in vec2 a; uniform mat4 uM; uniform float uZ; uniform float uExt; out vec2 p; out vec2 scr;
void main(){ p=a*uExt; gl_Position=uM*vec4(p,uZ,1.); scr=gl_Position.xy/gl_Position.w; }`;

const VSFULL = `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv=a*.5+.5; gl_Position=vec4(a,0.,1.); }`;

const HEAD = `#version 300 es
precision highp float; in vec2 p; in vec2 scr; out vec4 o;
uniform sampler2D uField,uColor,uL1,uL2,uL3,uL4;
uniform float uPaper,uDraw,uInk,uFill,uPickAmt,uLayers,uLight,uFront,uNozzle,uAspect,uTime;
uniform vec3 uPick,uNoz; uniform vec2 uSun;
const vec3 IVORY=vec3(.957,.937,.902), NIGHT=vec3(.1216,.1059,.0863), RUST=vec3(.753,.357,.231);
vec2 U(vec2 p){ return clamp(vec2(p.x*.5+.5,.5-p.y*.5),.003,.997); }
float lead(vec2 u){ return (texture(uField,u*.5).r-.5)*6.; }
float outer(vec2 u){ return (texture(uField,u*.5+vec2(.5,0.)).r-.5)*6.; }
float when(vec2 u){ return texture(uField,u*.5+vec2(0.,.5)).r; }
float pane(vec2 u){ return texture(uField,u*.5+vec2(.5,.5)).r; }
float cov(float d){ float w=max(fwidth(d),.02); return smoothstep(-w,w,d); }
// single-layer transmission of each filament, from the measured 1-layer estimates
vec3 T1(vec3 h){ return vec3(1.)*(1.-min(h.r+h.g+h.b,1.))+h.r*vec3(.541,.840,.880)+h.g*vec3(1.,.735,.830)+h.b*vec3(.985,.945,.360); }
float scan(vec2 p,float k){ // how a layer is laid down: diagonal lines, direction alternating
  float pr=clamp(uLayers-k,0.,1.); vec2 d=mod(k,2.)<.5?vec2(.7071,.7071):vec2(-.7071,.7071);
  float s=dot(p,d)/2.7+.5; return pr>=1.?1.:smoothstep(s,s+.003,pr*1.003); }
float hash(vec2 q){ return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453); }
vec3 panel(vec2 s){ // what is behind the glass
  float r=length(vec2(s.x*uAspect,s.y)*vec2(.62,.8)); return mix(NIGHT,IVORY*(1.03-.10*r*r),uPaper); }
`;

const GLASS = HEAD + `
uniform float uEmit;
float sweep(vec2 p,float r){ float s=dot(p,normalize(vec2(-.78,-.62)))*.5+.5; float a=s*.86+r*.16; return smoothstep(a,a+.13,uLight*1.17); }
void main(){
  vec2 u=U(p); float sd=lead(u),so=outer(u),r=pane(u);
  float inside=cov(so), gl=inside*(1.-uEmit*cov(sd));
  vec3 meas=texture(uColor,u).rgb;
  vec3 t=mix(vec3(1.),T1(texture(uL1,u).rgb),scan(p,0.))*mix(vec3(1.),T1(texture(uL2,u).rgb),scan(p,1.))
        *mix(vec3(1.),T1(texture(uL3,u).rgb),scan(p,2.))*mix(vec3(1.),T1(texture(uL4,u).rgb),scan(p,3.));
  vec3 T=mix(t,meas,smoothstep(3.,4.,uLayers));
  float on=scan(p,0.);
  // colour arrives pane by pane
  float f=smoothstep(r*.92,r*.92+.08,uFill);
  // while a mix is being shown, only the panes that use it keep their full colour
  float hit=1.-smoothstep(.035,.075,distance(meas,uPick));
  float keep=mix(1.,mix(.10,1.,hit),uPickAmt);
  T=mix(vec3(1.),T,f*keep);
  // sunlight from behind
  float lit=sweep(p,r); vec2 q=p-uSun;
  float hot=.80+.36*exp(-dot(q,q)*1.3);
  float edge=mix(.72,1.,smoothstep(0.,1.5,-sd));
  // the fine ridges a printer leaves; they fade out before they can shimmer
  float ln=dot(p,vec2(.7071))*117.5/.45, fw=fwidth(ln);
  float ridge=1.+.10*sin(ln*6.2832)*(1.-smoothstep(.12,.34,fw));
  vec3 c=pow(T,vec3(1.32));                          // light deepens as it goes through
  vec3 sun=c*hot*edge*ridge; sun+=(1.-sun)*c*.22*exp(-dot(q,q)*7.);
  vec3 through=sun*lit*f;
  // light falling on the front, for when it lies on the printer
  vec2 nq=p-uNoz.xy; float nl=exp(-dot(nq,nq)*7.)*uNozzle;
  vec3 frontLit=T*(uFront*(.62+.2*edge)+nl*.55*vec3(1.,.82,.62))*ridge*on;
  if(uEmit>.5){ o=vec4((through*1.05+frontLit*.10)*gl,1.); return; }
  vec3 back=panel(scr);
  vec3 col=T*back*mix(1.,edge,.35+.65*(1.-uPaper))+through+frontLit*(1.-uPaper);
  float a=gl*mix(1.,on,step(uLayers,9.99));
  o=vec4(col*a,a);
}`;

const SLAB = HEAD + `
uniform int uWhich; uniform float uShare;
void main(){ vec2 u=U(p); float g=cov(outer(u));
  vec3 h=uWhich==0?texture(uL1,u).rgb:uWhich==1?texture(uL2,u).rgb:uWhich==2?texture(uL3,u).rgb:texture(uL4,u).rgb;
  // the layers read as sheets of coloured film, so show each at a little more than its true strength
  vec3 F=vec3(1.-min(h.r+h.g+h.b,1.))+h.r*vec3(.30,.82,.95)+h.g*vec3(1.,.50,.71)+h.b*vec3(1.,.90,.22); vec3 T=pow(F,vec3(uShare)); float e=smoothstep(1.4,0.,-lead(u)); T*=1.-.10*e*uShare;
  o=vec4(mix(vec3(1.),T,g),1.); }`;

const LEAD = HEAD + `
uniform float uK,uTop,uShade,uAlpha;
void main(){ vec2 u=U(p); float sd=lead(u); float c=cov(sd); if(c<.004) discard;
  float w=when(u); float d=uDraw*1.06; float drawn=max(smoothstep(w,w+.004,d),.09*uPaper*uInk);
  float tip=step(w,d)*(1.-smoothstep(0.,.045,d-w))*(1.-smoothstep(.96,1.,uDraw));
  float e=1.6/1024.; vec2 g=vec2(lead(u+vec2(e,0.))-lead(u-vec2(e,0.)),lead(u-vec2(0.,e))-lead(u+vec2(0.,e)))/(2.*e*235.);
  float slope=1.-smoothstep(0.,.85,sd); vec3 n=normalize(vec3(-g*slope*1.3,1.));
  vec3 L=normalize(vec3(uSun*1.4+vec2(-.35,.75)-p*.35,.85));
  float diff=max(dot(n,L),0.), spec=pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.),22.);
  vec3 silver=vec3(.47,.48,.50);
  vec3 day=silver*(.62+.55*diff)+spec*.28;
  // at night the line is a silhouette with a thin catch of light on its edges
  float s=dot(p,normalize(vec2(-.78,-.62)))*.5+.5; float near=exp(-pow((s-uLight*1.05)*3.2,2.))*step(.001,uLight);
  float litSide=smoothstep(s,s+.3,uLight*1.17);
  vec3 dark=vec3(.030,.027,.024)+silver*(.05+.15*near+.025*litSide)*diff*(.4+slope)+vec3(1.,.86,.66)*spec*(.05+.40*near+.06*litSide);
  vec2 nq=p-uNoz.xy; float nl=exp(-dot(nq,nq)*9.)*uNozzle;
  dark+=silver*uFront*(.30+.75*diff)+spec*uFront*.55+vec3(1.,.72,.45)*nl*(.30+.6*spec);
  vec3 col=mix(dark,day,uPaper); col=mix(col,vec3(.14,.12,.10),uInk*uPaper);
  col*=uShade; col=mix(col,RUST*1.25,tip);
  float a=c*drawn*scan(p,uK)*uAlpha;
  // plastic that has just been laid down is still hot
  float pr=uLayers-uK; if(pr>0.&&pr<1.){ vec2 dd=mod(uK,2.)<.5?vec2(.7071,.7071):vec2(-.7071,.7071); float q=pr*1.003-(dot(p,dd)/2.7+.5); col+=vec3(1.,.55,.25)*exp(-q*60.)*step(0.,q)*uNozzle*.8; }
  o=vec4(col*a,a); }`;

const BED = HEAD + `
uniform float uBed;
void main(){ vec2 q=p*117.5/10.; vec2 f=abs(fract(q-.5)-.5)/fwidth(q); float l=1.-min(min(f.x,f.y),1.);
  vec2 m=abs(fract(q/5.-.5)-.5)/fwidth(q/5.); float L=1.-min(min(m.x,m.y),1.);
  float r=length(p); float fade=exp(-r*r*.42);
  vec2 nq=p-uNoz.xy; float nl=exp(-dot(nq,nq)*3.2)*uNozzle;
  vec3 c=vec3(.095,.083,.070)*fade+vec3(.23,.205,.18)*(l*.28+L*.5)*fade+vec3(1.,.62,.36)*nl*(.10+.10*(l+L));
  float so=outer(U(p)); float sh=(max(abs(p.x),abs(p.y))<1.)?smoothstep(-3.,0.,so):0.; c*=1.-.45*sh*step(.01,uLayers);
  float a=uBed*fade; o=vec4(c*uBed,a); }`;

const BG = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform float uPaper,uAspect,uGlow; uniform vec2 uRay;
void main(){ vec2 s=uv*2.-1.; float r=length(vec2(s.x*uAspect,s.y)*vec2(.62,.8));
  vec3 n=vec3(.1216,.1059,.0863); vec2 d=(s-uRay)*vec2(uAspect,1.); n+=vec3(.16,.105,.055)*uGlow*exp(-dot(d,d)*.35);
  float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; o=vec4(mix(n,vec3(.957,.937,.902)*(1.03-.10*r*r),uPaper)+g*.012,1.); }`;

const LINE = `#version 300 es
precision highp float; in vec2 p; in vec2 scr; out vec4 o; uniform vec4 uCol; void main(){ o=vec4(uCol.rgb*uCol.a,uCol.a); }`;

const SPRITE = `#version 300 es
precision highp float; in vec2 p; in vec2 scr; out vec4 o; uniform vec4 uCol; void main(){ float r=length(p); float a=exp(-r*r*9.)+.9*smoothstep(.14,.08,r); o=vec4(uCol.rgb*a*uCol.a,0.); }`;

const RAYS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uE; uniform vec2 uRay; uniform float uSeed;
float hash(vec2 q){ return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 sun=uRay*.5+.5; vec2 st=(sun-uv)*.62/38.; float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec2 q=uv+st*j; vec3 a=vec3(0.); float w=1.,tw=0.;
  for(int i=0;i<38;i++){ vec2 k=step(vec2(0.),q)*step(q,vec2(1.)); a+=textureLod(uE,q,1.5).rgb*w*k.x*k.y; tw+=w; w*=.969; q+=st; }
  o=vec4(a/tw,1.); }`;

const POST = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uS,uE,uR; uniform float uRays,uBloom,uPaper,uSeed; uniform vec2 uPx;
float hash(vec2 q){ return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453); }
vec3 soft(float l,float s){ vec2 e=uPx*s; return (textureLod(uE,uv+e,l).rgb+textureLod(uE,uv-e,l).rgb+textureLod(uE,uv+vec2(e.x,-e.y),l).rgb+textureLod(uE,uv+vec2(-e.x,e.y),l).rgb)*.25; }
void main(){ vec3 c=texture(uS,uv).rgb;
  vec3 b=soft(2.,3.)*.18+soft(3.,7.)*.26+soft(4.,16.)*.30+soft(5.,34.)*.34; b*=uBloom;
  vec3 r=vec3(0.); vec2 e=uPx*2.; r+=texture(uR,uv).rgb+texture(uR,uv+vec2(e.x*1.5,0.)).rgb+texture(uR,uv-vec2(e.x*1.5,0.)).rgb+texture(uR,uv+vec2(0.,e.y*1.5)).rgb+texture(uR,uv-vec2(0.,e.y*1.5)).rgb+texture(uR,uv+e).rgb+texture(uR,uv-e).rgb+texture(uR,uv+vec2(e.x,-e.y)).rgb+texture(uR,uv+vec2(-e.x,e.y)).rgb; r*=uRays/9.;
  vec3 here=soft(2.,2.); float m=max(here.r,max(here.g,here.b)); vec3 add=(b*(1.-.80*m)+r*(1.-.94*m))*(1.-uPaper); c=1.-(1.-c)*(1.-min(add,.98));
  float g=hash(gl_FragCoord.xy+uSeed)-.5; c+=g*mix(.020,.012,uPaper);
  o=vec4(c,1.); }`;

// --- tiny matrix helpers (column major) ---
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const T = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
const Sc = s => new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]);
const Rx = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
const Ry = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
const Rz = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };

export class Glass {
  constructor(canvas, base = new URL('../images/glass/', import.meta.url).href) {
    this.canvas = canvas; this.state = defaultState(); this.quality = 1; this.swing = { z: 0, y: 0 };
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.prog = {};
    for (const [n, v, f] of [['glass', VS, GLASS], ['slab', VS, SLAB], ['lead', VS, LEAD], ['bed', VS, BED], ['line', VS, LINE], ['sprite', VS, SPRITE], ['bg', VSFULL, BG], ['rays', VSFULL, RAYS], ['post', VSFULL, POST]]) this.prog[n] = this.link(v, f, n);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.DEPTH_TEST);
    const load = (f, unit, red) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok([i, unit, red]); i.onerror = no; i.src = base + f; });
    this.ready = Promise.all([load('dove-field.webp', 0, true), load('dove-color.webp', 1), ...[1, 2, 3, 4].map(n => load(`dove-layer${n}.png`, n + 1))]).then(all => {
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      for (const [img, unit, red] of all) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, red ? gl.R8 : gl.RGB8, red ? gl.RED : gl.RGB, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      this.loaded = true; });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.loaded = false; canvas.dispatchEvent(new CustomEvent('glasslost')); });
  }
  link(v, f, name) { const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(name + ': ' + gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ': ' + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u }; }
  target(w, h, mip) { const gl = this.gl, t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  resize() { const c = this.canvas, cw = c.clientWidth, ch = c.clientHeight; if (!cw || !ch) return false;
    // cap the pixel count so a 5K display or a cheap phone does not have to work harder than it can
    const cap = this.maxPixels || (cw < 768 ? 1.5e6 : 3.4e6); let dpr = Math.min(window.devicePixelRatio || 1, 2) * this.quality; dpr = Math.min(dpr, Math.sqrt(cap / (cw * ch)));
    const w = Math.round(cw * dpr), h = Math.round(ch * dpr); if (w === this.w && h === this.h) return true;
    const gl = this.gl; for (const k of ['S', 'E', 'R']) if (this[k]) { gl.deleteTexture(this[k].t); gl.deleteFramebuffer(this[k].f); }
    this.w = c.width = w; this.h = c.height = h; const q = Math.max(1, Math.round(h / 270)); this.S = this.target(w, h); this.E = this.target(Math.ceil(w / q), Math.ceil(h / q), true); this.R = this.target(Math.ceil(w / q), Math.ceil(h / q)); return true; }
  use(n, vals = {}) { const gl = this.gl, { p, u } = this.prog[n]; gl.useProgram(p); const all = { ...this.common, ...vals };
    for (const k in all) { const l = u[k]; if (l === undefined || l === null) continue; const v = all[k];
      if (k === 'uWhich') gl.uniform1i(l, v); else if (typeof v === 'number') gl.uniform1f(l, v); else if (v.length === 2) gl.uniform2fv(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else if (v.length === 4) gl.uniform4fv(l, v); else gl.uniformMatrix4fv(l, false, v); }
    for (const [k, i] of [['uField', 0], ['uColor', 1], ['uL1', 2], ['uL2', 3], ['uL3', 4], ['uL4', 5]]) if (u[k]) gl.uniform1i(u[k], i); return u; }
  quad() { this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4); }
  tex(u, name, unit, t) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[name], unit); }
  matrices() { const s = this.state, A = this.w / this.h, near = 0.1, far = 40;
    const P = new Float32Array([CAM / A, 0, 0, 0, 0, CAM, 0, 0, 0, 0, -(far + near) / (far - near), -1, 0, 0, -2 * far * near / (far - near), 0]);
    const k = s.scale * Math.min(1, A);
    // it hangs from its loop, so it swings from there
    let m = mul(T(s.x * A, s.y, -CAM), Sc(k)); m = mul(m, T(0, LOOP_Y, 0)); m = mul(m, mul(Ry(this.swing.y), Rz(this.swing.z))); m = mul(m, T(0, -LOOP_Y, 0));
    return mul(P, mul(m, mul(Rx(s.rx), mul(Ry(s.ry), Rz(s.rz))))); }
  // where a point on the piece lands on screen, in CSS pixels (for labels)
  project(x, y, z) { const m = this.M, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * this.canvas.clientWidth, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * this.canvas.clientHeight]; }
  slabZ(i) { const s = this.state; return LAYER * (i + 1) * s.zs + s.explode * (i - 2); }
  render(time = 0) { if (!this.loaded || !this.resize()) return; const gl = this.gl, s = this.state, M = this.M = this.matrices(), A = this.w / this.h;
    // the nozzle rides the edge of the layer being printed
    let noz = [9, 9, 0], tip = s.nozzle; const L = s.layers; if (s.nozzle > 0 && L < 10) { const k = Math.floor(L), pr = L - k, d = k % 2 ? [-.7071, .7071] : [.7071, .7071], raw = (pr - .5) * 2.7, c = Math.max(-.9, Math.min(.9, raw)), half = Math.sqrt(Math.max(0, .92 * .92 - c * c)), tri = Math.abs(((pr * 34 + time * .9) % 2) - 1) * 2 - 1; noz = [d[0] * c - d[1] * half * tri, d[1] * c + d[0] * half * tri - .045, LAYER * (k + 1) * s.zs]; tip *= Math.max(0, Math.min(1, (1.02 - Math.abs(raw)) / .12)); } // lifts off between layers
    this.common = { uM: M, uExt: 1, uZ: 0, uPaper: s.paper, uDraw: s.draw, uInk: s.ink, uFill: s.fill, uPickAmt: s.pickAmt, uPick: s.pick, uLayers: L, uLight: s.light, uFront: s.front, uNozzle: tip, uNoz: noz, uAspect: A, uTime: time, uSun: [s.sunX, s.sunY], uRay: [s.rayX, s.rayY], uGlow: s.glow, uEmit: 0, uAlpha: 1, uBed: s.bed, uSeed: (time * 60 | 0) % 97 };
    const over = () => gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA), z4 = LAYER * 4 * s.zs;
    // 1. the scene
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.S.f); gl.viewport(0, 0, this.w, this.h); gl.disable(gl.BLEND); this.use('bg'); this.quad(); gl.enable(gl.BLEND); over();
    if (s.bed > .001) { this.use('bed', { uExt: 3 }); this.quad(); }
    if (s.thread > .001) { const top = 6, m = mul(M, mul(T(0, (LOOP_Y + top) / 2, 0), new Float32Array([1.1 / (this.h * s.scale * Math.min(1, A)), 0, 0, 0, 0, (top - LOOP_Y) / 2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]))); this.use('line', { uM: m, uCol: [.55, .50, .44, .55 * s.thread] }); this.quad(); }
    const tilted = Math.abs(s.rx) + Math.abs(s.ry) > .12 || s.explode > .001;
    if (s.explode > .001) { const n = 3; // pulled apart: each layer is its own sheet, and overlapping sheets really do multiply
      for (let i = 0; i < 4; i++) { const z = this.slabZ(i), th = LAYER * s.zs * .9; gl.blendFunc(gl.DST_COLOR, gl.ZERO); for (let j = 0; j < n; j++) { this.use('slab', { uZ: z + th * (j / n - 1), uWhich: i, uShare: 1 / n }); this.quad(); }
        over(); this.use('lead', { uZ: z, uK: i, uShade: 1.15, uAlpha: .85 }); this.quad(); } }
    else { this.use('glass', { uZ: z4 }); this.quad(); }
    // the silver line keeps climbing after the colour stops
    const lift = s.explode * 2, first = s.explode > .001 ? 4 : (tilted ? 0 : 9), last = Math.min(9, Math.ceil(L) - 1);
    if (!tilted && last < 9) { this.use('lead', { uZ: z4, uK: Math.max(0, last), uShade: 1 }); this.quad(); }
    else for (let k = first; k <= last; k++) for (let j = tilted ? 2 : 0; j >= 0; j--) { this.use('lead', { uZ: LAYER * (k + 1 - j / 3) * s.zs + lift, uK: k, uShade: k === last && j === 0 ? 1 : .46 + .03 * k + (j === 1 ? .12 : 0) }); this.quad(); }
    if (s.nozzle > .001 && L < 10 && L > 0) { gl.blendFunc(gl.ONE, gl.ONE); const c = .09, m = mul(M, mul(T(noz[0], noz[1], noz[2] + .012), Sc(c))); this.use('sprite', { uM: m, uCol: [1, .66, .36, tip] }); this.quad(); }
    // 2. only the light that makes it through, small, for glow and rays
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, this.E.f); gl.viewport(0, 0, this.E.w, this.E.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const glow = s.paper < .995 && (s.light > .001 || s.nozzle > .001 || s.front > .001);
    if (glow) { this.use('glass', { uZ: z4, uEmit: 1 }); this.quad(); if (s.nozzle > .001 && L < 10 && L > 0) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const m = mul(M, mul(T(noz[0], noz[1], noz[2] + .012), Sc(.16))); this.use('sprite', { uM: m, uCol: [1, .6, .3, tip] }); this.quad(); gl.disable(gl.BLEND); } }
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this.E.t); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.R.f); gl.clear(gl.COLOR_BUFFER_BIT); if (glow && s.rays > .001) { const u = this.use('rays'); this.tex(u, 'uE', 7, this.E.t); this.quad(); }
    // 3. together
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.w, this.h); const u = this.use('post', { uRays: s.rays, uBloom: s.bloom, uPx: [1 / this.E.w, 1 / this.E.h] }); this.tex(u, 'uS', 6, this.S.t); this.tex(u, 'uE', 7, this.E.t); this.tex(u, 'uR', 8, this.R.t); this.quad(); }
}

// Runs a scene only while it is on screen, and eases its resolution down if the device is struggling.
export function run(glass, { frame, still = false }) {
  let vis = false, raf = 0, last = 0, slow = 0, n = 0;
  const loop = t => { raf = 0; if (!vis) return; const dt = last ? t - last : 16; last = t;
    if (dt < 100) { slow += dt; n++; if (n === 45) { const avg = slow / n; if (avg > 21 && glass.quality > .55) glass.quality *= .82; slow = n = 0; } }
    frame(t / 1000, Math.min(dt, 50) / 1000); glass.render(t / 1000); if (!still) raf = requestAnimationFrame(loop); };
  const kick = () => { if (vis && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
  if (window.__capture) { window.__draw = t => { frame(t, 1 / 30); glass.render(t); }; return { kick() { } }; }
  new IntersectionObserver(e => { vis = e[0].isIntersecting && !document.hidden; kick(); }).observe(glass.canvas);
  document.addEventListener('visibilitychange', () => { const r = glass.canvas.getBoundingClientRect(); vis = !document.hidden && r.bottom > 0 && r.top < innerHeight; kick(); });
  addEventListener('resize', kick); return { kick };
}
