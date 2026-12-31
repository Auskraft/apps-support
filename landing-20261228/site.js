(() => {
  'use strict';
  const find = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
  const icon = (name, extra='') => `<svg class="icon ${extra}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${AUS_ICONS[name]}</svg>`;
  for (const item of all('[data-icon]')) item.outerHTML = icon(item.dataset.icon);
  const {apps:AUS_APPS, available, prefs, count} = AuskraftCatalog;
  const hasApps = AUS_APPS.length > 0;
  find('#year').textContent = String(new Date().getFullYear());
  if (hasApps) {
    find('#app-count').textContent=count(AUS_APPS.length);
    find('#all-count').textContent=AUS_APPS.length===1 ? 'Весь каталог' : 'Все '+count(AUS_APPS.length);
  }
  const bySlug = new Map(AUS_APPS.map(app => [app.slug,app]));
  const feature = ['blood-pressure-diary','shiftplus','tablitnica','chime-pro','otkrivalkin','notes'];
  const captions = {
    'blood-pressure-diary':'История замеров и графики',
    'injection-diary':'Инъекции, дозы и динамика веса',
    'shiftplus':'Учёт смен и расчёт зарплаты',
    'tablitnica':'Напоминания о лекарствах',
    'chime-pro':'Таймер и секундомер',
    'pure-pdf':'Чтение PDF без интернета',
    'notes':'Идеи, списки и фотографии',
    'otkrivalkin':'Файлы, архивы и 3D-модели',
    'rotating-shift-pvz':'Смены сотрудников и доход ПВЗ',
    'calendar':'События и напоминания',
    'tabletki':'Приём лекарств всей семьёй',
    'wird':'План чтения Корана',
    'dua':'Дуа с переводом на каждый день',
    'zakat':'Расчёт закята в разных валютах',
    'kada':'Учёт восполненных молитв',
    'muhasaba':'Планер и итоги дня',
    'namaz':'Время намаза и направление Киблы',
    'saum':'Календарь постов',
    'sunna':'200 сунн с переводом',
    'umra':'Этапы умры и дуа в пути',
    'hifz':'Заучивание и повторение аятов',
    'pet-diary':'Уход, кормление и документы',
    'archivatoraus':'Распаковка и создание ZIP',
    'chime-noir':'Будильник в тёмном оформлении',
    'chime':'Свои мелодии и вибрация',
    'morne':'Настройка звука и экрана звонка',
    'calculatoraus':'Вычисления и перевод единиц',
    'covert':'Курсы и пересчёт валют',
    'work-shift-calendar':'Смены, отпуска и выходные',
    'shifts':'Вахты, циклы и несколько графиков',
    'pharos':'Фонарь, экранная лампа и SOS',
    'natsukashi-yoru':'Ретроигры и личные рекорды',
    'natsukashi-tanks':'Танковая аркада и испытания',
    'chisana-kodomo':'Игры для детей от 3 до 6 лет'
  };
  const categories = {
    all:['Все','Grid2x2'], health:['Здоровье','HeartPulse'], work:['Работа','BriefcaseBusiness'],
    muslim:['Мусульманские','MoonStar'], pets:['Для животных','PawPrint'], tools:['Инструменты','Wrench'], games:['Игры','Gamepad2']
  };
  if (prefs.title && prefs.title !== 'Все приложения') categories.all[0]=prefs.title;
  for (const app of AUS_APPS) for (const {id,title,icon} of app.categoryInfo || []) {
    categories[id]=[title,categories[id]?.[1] || 'Grid2x2',icon];
  }
  const filterIcon = (id,symbol) => {
    const icons = globalThis.AuskraftCategoryIcons;
    const key = id==='all' ? prefs.icon : categories[id][2];
    if (!icons || !Object.hasOwn(icons,key) || key==='grid') return icon(symbol);
    return icon(symbol).replace(AUS_ICONS[symbol],icons[key][1]);
  };
  const caption = app => Object.hasOwn(captions,app.slug) ? captions[app.slug] : app.description;
  const clean = text => text.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('ru')
    .replace(/ё/g,'е').replace(/[сc]hisana/g,'chisana').replace(/\bpro\b|про(?=\s|$)/gu,'pro')
    .replace(/пдф/g,'pdf').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  // В данных остаётся подпись из CMS. На карточках используем короткую форму.
  const stamps = new Map([
    ['Флагман', ['flagship','Флагман']],
    ['Выбор разработчика', ['choice','Мой выбор']],
    ['Милое', ['cute','Милое']],
    ['Настольгическое', ['retro','Ностальгия']],
    ['Ностальгическое', ['retro','Ностальгия']]
  ]);
  function stamp(app) {
    const label=stamps.get(app.badgeText) || (app.badgeText ? ['choice',app.badgeText] : null);
    return label ? `<span class="app-stamp stamp-${label[0]}"><svg aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.32"><rect width="100%" height="100%" rx="3.2"/></svg>${esc(label[1])}</span>` : '';
  }
  const words = new Map(AUS_APPS.map(app=>[app.slug,clean([app.title,caption(app),app.description,app.slug,app.badgeText,...(app.tags||[]),stamps.get(app.badgeText)?.[1]].join(' '))]));
  const card = app => `<a class="app-card" href="#app/${app.slug}">
    <img class="app-icon" width="72" height="72" src="${esc(app.icon)}" alt="">
    <div><h3 class="app-name">${esc(app.title)}</h3><p class="app-caption">${esc(caption(app))}</p></div>
    ${stamp(app)}${icon('ChevronRight','card-arrow')}</a>`;
  const menu = find('#menu'), menuButton = find('#menu-button');
  function setMenu(shown) {
    menu.hidden = !shown;
    menuButton.setAttribute('aria-label', shown ? 'Закрыть меню' : 'Открыть меню');
    menuButton.setAttribute('aria-expanded', String(shown));
    menuButton.innerHTML = icon(shown ? 'X' : 'Menu');
  }
  menuButton.addEventListener('click',()=>setMenu(menu.hidden));
  document.addEventListener('click',e=>{
    if (!menu.hidden && !menuButton.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && !menu.hidden) {setMenu(false);menuButton.focus()}
  });
  document.addEventListener('focusin',e=>{
    if (!menu.hidden && !menu.contains(e.target) && !menuButton.contains(e.target)) setMenu(false);
  });
  const compact = matchMedia('(max-width: 54rem)');
  compact.addEventListener('change',()=>setMenu(false));
  const qr = find('.qr'), smallQr = matchMedia('(max-width: 44rem)');
  const setupQr = ()=>{qr.open=!smallQr.matches};
  setupQr(); smallQr.addEventListener('change',setupQr);
  const picks=feature.map(slug=>bySlug.get(slug)).filter(Boolean);
  const unavailable=available ? 'В каталоге пока нет приложений.' : 'Каталог не загрузился. Обновите страницу или откройте RuStore.';
  const message=() => '<p class="catalog-message" role="status">'+unavailable+
    (available ? '' : ' <a class="in-text" href="https://www.rustore.ru/catalog/developer/nc3745">Перейти в RuStore</a>')+'</p>';
  find('#featured').innerHTML=hasApps ? (picks.length ? picks : AUS_APPS.slice(0,6)).map(card).join('') : message();
  find('#featured').removeAttribute('aria-busy');
  if (!hasApps) {
    find('#filters').hidden=true;
    find('.search-box').hidden=true;
    find('.results-heading').hidden=true;
  }
  find('#filters').innerHTML = Object.entries(categories).map(([id,[title,symbol]]) =>
    `<button type="button" data-category="${id}" aria-pressed="false">${filterIcon(id,symbol)}${esc(title)}</button>`).join('');
  const query=find('#query'), grid=find('#result-grid'), found=find('#found');
  let category='all';
  function catalogHash() {
    const params=new URLSearchParams();
    if (category!=='all') params.set('category',category);
    if (query.value.trim()) params.set('q',query.value.trim());
    const paramsText=params.toString();
    return '#catalog' + (paramsText ? '?' + paramsText : '');
  }
  function updateResults(save=true) {
    if (!hasApps) {grid.innerHTML=message();return}
    const tokens=clean(query.value).split(' ').filter(Boolean);
    const matches=AUS_APPS.filter(app=>(category==='all' || app.categories.includes(category)) &&
      tokens.every(token=>words.get(app.slug).includes(token)));
    all('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===category)));
    find('#clear-search').hidden=!query.value;
    find('#reset').hidden=!query.value && category==='all';
    find('#empty').hidden=!!matches.length;
    found.textContent=matches.length===AUS_APPS.length ? count(AUS_APPS.length) : `Найдено ${matches.length} из ${AUS_APPS.length}`;
    grid.innerHTML=matches.map(card).join('');
    if (save && location.hash!==catalogHash()) history.replaceState(history.state,'',catalogHash());
  }
  find('#filters').addEventListener('click',e=>{
    const btn=e.target.closest('[data-category]'); if (!btn) return;
    category=btn.dataset.category; updateResults();
  });
  query.addEventListener('input',()=>updateResults());
  function clearSearch(clearAll) {
    if (clearAll) category='all';
    query.value=''; updateResults(); query.focus();
  }
  find('#clear-search').onclick=()=>clearSearch(false);
  find('#reset').onclick=find('#reset-empty').onclick=()=>clearSearch(true);

  const defaultScreenLabels=['На телефоне','Крупный шрифт','В альбомной ориентации'];
  let captionsScreen=defaultScreenLabels;
  const detail=find('#detail'), gallery=find('#gallery');
  const external='target="_blank" rel="noopener noreferrer"';
  let selected=null, photoIndex=0, copyTimer;
  const notes = lines => lines.map(line=>'<p>'+esc(line)+'</p>').join('');
  function changes(app) {
    if (!app.apk) return '';
    const content=notes(app.notes)+app.changelog.map(group=>
      '<h3>'+esc(group.title)+'</h3>'+notes(group.notes)).join('');
    const older=(app.history||app.versions.slice(1)).map(item=>'<h3>'+esc(item.version)+'</h3>'+notes(item.notes)+
      '<p><a class="in-text" href="'+esc(item.apk)+'" '+external+'>Скачать APK '+esc(item.version)+'</a></p>').join('');
    return (content ? '<details class="fold"><summary>Что нового в версии '+esc(app.version)+' '+icon('ChevronDown')+'</summary>'+content+'</details>' : '')+
      (older ? '<details class="fold"><summary>Предыдущие версии '+icon('ChevronDown')+'</summary>'+older+'</details>' : '');
  }
  function downloadButtons(app) {
    const links=app.links||[{key:'apk',url:app.apk},{key:'store',url:app.store}];
    return links.filter(link=>link.url).map(link=>{
      const label=link.key==='apk' ? icon('Download')+'Скачать APK' :
        esc(link.key==='store'?'В RuStore':link.label)+' '+icon('ArrowUpRight');
      return '<a class="button '+(link.key==='apk'?'primary':'line')+'" href="'+esc(link.url)+'" '+external+'>'+label+'</a>';
    }).join('');
  }
  function renderDetail(app,origin) {
    selected=app;
    captionsScreen=app.screens.map((screen,i)=>screen[3]||defaultScreenLabels[i]);
    const fromHome=origin==='#apps';
    const to=fromHome ? '#apps' : (origin?.startsWith('#catalog') ? origin : '#catalog');
    const size=(app.size/1000000).toLocaleString('ru-RU',{minimumFractionDigits:1,maximumFractionDigits:1});
    const photos=app.screens.map(([src,w,h],i)=>`<button class="screen" type="button" data-photo="${i}" aria-label="Увеличить снимок. ${esc(captionsScreen[i])}">
      <img src="${esc(src)}" alt="${esc(captionsScreen[i])}" width="${w}" height="${h}"><span>${esc(captionsScreen[i])}${icon('ZoomIn')}</span></button>`).join('');
    const copyLabel='Скопировать ссылку на приложение';
    const categoryTitles=app.categories.map(id=>app.categoryInfo?.find(info=>info.id===id)?.title ||
      (Object.hasOwn(categories,id)?categories[id][0]:'')).filter(Boolean);
    detail.innerHTML=`<div class="detail-nav"><a class="back" href="${esc(to)}" id="detail-back">${icon('ArrowLeft')}${fromHome?'К подборке':'К каталогу'}</a>
        ${fromHome?' <a class="text-link" href="#catalog">Весь каталог '+icon('ArrowRight')+'</a>':''}</div>
      <article class="detail-grid${photos ? '' : ' no-previews'}">
        <div class="details-copy">
          <div class="app-title">
            <img class="app-icon" width="88" height="88" src="${esc(app.icon)}" alt="">
            <div><p class="eyebrow">${esc(categoryTitles.join(' · ') || 'Android')}</p><h1>${esc(app.title)}</h1></div>
          </div>
          <p class="description">${esc(app.description)}</p>
          ${app.apk ? `<div class="metadata">
            <span>Версия <b>${esc(app.version)}</b></span>
            ${app.android ? '<span>Android '+esc(app.android)+'+</span>' : ''}
            ${app.size ? '<span>'+size+' МБ</span>' : ''}
          </div>` : '<p>APK пока недоступен.</p>'}
          <div class="download-actions">
            ${downloadButtons(app)}
            <button class="copy" id="copy" type="button" title="${copyLabel}" aria-label="${copyLabel}">${icon('Link')}</button>
          </div>
          <p class="copy-status" role="status"></p>
          ${app.tags?.length>1 ? '<p class="app-caption">'+app.tags.map(esc).join(' · ')+'</p>' : ''}
          <div class="detail-more">
            ${app.highlights ? `<details class="fold"><summary>От автора ${icon('ChevronDown')}</summary><p>${esc(app.highlights)}</p></details>` : ''}
            ${app.apk ? `<details class="fold"><summary>Как установить APK ${icon('ChevronDown')}</summary>
              <ol><li>Откройте эту страницу на Android и нажмите «Скачать APK».</li>
                <li>Откройте загруженный файл. Сверьте название приложения перед установкой.</li>
                <li>Подтвердите установку или обновление в системном окне Android.</li></ol>
            </details>` : ''}
            ${changes(app)}
            <details class="fold catalog-documents" hidden><summary>Документы ${icon('ChevronDown')}</summary><ul class="doc-links"></ul></details>
          </div>
        </div>
        <section class="screens" aria-label="Снимки приложения" ${photos ? '' : 'hidden'}>
          ${photos}
          ${app.previewTheme ? `<p class="screen-note">Тема «${esc(app.previewTheme)}» · Данные для примера</p>` : ''}
        </section>
      </article>`;
    globalThis.AuskraftCatalogDocuments?.render(find('.detail-grid'), app);
    if (origin) find('#detail-back').addEventListener('click',e=>{
      if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && e.button===0) {e.preventDefault();history.back()}
    });
    find('#copy').onclick=async()=>{
      const value=new URL('/#app/'+app.slug, location.origin).href;
      const status=find('.copy-status'), button=find('#copy');
      clearTimeout(copyTimer);
      try {
        await navigator.clipboard.writeText(value);
        button.innerHTML=icon('Check');
        status.textContent='Ссылка на приложение скопирована';
        copyTimer=setTimeout(()=>{status.textContent='';button.innerHTML=icon('Link')},3200);
      } catch {
        const input=document.createElement('input'); input.readOnly=true; input.value=value;
        input.setAttribute('aria-label',copyLabel); status.replaceChildren(input); input.focus(); input.select();
      }
    };
  }
  function showPhoto(offset) {
    if (!selected) return;
    photoIndex=(offset+selected.screens.length)%selected.screens.length;
    const [file,w,h]=selected.screens[photoIndex],photo=find('#photo');
    photo.width=w;photo.height=h;photo.src=file;photo.alt=selected.title+' — '+captionsScreen[photoIndex];
    find('#photo-title').textContent=selected.title;
    find('#photo-note').textContent=`${photoIndex+1} / ${selected.screens.length} · ${captionsScreen[photoIndex]}`;
    if (!gallery.open) gallery.showModal();
  }
  detail.addEventListener('click',event=>{
    const btn=event.target.closest('[data-photo]'); if (btn) showPhoto(+btn.dataset.photo);
  });
  find('#prev').onclick=()=>showPhoto(photoIndex-1);
  find('#next').onclick=()=>showPhoto(photoIndex+1);
  find('#close-viewer').onclick=()=>gallery.close();
  gallery.addEventListener('click',e=>{if(e.target===gallery)gallery.close()});
  gallery.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft') showPhoto(photoIndex-1);
    if(e.key==='ArrowRight') showPhoto(photoIndex+1);
  });
  let startTouch=null;
  gallery.addEventListener('touchstart',event=>{
    startTouch=event.touches.length===1?event.touches[0]:null;
  },{passive:true});
  gallery.addEventListener('touchend',event=>{
    if(!startTouch) return;
    const end=event.changedTouches[0],dx=startTouch.clientX-end.clientX;
    if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(startTouch.clientY-end.clientY)*1.5) showPhoto(photoIndex+Math.sign(dx));
    startTouch=null;
  },{passive:true});

  // Позиция списка и фокус сохраняются в пределах вкладки, в саму ссылку попадает только нужный экран.
  const homeTitle='Auskraft — бесплатные приложения для Android';
  const initialPart=location.pathname.endsWith('/catalog.html')?'catalog':'home';
  const aliases=new Map([['intro-title','home'],['support-title','support'],['goals-title','goals'],
    ['catalog-results','catalog'],['catalog-apps','catalog'],['catalog-apps-heading','catalog'],['catalog-detail','catalog']]);
  // Published Android builds use these exact entry links for their support card.
  if(location.hash==='#top' && /^\/support-apps\/(?:index\.html)?$/.test(location.pathname)){
    history.replaceState(history.state,'','#support');
  }
  if('scrollRestoration' in history) history.scrollRestoration='manual';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mayMove=()=>!reduced.matches;
  function route({restore=false,animate=false,initial=false}={}) {
    if(gallery.open) gallery.close();
    setMenu(false);
    const [hash,params]=location.hash.slice(1).split('?');
    const part=(aliases.get(hash)||hash)||initialPart;
    const app=part.startsWith('app/') ? bySlug.get(part.slice(4)) : null;
    const id=app?'detail':part==='catalog'||part.startsWith('app/')?'catalog':'home';
    const previous=all('.view').find(node=>!node.hidden)?.id;
    const state=history.state||{};
    for(const view of all('.view')) view.hidden=view.id!==id;
    const active=id!=='home'?'catalog':['about','support'].includes(part)?'about':part==='apps'?'catalog':'home';
    all('.nav-item').forEach(link=>{
      if(link.hash==='#'+active) link.setAttribute('aria-current',id==='home' && active!=='home'?'location':'page');
      else link.removeAttribute('aria-current');
    });
    document.title=id==='home'?homeTitle:(app?app.title:'Каталог приложений')+' — Auskraft';
    if (id==='catalog') {
      const opts=new URLSearchParams(params), cat=opts.get('category');
      category=Object.hasOwn(categories,cat)?cat:'all';
      query.value=(opts.get('q')||'').slice(0,90);
      updateResults(false);
    }
    if (app) renderDetail(app,state.from);
    const target=id==='home' && ['apps','about','support','goals','transfer-title'].includes(part)?document.getElementById(part):null;
    if (part==='transfer-title') target.open=true;
    const destination=target||find('#'+id);
    if(!initial || target || id!=='home') {
      destination.setAttribute('tabindex','-1'); destination.focus({preventScroll:true});
    }
    if(restore && typeof state.y==='number') {
      if(state.focus) all('.view:not([hidden]) .app-card').find(a=>a.hash===state.focus)?.focus({preventScroll:true});
      window.scrollTo({top:state.y,behavior:'instant'});
    } else if(target) {
      target.scrollIntoView({behavior:animate && previous==='home' && mayMove()?'smooth':'instant',block:'start'});
    } else window.scrollTo({top:0,behavior:'instant'});
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey) return;
    e.preventDefault();
    if(a.hash==='#main') {find('#main').focus();return}
    if(a.hash==='#top') {find('.brand').focus({preventScroll:true});window.scrollTo({top:0,behavior:mayMove()?'smooth':'instant'});return}
    let from=null;
    if(a.hash.startsWith('#app/')) from=find('#catalog').hidden?'#apps':catalogHash();
    if(a.hash!==location.hash) {
      history.replaceState({...history.state,y:scrollY,focus:from?a.hash:null},'');
      history.pushState({from},'',a.hash);
    }
    route({animate:true});
  });
  addEventListener('popstate',()=>route({restore:true}));
  route({initial:true});
})();
