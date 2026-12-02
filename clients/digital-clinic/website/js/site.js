(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Hero background: original "silk" shader (domain-warped noise folded through a sine,
     lit by a small offset sample) in the brand colours, with film grain. Drawn at reduced
     resolution and about 30 fps, paused when off screen or the tab is hidden, and frozen on
     a single frame for reduced motion. */
  var canvas = document.querySelector('.film-canvas');
  var gl = canvas && (canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }) ||
                      canvas.getContext('experimental-webgl'));
  if (gl) {
    var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
    var FS = [
      'precision highp float;',
      'uniform vec2 u_res;uniform float u_time;',
      'uniform vec3 c0,c1,c2,c3;',
      'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
      'float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);',
      ' return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}',
      'float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);',
      ' for(int i=0;i<4;i++){v+=a*noise(p);p=m*p;a*=.5;}return v;}',
      'float silk(vec2 p,float t){',
      ' vec2 q=vec2(fbm(p*.8+vec2(0.,t*.06)),fbm(p*.8+vec2(5.2,1.3)-t*.05));',
      ' vec2 r=vec2(fbm(p*.8+2.*q+vec2(1.7,9.2)+t*.07),fbm(p*.8+2.*q+vec2(8.3,2.8)-t*.05));',
      ' float f=fbm(p*.7+1.8*r);',
      ' return .5+.5*sin(3.6*(p.x*.6-p.y*.8)+10.*f+t*.12);}',
      'void main(){',
      ' vec2 uv=gl_FragCoord.xy/u_res;',
      ' vec2 p=(gl_FragCoord.xy-.5*u_res)/u_res.y*1.5;',
      ' float t=u_time;',
      ' float s=silk(p,t);',
      ' float s2=silk(p+vec2(.012,.01),t);',
      ' float light=clamp((s-s2)*9.+.5,0.,1.);',
      ' vec3 col=mix(c0,c1,smoothstep(.2,.6,s));',
      ' col=mix(col,c2,smoothstep(.55,.88,s));',
      ' col=mix(col,c3,smoothstep(.8,1.,s)*smoothstep(.45,1.,light)*.85);',
      ' col+=(light-.5)*.22*vec3(1.,.62,.4)*smoothstep(.3,.95,s);',
      ' float mask=smoothstep(.05,.8,uv.x)*(.6+.4*smoothstep(0.,.7,uv.y));',
      ' col=mix(c0,col,.2+.8*mask);',
      ' col*=1.-.3*pow(length(uv-.5)*1.15,2.);',
      ' col+=(hash(gl_FragCoord.xy+fract(t*7.)*97.)-.5)*.06;',
      ' gl_FragColor=vec4(col,1.);}'
    ].join('\n');
    var sh = function (type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.useProgram(prog);
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, 'a');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      var hex = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); };
      /* ink, rust deep, rust, warm amber highlight */
      [['c0', '#14181C'], ['c1', '#5A2414'], ['c2', '#C8552F'], ['c3', '#F2A15C']].forEach(function (c) {
        gl.uniform3fv(gl.getUniformLocation(prog, c[0]), hex(c[1]));
      });
      var uRes = gl.getUniformLocation(prog, 'u_res'), uTime = gl.getUniformLocation(prog, 'u_time');
      var SCALE = 0.6, SPEED = 0.35;
      var size = function () {
        var w = Math.max(1, Math.round(canvas.clientWidth * SCALE)), h = Math.max(1, Math.round(canvas.clientHeight * SCALE));
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
        gl.uniform2f(uRes, w, h);
      };
      var t0 = performance.now(), last = 0, raf = 0, visible = true, offset = 12.0;
      var draw = function (now) {
        size();
        gl.uniform1f(uTime, offset + (reduce ? 0 : (now - t0) / 1000 * SPEED));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        canvas.classList.add('on');
      };
      var loop = function (now) {
        raf = 0;
        if (!visible || document.hidden) return;
        if (now - last > 33) { last = now; draw(now); }
        raf = requestAnimationFrame(loop);
      };
      var start = function () { if (!raf && !reduce) raf = requestAnimationFrame(loop); };
      draw(performance.now());
      if (!reduce) {
        start();
        document.addEventListener('visibilitychange', start);
        if ('IntersectionObserver' in window) {
          new IntersectionObserver(function (es) { visible = es[0].isIntersecting; start(); }).observe(canvas);
        }
      }
      window.addEventListener('resize', function () { if (reduce) draw(performance.now()); });
    }
  }

  /* Pathway accordion: hover (mouse), tap or keyboard focus opens a stage. While in view it
     steps through the stages on its own until the visitor interacts, then it stops for good. */
  var stagesEl = document.querySelector('.stages');
  if (stagesEl) {
    var items = Array.prototype.slice.call(stagesEl.querySelectorAll('.stage'));
    var DWELL = 5500, current = 0, timer = 0, userTook = false, inView = false;
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    stagesEl.style.setProperty('--dwell', DWELL + 'ms');
    var setActive = function (n) {
      current = n;
      items.forEach(function (li, i) {
        var on = i === n;
        li.classList.toggle('is-active', on);
        li.querySelector('.stage-tab').setAttribute('aria-expanded', on ? 'true' : 'false');
        /* restart the timer bar animation on the newly active card */
        var bar = li.querySelector('.stage-timer'); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
      });
    };
    var stopAuto = function () { userTook = true; stagesEl.classList.remove('auto'); clearTimeout(timer); };
    var schedule = function () {
      clearTimeout(timer);
      if (userTook || reduce || !inView) { stagesEl.classList.remove('auto'); return; }
      stagesEl.classList.add('auto');
      timer = setTimeout(function () { setActive((current + 1) % items.length); schedule(); }, DWELL);
    };
    items.forEach(function (li, i) {
      if (finePointer) li.addEventListener('mouseenter', function () { stopAuto(); setActive(i); });
      li.addEventListener('click', function (e) { if (e.target.closest('a')) return; stopAuto(); setActive(i); });
      li.querySelector('.stage-tab').addEventListener('focus', function () { stopAuto(); setActive(i); });
      li.querySelector('.stage-tab').addEventListener('keydown', function (e) {
        var k = e.key, d = (k === 'ArrowRight' || k === 'ArrowDown') ? 1 : (k === 'ArrowLeft' || k === 'ArrowUp') ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        items[(i + d + items.length) % items.length].querySelector('.stage-tab').focus();
      });
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { inView = es[0].isIntersecting; schedule(); }, { threshold: 0.35 }).observe(stagesEl);
    }
  }

  /* Method panel: plays the example consultation (phases 1-4) while in view, then loops.
     Clicking a step jumps to that phase and stops the loop. */
  var method = document.querySelector('.method');
  if (method) {
    var steps = Array.prototype.slice.call(method.querySelectorAll('.m-steps li'));
    var scanText = method.querySelector('.scan-text');
    var LABELS = ['Starting the consultation', 'Examining the company', 'Writing the diagnosis', 'Referring to specialists', 'Monitoring against the plan'];
    var DUR = [700, 3400, 2600, 2400, 4200];
    var phase = 4, mTimer = 0, mStopped = false, mInView = false;
    var show = function (n) {
      phase = n;
      method.setAttribute('data-phase', String(n));
      scanText.textContent = LABELS[n];
      steps.forEach(function (li, i) { li.classList.toggle('on', i + 1 === Math.max(n, 1)); });
    };
    var tick = function () {
      clearTimeout(mTimer);
      if (mStopped || reduce || !mInView) return;
      mTimer = setTimeout(function () { show((phase + 1) % 5); tick(); }, DUR[phase]);
    };
    steps.forEach(function (li, i) {
      li.querySelector('.m-step').addEventListener('click', function () { mStopped = true; clearTimeout(mTimer); show(i + 1); });
    });
    show(4);
    if (!reduce && 'IntersectionObserver' in window) {
      var started = false;
      new IntersectionObserver(function (es) {
        mInView = es[0].isIntersecting;
        if (mInView && !started && !mStopped) { started = true; show(0); }
        tick();
      }, { threshold: 0.35 }).observe(method);
    }
  }

  /* Spotlight cards: the glow follows the pointer on any [data-spot] */
  document.querySelectorAll('[data-spot]').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* Count-up numbers ([data-count]) when they scroll into view */
  var counters = document.querySelectorAll('[data-count]');
  if (!reduce && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        var el = e.target, end = +el.getAttribute('data-count'), t0 = performance.now(), D = 1100;
        var step = function (now) {
          var k = Math.min(1, (now - t0) / D); k = 1 - Math.pow(1 - k, 3);
          el.textContent = Math.round(end * k);
          if (k < 1) requestAnimationFrame(step);
        };
        el.textContent = '0';
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* iSlot illustration: referral arrives (1) -> flies into the free slot (2) -> scanned (3) ->
     result goes back (4) -> fade (5) -> reset (0, without transitions), while in view. */
  var islot = document.querySelector('.islot-demo');
  if (islot && !reduce && 'IntersectionObserver' in window) {
    var iS = 4, iT = 0, iIn = false, iDur = [500, 1900, 1700, 1700, 2600, 600];
    var iSet = function (n) {
      if (n === 0) {
        islot.classList.add('snap');
        islot.setAttribute('data-s', '0');
        void islot.offsetWidth;
        requestAnimationFrame(function () { islot.classList.remove('snap'); });
      } else {
        islot.setAttribute('data-s', String(n));
      }
      iS = n;
    };
    var iTick = function () {
      clearTimeout(iT);
      if (!iIn) return;
      iT = setTimeout(function () { iSet((iS + 1) % 6); iTick(); }, iDur[iS]);
    };
    var iStarted = false;
    new IntersectionObserver(function (es) {
      iIn = es[0].isIntersecting;
      if (iIn && !iStarted) { iStarted = true; iSet(0); }
      iTick();
    }, { threshold: 0.4 }).observe(islot);
  }

  /* Scroll reveals: add .in once the element is a quarter visible (the CSS does the rest). */
  var reveals = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0, rootMargin: '0px 0px -18% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* Hover glow: the light follows the pointer across any .btn */
  document.querySelectorAll('.btn').forEach(function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      b.style.setProperty('--gx', (e.clientX - r.left) + 'px');
      b.style.setProperty('--gy', (e.clientY - r.top) + 'px');
    });
    b.addEventListener('pointerleave', function () { b.style.removeProperty('--gx'); b.style.removeProperty('--gy'); });
  });

  /* Mobile menu */
  var nav = document.getElementById('nav');
  var toggle = nav && nav.querySelector('.nav-toggle');
  if (toggle) {
    var setOpen = function (open) {
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); toggle.focus(); }
    });
  }

  /* Copy the email address */
  var btn = document.getElementById('copy-email');
  var el = document.getElementById('email');
  if (btn && el) {
    btn.addEventListener('click', function () {
      var done = function () {
        btn.textContent = 'Copied';
        setTimeout(function () { btn.textContent = 'Copy address'; }, 1800);
      };
      var fallback = function () {
        var r = document.createRange(); r.selectNodeContents(el);
        var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        btn.textContent = 'Selected, press copy';
      };
      try { navigator.clipboard.writeText(el.textContent.trim()).then(done, fallback); } catch (e) { fallback(); }
    });
  }

  /* Contact form: no backend. Builds a mailto link (subject and body from the topic, pathway
     stage, name, company, email and message) and opens the visitor's email app. */
  var form = document.getElementById('contact-form');
  if (form) {
    var status = document.getElementById('form-status');
    var msg = form.querySelector('#f-message');
    var count = form.querySelector('.count');
    var to = form.getAttribute('data-to');
    var radio = function (n) { var r = form.querySelector('input[name="' + n + '"]:checked'); return r ? r.value : ''; };

    /* "Ask about iSlot" and similar links pre-select the matching topic */
    document.querySelectorAll('[data-topic]').forEach(function (a) {
      a.addEventListener('click', function () {
        var r = form.querySelector('input[name="topic"][value="' + a.getAttribute('data-topic') + '"]');
        if (r) r.checked = true;
      });
    });

    if (count) {
      var upd = function () { count.textContent = msg.value.length + ' / ' + msg.maxLength; };
      msg.addEventListener('input', upd); upd();
    }

    var check = function (input) {
      var ok = input.checkValidity();
      input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      return ok;
    };
    form.querySelectorAll('input:not([type="radio"]), textarea').forEach(function (input) {
      input.addEventListener('blur', function () { if (input.value) check(input); });
      input.addEventListener('input', function () { if (input.getAttribute('aria-invalid') === 'true') check(input); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.classList.remove('ok');
      var fields = ['f-name', 'f-email', 'f-message'].map(function (id) { return document.getElementById(id); });
      var bad = fields.filter(function (f) { return !check(f); });
      if (bad.length) {
        var names = { 'f-name': 'your name', 'f-email': 'a valid email address', 'f-message': 'a few lines about the company' };
        status.textContent = 'Please add ' + bad.map(function (f) { return names[f.id]; }).join(', ') + '.';
        bad[0].focus();
        return;
      }
      var name = form.elements.namedItem('name').value.trim();
      var company = form.elements.namedItem('company').value.trim();
      var email = form.elements.namedItem('email').value.trim();
      var topic = radio('topic') || 'Consultation';
      var stage = radio('stage');
      var subject = topic + ' enquiry: ' + (company || name);
      var body = msg.value.trim() + '\n\n' +
        'Topic: ' + topic + '\n' +
        (stage ? 'Stage on the pathway: ' + stage + '\n' : '') +
        '\n' + name + (company ? '\n' + company : '') + '\n' + email;
      window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      status.classList.add('ok');
      status.textContent = 'Your email app should now be open with the message ready to send. If nothing opened, email ' + to + ' directly.';
    });
  }
})();
