// Bosh sahifa sahnasi: portret chuqurlik xaritasi bilan 3D bo'ladi, .glass yozuvlar uni linza kabi sindiradi.
(function () {
  var root = document.documentElement;
  var canvas = document.querySelector(".scene canvas");
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };

  // ---- kartalar portret ortidan chiqib keladi
  var pops = Array.prototype.slice.call(document.querySelectorAll(".pop"));
  var acts = Array.prototype.slice.call(document.querySelectorAll("[data-pose]"));
  var vw = 0, vh = 0;
  function place(el) {
    var x = 0, y = 0, n = el;
    while (n) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight };
  }
  function measure() {
    vw = root.clientWidth; vh = innerHeight;
    pops.forEach(function (el) { el._p = place(el); });
    acts.forEach(function (el) { el._p = place(el); });
  }
  function moveCards(y) {
    pops.forEach(function (el) {
      var p = el._p, top = p.y - y;
      var t = clamp((vh * 1.02 - top) / (vh * .55), 0, 1), e = ease(t);
      // sahifa oxiridagilar to'liq ochilib ulgursin
      if (y > document.body.scrollHeight - vh - 4) e = 1;
      var gone = clamp((vh * .12 - (top + p.h)) / (vh * .3), 0, 1);
      if (top > vh * 1.3 || top + p.h < -vh * .6) { el.style.opacity = 0; return; }
      if (e === 1 && !gone) { el.style.transform = ""; el.style.opacity = ""; return; }
      var side = vw / 2 - (p.x + p.w / 2), turn = clamp(side / 300, -1, 1) || .4;
      if (vw < 800) turn = el._i % 2 ? .5 : -.5;
      el.style.transform = "translate3d(" + (side * .8 * (1 - e)).toFixed(1) + "px," + (-vh * .1 * (1 - e)).toFixed(1) + "px," +
        (-900 * (1 - e) - 300 * gone).toFixed(1) + "px) rotateY(" + (turn * 62 * (1 - e)).toFixed(2) + "deg) rotateX(" + (24 * gone).toFixed(2) + "deg)";
      el.style.opacity = (clamp(t * 1.8, 0, 1) * (1 - gone * .8)).toFixed(3);
    });
  }
  pops.forEach(function (el, i) { el._i = i; });

  // menyuda qaysi bo'limdaligimiz
  var links = Array.prototype.slice.call(document.querySelectorAll("[data-nav]"));
  function mark(y) {
    var now = "";
    acts.forEach(function (a) { if (a._p.y - y < vh * .5) now = a.id; });
    links.forEach(function (a) {
      if (a.dataset.nav && a.dataset.nav === now) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  }

  // ---- portret holati: [x, y, kattalik, burilish, egilish, yorug'lik]. x ekran yarmiga nisbatan
  var WIDE = {
    top: [[0, -.1, .9, -.04, 0, 1], [0, .02, 1.12, .08, .02, 1]],
    about: [[.46, -.04, .98, -.11, 0, .95], [.5, 0, 1.02, -.08, .02, .9]],
    path: [[-.5, -.05, 1, .11, 0, .9], [-.52, .02, 1.06, .07, .03, .8]],
    work: [[.52, -.05, 1, -.11, .01, .75], [.55, 0, 1.08, -.07, .03, .7]],
    post: [[.5, -.05, .98, -.11, .01, .9], [0, .12, .9, .04, 0, .55]],
    contact: [[0, .3, .56, -.07, 0, 1], [0, .3, .56, .01, 0, 1]]
  };
  var TALL = {
    top: [[0, .12, .84, -.04, 0, 1], [0, .2, .95, .07, .01, 1]],
    about: [[.1, .3, .8, -.10, 0, .46], [.1, .34, .82, -.05, .02, .42]],
    path: [[-.1, .2, .86, .10, 0, .6], [-.1, .24, .9, .04, .02, .42]],
    work: [[.1, .2, .86, -.10, .01, .55], [.1, .24, .9, -.04, .02, .42]],
    post: [[0, .2, .8, .11, 0, .42], [0, .2, .8, -.04, 0, .42]],
    contact: [[0, .5, .34, -.07, 0, 1], [0, .5, .34, .01, 0, 1]]
  };
  function poseAt(y) {
    var set = vw / vh > .85 ? WIDE : TALL, keys = [], end = document.body.scrollHeight - vh;
    acts.forEach(function (a, i) {
      var k = set[a.dataset.pose], from = a._p.y - vh * .25, to = a._p.y + a._p.h - vh * 1.05;
      if (!i) from = 0;
      if (i === acts.length - 1) { from = Math.min(from, end - 1); to = end; }
      keys.push([from, k[0]], [Math.max(to, from + 1), k[1]]);
    });
    for (var i = 0; i < keys.length - 1; i++) {
      var a = keys[i], b = keys[i + 1];
      if (y <= b[0] || i === keys.length - 2) {
        var t = clamp((y - a[0]) / Math.max(1, b[0] - a[0]), 0, 1);
        if (i % 2) t = t * t * (3 - 2 * t);
        return a[1].map(function (v, j) { return mix(v, b[1][j], t); });
      }
    }
  }

  // ---- WebGL
  var gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  var VS = "#version 300 es\nprecision highp float;";
  var FULL = VS + "in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a*2.-1.,0.,1.);}";

  var BACK = VS + "in vec2 v;out vec4 o;uniform vec2 res;uniform vec4 pose;uniform vec2 eye;uniform float day;" +
    "float n(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}" +
    "void main(){vec2 p=(v*2.-1.)*vec2(res.x/res.y,1.);vec2 c=vec2(pose.x*res.x/res.y,pose.y+.22*pose.z);" +
    "vec3 col=vec3(.040,.042,.054),sun=vec3(.868,.902,.888);" +
    "float d=length((p-c)*vec2(1.,.92))/pose.z;" +
    "float q=pow(max(0.,1.-d/1.15),1.7);col+=vec3(.36,.37,.44)*q*pose.w;sun+=vec3(.12,.09,.10)*q;" +
    "float w=length(p-c-vec2(-.75+eye.x*.3,-.5+eye.y*.2))/pose.z;q=pow(max(0.,1.-w/.95),2.2);col+=vec3(.42,.20,.06)*q*.75;sun-=vec3(-.05,.10,.26)*q;" +
    "float t=length(p-c-vec2(.95+eye.x*.2,-.25))/pose.z;q=pow(max(0.,1.-t/.95),2.);col+=vec3(.05,.20,.22)*q*.9;sun-=vec3(.26,.06,.07)*q;" +
    "col=mix(col,sun,day);" +
    "col+=(n(gl_FragCoord.xy)-.5)*.014;o=vec4(col,1.);}";

  // a: 0..1 to'r. Chuqurlik xaritasi nuqtalarni oldinga suradi, keyin butun hajm buriladi.
  var FACE_V = VS + "in vec2 a;out vec2 v;out vec3 nn;uniform sampler2D dep;uniform vec2 res;uniform vec4 pose;uniform vec2 rot;" +
    "float h(vec2 u){return texture(dep,u).r;}" +
    "void main(){v=vec2(a.x,1.-a.y);float e=.012,z=h(v)*.06;" +
    "nn=normalize(vec3(-(h(v+vec2(e,0.))-h(v-vec2(e,0.)))*.06/(4.*e),(h(v+vec2(0.,e))-h(v-vec2(0.,e)))*.06/(4.*e),1.));" +
    "vec3 p=vec3(a*2.-1.,z-.03);float cy=cos(rot.x),sy=sin(rot.x),cx=cos(rot.y),sx=sin(rot.y);" +
    "p=vec3(p.x*cy+p.z*sy,p.y,p.z*cy-p.x*sy);p=vec3(p.x,p.y*cx-p.z*sx,p.z*cx+p.y*sx);" +
    "nn=vec3(nn.x*cy+nn.z*sy,nn.y,nn.z*cy-nn.x*sy);" +
    "p*=pose.z;gl_Position=vec4(p.x*res.y/res.x+pose.x,p.y+pose.y,-p.z*.3,1.);}";
  var FACE_F = VS + "in vec2 v;in vec3 nn;out vec4 o;uniform sampler2D img;uniform vec4 pose;uniform vec2 eye;uniform float day;" +
    "void main(){vec4 c=texture(img,v);if(c.a<.02)discard;vec3 n=normalize(nn);" +
    "float l=dot(n,normalize(vec3(eye.x*.9-.15,.35+eye.y*.5,.9)));" +
    "vec3 col=c.rgb*mix(.78,1.04,smoothstep(.5,1.,l));" +
    "float rim=pow(1.-clamp(n.z,0.,1.),2.);col+=min(rim*6.,1.)*c.rgb*mix(vec3(1.3,.75,.35),vec3(.35,.8,.9),smoothstep(-.4,.4,n.x))*.7;" +
    // yorug' rejimda rasm qorong'ilashmaydi, fonga singib matnga joy beradi
    "o=vec4(mix(col*mix(.25,1.,pose.w),mix(col,vec3(.868,.902,.888),clamp((.8-pose.w)*1.85,0.,.72)),day),c.a);}";

  // shisha yozuv: harf ichidagi balandlikdan normal olinadi, sahna shu bo'yicha siniq ko'rinadi
  var GLASS_V = VS + "in vec2 a;out vec2 v;out vec2 s;uniform vec4 box;void main(){v=vec2(a.x,1.-a.y);vec2 p=box.xy+a*box.zw;s=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
  var GLASS_F = VS + "in vec2 v;in vec2 s;out vec4 o;uniform sampler2D txt,scn;uniform vec2 size,res,eye;uniform float em,show,day;" +
    "float L(vec2 u,float l){vec2 q=exp2(l)*.5/size;return .25*(textureLod(txt,u+q,l).r+textureLod(txt,u-q,l).r+textureLod(txt,u+vec2(q.x,-q.y),l).r+textureLod(txt,u+vec2(-q.x,q.y),l).r);}" +
    "float H(vec2 u,float b){return .2*L(u,b-3.)+.3*L(u,b-2.)+.5*L(u,b-1.);}" +
    "vec3 S(vec2 u,float l){return textureLod(scn,clamp(u,.002,.998),l).rgb;}" +
    "void main(){float m=texture(txt,v).r;float b=log2(em*.085);" +
    "float sh=L(v-vec2(0.,em*.035)/size,b);" +
    "if(m<.004){o=vec4(0.,0.,0.,sh*mix(.34,.16,day)*show);return;}" +
    "vec2 e=vec2(em*.012)/size;float h=H(v,b);" +
    "vec2 g=vec2(H(v+vec2(e.x,0.),b)-H(v-vec2(e.x,0.),b),H(v+vec2(0.,e.y),b)-H(v-vec2(0.,e.y),b));" +
    "vec3 n=normalize(vec3(-g.x*4.2,g.y*4.2,1.));" +
    "vec2 k=-n.xy*em*.30/res;" +
    "vec3 c=vec3(S(s+k*.86,1.6).r,S(s+k,1.6).g,S(s+k*1.16,1.6).b);" +
    "vec3 lit=c*1.25+vec3(.17,.175,.19)+.10*(1.-v.y);" +
    // kunduzi: och joy ustida to'q shisha, qora futbolka ustida och shisha
    "float lum=dot(S(s,5.),vec3(.3,.6,.1));" +
    "c=mix(lit,mix(lit+.22,c*vec3(.20,.33,.36)+vec3(.02,.05,.06)+.10*(1.-v.y),smoothstep(.16,.5,lum)),day);" +
    "vec3 lt=normalize(vec3(-.5+eye.x*.9,.75+eye.y*.5,.55)),lb=normalize(vec3(.6-eye.x*.5,-.7,.5));" +
    "float edge=1.-smoothstep(.45,.98,h);" +
    "c+=pow(max(0.,dot(n,lt)),7.)*.95*edge+pow(max(0.,dot(n,lb)),9.)*vec3(1.,.82,.6)*.55*edge;" +
    "c+=edge*.10;" +
    "float a=m*show;o=vec4(c,mix(sh*mix(.34,.16,day)*show,1.,a));o.rgb*=a/max(o.a,1e-3);}";

  function program(vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) {
      var s = gl.createShader(x[0]);
      gl.shaderSource(s, x[1]);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {};
    for (var i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      var name = gl.getActiveUniform(p, i).name;
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p: p, u: u };
  }
  function texture(src, mips) {
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  var back, face, glass, quad, grid, count, img, dep, scn, fbo, zbuf, W = 0, H = 0, dpr = 1, words = [];
  var NX = 110, NY = 110;

  function setup(a, b) {
    back = program(FULL, BACK); face = program(FACE_V, FACE_F); glass = program(GLASS_V, GLASS_F);
    quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    var pts = [], idx = [], x, y;
    for (y = 0; y <= NY; y++) for (x = 0; x <= NX; x++) pts.push(x / NX, y / NY);
    for (y = 0; y < NY; y++) for (x = 0; x < NX; x++) { var i = y * (NX + 1) + x; idx.push(i, i + 1, i + NX + 1, i + 1, i + NX + 2, i + NX + 1); }
    grid = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, grid);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    count = idx.length;
    gl.enableVertexAttribArray(0);
    img = texture(a, true); dep = texture(b, false);
    scn = gl.createTexture(); fbo = gl.createFramebuffer(); zbuf = gl.createRenderbuffer();
  }
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    var w = canvas.clientWidth, h = canvas.clientHeight;
    dpr = Math.min(dpr, Math.sqrt(4.2e6 / (w * h)));
    w = Math.round(w * dpr); h = Math.round(h * dpr);
    if (w === W && h === H) return;
    W = canvas.width = w; H = canvas.height = h;
    gl.bindTexture(gl.TEXTURE_2D, scn);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, zbuf);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scn, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, zbuf);
  }

  // har bir .glass so'z bitta oq-qora rasmga chiziladi
  function write() {
    words.forEach(function (w) { gl.deleteTexture(w.t); });
    words = [];
    document.querySelectorAll(".glass").forEach(function (el) {
      if (!el.offsetWidth) return;
      var cs = getComputedStyle(el), px = parseFloat(cs.fontSize), pad = px * .22;
      var c = document.createElement("canvas"), x = c.getContext("2d");
      c.width = Math.ceil((el.offsetWidth + pad * 2) * dpr);
      c.height = Math.ceil((el.offsetHeight + pad * 2) * dpr);
      x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height);
      x.scale(dpr, dpr);
      x.font = cs.fontWeight + " " + px + "px " + cs.fontFamily;
      if ("letterSpacing" in x) x.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
      x.fillStyle = "#fff";
      var m = x.measureText("H"), asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
      x.fillText(el.innerText.trim(), pad, pad + (el.offsetHeight - asc - desc) / 2 + asc);
      words.push({ el: el, t: texture(c, true), pad: pad, px: px, w: c.width, h: c.height });
    });
  }

  var pose = null, eye = [0, 0], aim = [0, 0];
  var isDay = function () { return root.dataset.theme === "light" ? 1 : 0; }, day = isDay();
  function draw() {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, W, H);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.useProgram(back.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var P = [pose[0], pose[1], pose[2], pose[5]];
    gl.uniform2f(back.u.res, W, H); gl.uniform4fv(back.u.pose, P); gl.uniform2fv(back.u.eye, eye); gl.uniform1f(back.u.day, day);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(face.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, grid);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, img);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dep);
    gl.uniform1i(face.u.img, 0); gl.uniform1i(face.u.dep, 1);
    gl.uniform2f(face.u.res, W, H); gl.uniform4fv(face.u.pose, P); gl.uniform2fv(face.u.eye, eye); gl.uniform1f(face.u.day, day);
    gl.uniform2f(face.u.rot, pose[3] + eye[0] * .05, pose[4] - eye[1] * .03);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.DEPTH_TEST);

    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scn);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    var ch = canvas.clientHeight, cw = canvas.clientWidth, seen = words.filter(function (w) {
      w.r = w.el.getBoundingClientRect();
      return w.r.bottom + w.pad > 0 && w.r.top - w.pad < ch;
    });
    if (!seen.length) return;
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(glass.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(glass.u.scn, 0); gl.uniform1i(glass.u.txt, 1);
    gl.uniform2f(glass.u.res, W, H); gl.uniform2fv(glass.u.eye, eye); gl.uniform1f(glass.u.day, day);
    gl.activeTexture(gl.TEXTURE1);
    seen.forEach(function (w) {
      var bw = w.w / dpr, bh = w.h / dpr, l = w.r.left - w.pad, t = w.r.top - w.pad;
      gl.bindTexture(gl.TEXTURE_2D, w.t);
      gl.uniform4f(glass.u.box, l / cw * 2 - 1, 1 - (t + bh) / ch * 2, bw / cw * 2, bh / ch * 2);
      gl.uniform2f(glass.u.size, w.w, w.h);
      gl.uniform1f(glass.u.em, w.px * dpr);
      gl.uniform1f(glass.u.show, 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }

  // ---- faqat biror narsa o'zgarganda chizamiz, sahifa jim turganda protsessor ishlamaydi
  var on = false, queued = false, lastY = -1;
  function frame() {
    queued = false;
    var y = scrollY, moving = false;
    if (y !== lastY) { if (!calm) moveCards(y); mark(y); lastY = y; }
    if (!on) return;
    var want = poseAt(y);
    if (!pose || calm) pose = want;
    else pose = pose.map(function (v, i) {
      var d = want[i] - v;
      if (Math.abs(d) < .0006) return want[i];
      moving = true;
      return v + d * .13;
    });
    eye = eye.map(function (v, i) {
      var d = aim[i] - v;
      if (Math.abs(d) < .002) return aim[i];
      moving = true;
      return v + d * .07;
    });
    var toDay = isDay() - day;
    if (calm || Math.abs(toDay) < .01) day = isDay(); else { day += toDay * .16; moving = true; }
    draw();
    if (moving) ask();
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(frame); } }

  function layout() {
    measure();
    if (on) { resize(); write(); }
    lastY = -1;
    ask();
  }
  measure();
  addEventListener("scroll", ask, { passive: true });
  var wide = 0, tall = 0, timer;
  addEventListener("resize", function () {
    // telefonda manzil qatori yashirinsa faqat bo'y o'zgaradi, harflarni qayta chizish shart emas
    if (innerWidth === wide && Math.abs(innerHeight - tall) < 130) { measure(); ask(); return; }
    wide = innerWidth; tall = innerHeight;
    clearTimeout(timer); timer = setTimeout(layout, 120);
  });
  wide = innerWidth; tall = innerHeight;
  document.addEventListener("sitelang", layout);
  addEventListener("load", layout);
  new MutationObserver(ask).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  if ("ResizeObserver" in window) new ResizeObserver(function () { measure(); lastY = -1; ask(); }).observe(document.querySelector("main"));
  if (!calm && matchMedia("(hover: hover)").matches) addEventListener("pointermove", function (e) {
    aim = [e.clientX / vw * 2 - 1, 1 - e.clientY / vh * 2];
    ask();
  }, { passive: true });
  ask();

  function image(src) {
    return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; });
  }
  if (!gl) return;
  var still = document.querySelector(".scene img");
  Promise.all([image(still.src), image(canvas.dataset.depth), document.fonts.load("800 100px Geologica", "Ismat o'z").catch(function () {})]).then(function (r) {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    setup(r[0], r[1]);
    on = true;
    root.classList.add("gl");
    layout();
  }).catch(function (e) { on = false; root.classList.remove("gl"); console.warn("3D sahna ochilmadi:", e); });
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); on = false; root.classList.remove("gl"); });
  canvas.addEventListener("webglcontextrestored", function () { location.reload(); });
})();
