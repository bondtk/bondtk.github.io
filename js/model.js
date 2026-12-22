// A small 3D viewer for the print files. It loads only when someone asks to see a model.
// The file is a plain list of triangle corners, three 16-bit numbers each, made by tools/add/core.py.
const VS = `#version 300 es
in vec3 p; uniform vec2 turn; uniform float wide; out vec3 v;
void main(){ float a=turn.x,b=turn.y; vec3 q=p/32000.; q=vec3(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a),q.z); q=vec3(q.x,q.z*cos(b)+q.y*sin(b),q.y*cos(b)-q.z*sin(b)); v=q; float d=4.+q.z; float k=3.1*min(1.,wide); gl_Position=vec4(q.x*k/wide,q.y*k,(d-4.)*.4*d*.5,d); }`;
const FS = `#version 300 es
precision highp float; in vec3 v; out vec4 c;
void main(){ vec3 n=normalize(cross(dFdx(v),dFdy(v))); if(n.z>0.) n=-n; float k=max(dot(n,normalize(vec3(-.5,.8,-.7))),0.),r=max(dot(n,normalize(vec3(.9,.1,-.3))),0.); c=vec4(vec3(.957,.937,.902)*(.16+.74*k)+vec3(.75,.36,.23)*r*.35,1.); }`;
export async function look(box, url, calm) {
  const cv = box.querySelector('canvas'), gl = cv.getContext('webgl2', { antialias: true }); if (!gl) throw new Error('no WebGL');
  const res = await fetch(url); if (!res.ok) throw new Error('no file'); const data = new Int16Array(await res.arrayBuffer());
  const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(pr, sh); } gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('shader'); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 3, gl.SHORT, false, 0, 0); gl.enable(gl.DEPTH_TEST);
  const turn = gl.getUniformLocation(pr, 'turn'), wide = gl.getUniformLocation(pr, 'wide'); let a = -.6, b = .45, spin = !calm, raf = 0, last = 0;
  const draw = t => { raf = 0; if (!box.isConnected) return; if (spin) { a += Math.min(50, t - last) * .0004; } last = t; const d = Math.min(devicePixelRatio, 2), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform2f(turn, a, b); gl.uniform1f(wide, w / h); gl.drawArrays(gl.TRIANGLES, 0, data.length / 3); if (spin) go(); };
  const go = () => { raf ||= requestAnimationFrame(draw); }; go(); new ResizeObserver(go).observe(cv);
  let from = null; cv.addEventListener('pointerdown', e => { spin = false; from = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointerup', () => { from = null; });
  cv.addEventListener('pointermove', e => { if (!from) return; a += (e.clientX - from[0]) * .01; b = Math.max(-1.5, Math.min(1.5, b + (e.clientY - from[1]) * .01)); from = [e.clientX, e.clientY]; go(); });
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15] }[e.key]; if (!k) return; e.preventDefault(); spin = false; a += k[0]; b = Math.max(-1.5, Math.min(1.5, b + k[1])); go(); });
}
