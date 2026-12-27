// Acabado de imagen: brillo suave, contraste, tono frío en sombras y cálido en luces, viñeta y, en Alta, sombra de contacto.
import * as T from '../../vendor/three.js';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r) {
    this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.q); const M = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false });
    this.bright = M({ t: { value: null }, p: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 p;varying vec2 v;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)<.5?-1.:1.);c+=min(texture2D(t,v+o*p).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.72,1.5,l),1.);}');
    this.blur = M({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 d;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
    this.out = M({ t: { value: null }, b: { value: null }, b2: { value: null }, z: { value: null }, nf: { value: new T.Vector2(.5, 220) }, px: { value: new T.Vector2() }, a: { value: 1 }, k: { value: 0 }, ao: { value: 0 }, ex: { value: 1 } }, `uniform sampler2D t,b,b2,z;uniform vec2 nf,px;uniform float a,k,ao,ex;varying vec2 v;
      float ld(vec2 u){float d=texture2D(z,u).x*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-d*(nf.y-nf.x));}
      vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec3 c=texture2D(t,v).rgb;
        if(ao>0.){float d=ld(v),o=0.,n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,r=.55/d;for(int i=0;i<10;i++){float f=(float(i)+.5)/10.,g=n+float(i)*2.4;vec2 u=v+vec2(cos(g),sin(g)*a)*r*sqrt(f)*.9;float e=d-ld(u);o+=smoothstep(.03,.3,e)*(1.-smoothstep(.6,1.6,e));}c*=1.-ao*o/10.*step(d,120.);}
        c+=texture2D(b,v).rgb*.42+texture2D(b2,v).rgb*.5;c*=ex;c=aces(c*.92);
        float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.04);c=mix(c*mix(vec3(.80,.93,1.10),vec3(1.),smoothstep(0.,.42,l)),c*vec3(1.05,1.,.93),smoothstep(.35,.95,l));c=mix(c,c*c*(3.-2.*c),.42);
        vec2 q=(v-.5)*vec2(1.05,1.15);c*=1.-.42*smoothstep(.22,.85,dot(q,q)*1.9);
        c=pow(max(c,0.),vec3(1./2.2));c+=(fract(sin(dot(gl_FragCoord.xy+k,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;gl_FragColor=vec4(c,1.);}`);
  }
  size(w, h, lvl) { this.free(); this.lvl = lvl; const o = { type: T.HalfFloatType, depthBuffer: false }; this.rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: lvl > 1 ? 4 : 2 }); if (lvl > 1) { this.rt.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); } const a = Math.max(2, w >> 2), b = Math.max(2, h >> 2); this.A = [0, 1].map(() => new T.WebGLRenderTarget(a, b, o)); this.B = [0, 1].map(() => new T.WebGLRenderTarget(a >> 1, b >> 1, o)); this.w = w; this.h = h; }
  free() { for (const x of [this.rt, ...(this.A || []), ...(this.B || [])]) { x?.depthTexture?.dispose(); x?.dispose(); } }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, cam, ex = 1) {
    const r = this.r, U = this.out.uniforms; r.setRenderTarget(this.rt); r.render(scene, cam); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    this.bright.uniforms.t.value = this.rt.texture; this.bright.uniforms.p.value.set(1.5 / this.w, 1.5 / this.h); this.pass(this.bright, this.A[0]);
    const bl = (s, d, x, y) => { this.blur.uniforms.t.value = s.texture; this.blur.uniforms.d.value.set(x / d.width, y / d.height); this.pass(this.blur, d); }; bl(this.A[0], this.A[1], 1, 0); bl(this.A[1], this.A[0], 0, 1); bl(this.A[0], this.B[0], 1.6, 0); bl(this.B[0], this.B[1], 0, 1.6); bl(this.B[1], this.B[0], 2.4, 0); bl(this.B[0], this.B[1], 0, 2.4);
    U.t.value = this.rt.texture; U.b.value = this.A[0].texture; U.b2.value = this.B[1].texture; U.z.value = this.rt.depthTexture; U.ao.value = this.lvl > 1 ? .8 : 0; U.nf.value.set(cam.near, cam.far); U.a.value = this.w / this.h; U.k.value = (U.k.value + 7.3) % 97; U.ex.value = ex; this.pass(this.out, null); r.shadowMap.autoUpdate = sh;
  }
}
