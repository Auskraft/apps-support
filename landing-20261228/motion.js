(() => {
  const artwork = document.querySelector('.opening .hero-art');
  if (!artwork) return;

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return;

  canvas.className = 'hero-motion';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.hidden = true;
  artwork.after(canvas);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.querySelector('#motion-switch');
  let paused = false;
  const scenes = [
    {sprite: 'gull-1.png', x: 1168, y: 150, size: 81, phase: 0.04},
    {sprite: 'gull-2.png', x: 1242, y: 220, size: 56, phase: 0.18},
    {sprite: 'gull-3.png', x: 1172, y: 266, size: 40, phase: 0.27}
  ];
  // Coordinates refer to the original postcard image. Soft patches replace the
  // three printed birds while the same sky area is animated.
  const printedBirds = [[1128, 135, 117, 49], [1224, 210, 78, 34], [1158, 259, 60, 33]];
  let sprites = null;
  let patches = [];
  let preparing = false;
  let visible = false;
  let view = null;
  let frame = 0;
  let lastPaint = 0;
  let elapsed = 0;
  const opening = artwork.closest('.opening');
  const ctas = opening.querySelector('.hero-buttons');
  const root = document.documentElement;
  let beamAim = null;
  let beamShift = 0;
  let beamEnergy = 0;
  const clamp = (x,min,max) => Math.max(min, Math.min(max, x));
  const motionAllowed = () => !paused && !reduceMotion.matches;

  function skyPatch([x, y, width, height]) {
    const patch = document.createElement('canvas');
    patch.width = width;
    patch.height = height;
    const ink = patch.getContext('2d');
    ink.drawImage(artwork, x - width - 48, y, width, height, 0, 0, width, height);
    ink.globalCompositeOperation = 'destination-in';
    for (const axis of ['x', 'y']) {
      const gradient = ink.createLinearGradient(0, 0, axis === 'x' ? width : 0, axis === 'y' ? height : 0);
      gradient.addColorStop(0, 'transparent');
      gradient.addColorStop(.15, '#fff');
      gradient.addColorStop(.85, '#fff');
      gradient.addColorStop(1, 'transparent');
      ink.fillStyle = gradient;
      ink.fillRect(0, 0, width, height);
    }
    return {image: patch, x, y};
  }

  function measure() {
    const bounds = artwork.getBoundingClientRect();
    const width = bounds.width;
    const height = bounds.height;
    if (!width || !height || !artwork.naturalWidth) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const scale = Math.max(width / artwork.naturalWidth, height / artwork.naturalHeight);
    const position = getComputedStyle(artwork).objectPosition.split(' ');
    // CSS uses a percentage or right for x and center for y at each breakpoint.
    const alignX = position[0] === 'right' ? 1 : parseFloat(position[0]) / 100;
    const x = (width - artwork.naturalWidth * scale) * alignX;
    const y = (height - artwork.naturalHeight * scale) / 2;
    const parent = artwork.parentElement.getBoundingClientRect();
    canvas.style.left = bounds.left - parent.left + 'px';
    canvas.style.top = bounds.top - parent.top + 'px';
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    view = {
      scale: scale * dpr, x: x * dpr, y: y * dpr,
      left: -x / scale, top: (ctas.getBoundingClientRect().bottom - bounds.top - y) / scale
    };
    if (paused && sprites) draw(0);
  }

  function waves(t) {
    context.save();
    context.beginPath();
    // Keep the coast, trees and printed horizon in place.
    context.moveTo(0, 525);
    context.lineTo(491, 525);
    context.bezierCurveTo(695, 550, 747, 578, 761, 603);
    context.bezierCurveTo(788, 635, 710, 677, 591, 725);
    context.lineTo(0, 725);
    context.closePath();
    context.clip();

    for (let y = 525; y < 725; y += 5) {
      const amplitude = 2 + (y - 525) * .07;
      const shift = Math.sin(y * .046 - t * 2.1) * amplitude;
      const height = Math.min(5, 725 - y);
      context.drawImage(artwork, 0, y, 810, height, shift, y, 810, height);
    }

    context.lineCap = 'round';
    for (let index = 0; index < 8; index++) {
      const progress = (t * .24 + index / 8) % 1;
      const x = 736 - progress * 870;
      const y = 552 + index * 20 + Math.sin(progress * Math.PI * 2) * 7;
      context.strokeStyle = 'rgba(255, 232, 170, ' + Math.sin(progress * Math.PI) * .35 + ')';
      context.lineWidth = 1.15 + index * .14;
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo(x + 31, y - 6, x + 72 + index * 3, y - 2);
      context.stroke();
    }
    context.restore();
  }

  // Блики отражают свет вдоль гребней. Скалы и линия берега остаются на месте.
  function sparkle(t) {
    context.save();
    context.lineCap = 'round';
    context.strokeStyle = '#ffedbb';
    for (let i = 0; i < 36; i++) {
      const x = (i * 317) % 890 + Math.sin(t * .93 + i) * 8;
      const y = 536 + (i * 73) % 100;
      if ((x > 660 && y < 568) || (x > 550 && y > 610)) continue;
      const k = Math.max(0, Math.sin(t * (1.1 + i % 5 * .12) + i * 4.5)) ** 5;
      if (k < .02) continue;
      context.globalAlpha = .67 * k;
      context.lineWidth = 1.3 + i % 2;
      context.beginPath();
      context.moveTo(x - 13*k, y);
      context.lineTo(x + 13*k, y - 1.2);
      if (i % 5 === 0) {
        context.moveTo(x, y - 4*k);
        context.lineTo(x, y + 3*k);
      }
      context.stroke();
    }
    context.restore();
  }

  const boatInk = new Map();
  function boatPath(d) {
    if (!boatInk.has(d)) boatInk.set(d,new Path2D(d));
    return boatInk.get(d);
  }
  function sailboat(t) {
    // Координаты заданы в масштабе печатной открытки 2170 × 725.
    const from = Math.max(64, view.left + 68);
    const to = Math.min(848, Math.max(615, from + 300));
    if (from >= to || view.top > 533) return;
    const u = (t / 79 + .39) % 1;
    const x = from + (to - from)*u;
    const y = 598 - 13*u + 1.35*Math.sin(t*1.85) + .45*Math.sin(t*3.4);
    const size = Math.min(1.15, (y-view.top-15)/104)*(1.07-.17*u);
    const opacity = clamp(Math.min(u, 1-u)*10, 0, 1);
    const hull = '#173b40', ochre = '#ca6434', sail = '#ffeac1';
    const fill = (shape, color) => {
      context.fillStyle = color;
      context.fill(boatPath(shape));
    };
    context.save();
    context.translate(x,y);
    context.scale(size,size);
    context.globalAlpha = opacity;
    // Разорванное отражение парусов, смещённое зыбью.
    for (let i=0;i<7;i++) {
      const sway = Math.sin(t*2.15+i*1.6)*5;
      const w = 32-i*3.45;
      context.globalAlpha = opacity*(.46-.045*i);
      context.fillStyle = i<2 ? hull : i%2 ? ochre : sail;
      context.fillRect(sway-w, 2+i*3.65, 2*w, 1.8);
    }
    context.globalAlpha = opacity;
    for(let i=0;i<5;i++){
      const progress = (t*.42+i*.2)%1;
      const xx = -26-93*progress;
      context.fillStyle = 'rgba(255,238,198,'+(.88*(1-progress))+')';
      context.fillRect(xx, -1+Math.sin(i*3.6)*progress*5, 12+progress*10, 1.7);
    }
    context.rotate(.032*Math.sin(t*1.85-.6) + .009*Math.sin(t*3.4));
    const wind = Math.sin(2.1*t)*1.75;
    context.strokeStyle = hull;
    context.lineWidth = 1.65;
    context.stroke(boatPath('M1 -10 L1 -99 M-33 -17 L2 -15'));
    context.lineWidth = .85;
    context.stroke(boatPath('M2 -91 L42 -11 M0 -88 L-36 -12'));
    context.beginPath();
    context.moveTo(0,-97);
    context.quadraticCurveTo(-6,-99+wind,-19,-94+wind);
    context.lineTo(0,-90);
    context.fillStyle='#ac3920';
    context.fill();
    fill('M-2 -87 Q-31 -53 -37 -21 L-2 -18Z',sail);
    fill('M-2 -87 Q-30 -52 -37 -21 Q-23 -50 -2 -87Z','#d69654');
    fill('M-2 -61 Q-18 -47 -29 -40 L-32 -34 Q-18 -40 -2 -54Z','#bc4924');
    fill('M5 -80 Q27 -48 37 -15 L5 -18 Q10 -43 5 -80Z',ochre);
    fill('M7 -70 Q19 -44 31 -17 L16 -19 Q16 -43 7 -70Z','#e8a054');
    fill('M-25 -11 L-20 -16 L-8 -16 L-4 -10Z',sail);
    fill('M-43 -12 Q-5 -8 48 -14 L34 -1 Q4 3 -34 0Z',hull);
    fill('M-38 -10 Q-4 -7 44 -12 L40 -9 Q5 -5 -37 -8Z','#ffdda1');
    fill('M-36 -6 Q4 -4 38 -7 L32 -3 L-31 -3Z','#b84d29');
    context.restore();
  }

  // Маяк отвечает на движение мыши над небом, затем возвращается к обычному ритму.
  opening.addEventListener('pointermove', e => {
    if (!motionAllowed() || e.pointerType !== 'mouse' || !visible) return;
    const r = artwork.getBoundingClientRect();
    beamAim = clamp((e.clientY-r.top)/r.height-.22,-.22,.65);
  }, {passive:true});
  opening.addEventListener('pointerleave', () => {beamAim = null});

  function lantern(t, dt) {
    const x = 1659;
    const y = 157;
    const rotation = t * .58;
    const pulse = .5 + .5 * Math.cos(rotation);
    const response = 1 - Math.exp(-5*dt);
    beamShift += ((beamAim ?? 0)*390 - beamShift)*response;
    beamEnergy += ((beamAim === null ? 0 : 1) - beamEnergy)*response;
    const endX = x - 375 - 79 * pulse - 94*beamEnergy;
    const endY = y + Math.sin(rotation) * 65 * (1-beamEnergy) + beamShift;
    const beam = context.createLinearGradient(x, y, endX, endY);
    beam.addColorStop(0, 'rgba(255, 237, 157, .56)');
    beam.addColorStop(.25, 'rgba(255, 226, 125, .27)');
    beam.addColorStop(1, 'rgba(255, 235, 175, 0)');
    context.save();
    context.globalAlpha = .35 + pulse * .65 + beamEnergy * (1-pulse) * .65;
    context.fillStyle = beam;
    context.beginPath();
    context.moveTo(x + 4, y - 4);
    context.lineTo(endX, endY - 28);
    context.lineTo(endX, endY + 29);
    context.lineTo(x + 4, y + 6);
    context.closePath();
    context.fill();
    const halo = context.createRadialGradient(x, y, 1, x, y, 47);
    halo.addColorStop(0, 'rgba(255, 250, 211, .93)');
    halo.addColorStop(.25, 'rgba(255, 218, 117, .37)');
    halo.addColorStop(1, 'rgba(255, 211, 107, 0)');
    context.fillStyle = halo;
    context.fillRect(x - 47, y - 47, 94, 94);
    context.restore();
  }

  function gulls(t) {
    for (const patch of patches) context.drawImage(patch.image, patch.x, patch.y);
    scenes.forEach(({x, y, size, phase}, index) => {
      const sprite = sprites[index];
      const flight = (t / 18 + phase) % 1;
      const flap = .83 + .17 * Math.cos(t * 13 + index * 2.5);
      const span = size * (1 - flight * .48);
      const rise = y - flight * 85 + Math.sin(flight * Math.PI * 2) * 13;
      const height = span * sprite.naturalHeight / sprite.naturalWidth * flap;
      context.globalAlpha = Math.min(1, flight * 13, (1 - flight) * 8);
      context.drawImage(sprite, x + flight * 528, rise, span, height);
    });
    context.globalAlpha = 1;
  }

  function paint(now) {
    frame = requestAnimationFrame(paint);
    if (lastPaint && now - lastPaint < 32) return;
    const dt = lastPaint ? Math.min(.1,(now-lastPaint)/1000) : 0;
    elapsed += dt;
    lastPaint = now;
    draw(dt);
  }

  function draw(dt) {
    context.resetTransform();
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    waves(elapsed);
    sparkle(elapsed);
    sailboat(elapsed);
    lantern(elapsed, dt);
    gulls(elapsed);
  }

  function updatePlayback() {
    toggle.hidden = reduceMotion.matches || !sprites || !view;
    if (paused || !visible || document.hidden || reduceMotion.matches || !sprites || !view) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastPaint = 0;
      canvas.hidden = !paused || reduceMotion.matches || !sprites;
      return;
    }
    canvas.hidden = false;
    if (!frame) frame = requestAnimationFrame(paint);
  }

  async function prepare() {
    if (preparing || sprites || reduceMotion.matches) return;
    preparing = true;
    try {
      await artwork.decode();
      const images = await Promise.all(scenes.map(async ({sprite}) => {
        const image = new Image();
        image.src = new URL(sprite, artwork.src).href;
        await image.decode();
        return image;
      }));
      patches = printedBirds.map(skyPatch);
      sprites = images;
      measure();
      updatePlayback();
    } catch {
      // The original artwork stays in place if a decorative asset does not load.
    } finally {
      preparing = false;
    }
  }

  const activeEffects = new Set();
  function playOnce(el,frames,options) {
    if (!motionAllowed() || !el || !el.animate) return;
    const anim=el.animate(frames,options);
    activeEffects.add(anim);
    anim.onfinish = anim.oncancel = () => activeEffects.delete(anim);
  }
  function stopEffects() {
    for(const anim of activeEffects) anim.cancel();
    activeEffects.clear();
    beamAim=null;
  }

  // Ничто не прячется до запуска наблюдателя. Текст доступен и без анимации.
  const welcome = new IntersectionObserver((entries,observer) => {
    let nextStamp = 0, nextPostcard = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el=entry.target;
      observer.unobserve(el);
      if (!motionAllowed()) continue;
      if (el.matches('.app-stamp')) {
        playOnce(el,[
          {opacity:.12,scale:'1.27',rotate:'-4deg',translate:'0 -4px'},
          {offset:.58,opacity:1,scale:'.92',rotate:'1.2deg'},
          {offset:.82,scale:'1.025',rotate:'-.5deg'},
          {opacity:1,scale:'1',rotate:'0deg',translate:'0 0'}
        ],{duration:320,delay:65*nextStamp++,fill:'backwards',easing:'ease-out'});
      } else if (el.matches('.thanks')) {
        el.querySelectorAll('path').forEach((path,i) => {
          playOnce(path,[{strokeDashoffset:'1'},{strokeDashoffset:'0'}],{
            duration:i ? 410 : 680, delay:i ? 650 : 70, fill:'backwards', easing:'ease-in-out'
          });
        });
      } else {
        playOnce(el,[
          {opacity:.65,translate:'0 18px',rotate:el.matches(':nth-child(even)')?'1.8deg':'-1.8deg'},
          {opacity:1,translate:'0 0',rotate:'0deg'}
        ],{duration:460,delay:70*nextPostcard++,fill:'backwards',easing:'cubic-bezier(.18,.74,.18,1)'});
      }
    }
  },{threshold:.12});
  document.querySelectorAll('#featured .app-stamp,.thanks,.goal-grid figure').forEach(el=>welcome.observe(el));

  // Небольшой наклон бумажных открыток за указателем. На сенсорных экранах
  // обычная вертикальная прокрутка остаётся единственным жестом.
  for (const card of document.querySelectorAll('.goal-grid figure')) {
    card.addEventListener('pointermove', e => {
      if (!motionAllowed() || e.pointerType !== 'mouse') return;
      const {left,top,width,height}=card.getBoundingClientRect();
      const x=clamp((e.clientX-left)/width,0,1);
      const y=clamp((e.clientY-top)/height,0,1);
      card.style.setProperty('--pitch',(0.5-y)*7+'deg');
      card.style.setProperty('--yaw',(x-0.5)*8+'deg');
      card.style.setProperty('--shine',x*100+'%');
    },{passive:true});
    card.addEventListener('pointerleave', () => {
      for(const prop of ['--pitch','--yaw','--shine']) card.style.removeProperty(prop);
    });
  }

  toggle.addEventListener('click', () => {
    paused = !paused;
    root.classList.toggle('motion-paused',paused);
    if (paused) stopEffects();
    toggle.title = paused ? 'Включить анимацию' : 'Остановить анимацию';
    toggle.setAttribute('aria-label', toggle.title);
    toggle.querySelector('svg').innerHTML = AUS_ICONS[paused ? 'Play' : 'Pause'];
    updatePlayback();
  });
  new ResizeObserver(() => { measure(); updatePlayback(); }).observe(artwork);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) void prepare();
    updatePlayback();
  }).observe(artwork);
  reduceMotion.addEventListener('change', () => {
    if (!motionAllowed()) stopEffects();
    if (visible) void prepare();
    updatePlayback();
  });
  document.addEventListener('visibilitychange', updatePlayback);
})();
