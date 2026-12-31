// Use the same live list on the homepage, in search results and in shared links.
// catalog-data.php filters hidden apps before sending anything to the browser.
const AuskraftCatalog = (() => {
  'use strict';
  const root = new URL('./', document.currentScript.src);
  const support = new URL('../', root);
  const prefs = typeof catalogAllPreferences === 'undefined' ? {} : catalogAllPreferences;
  const available = typeof catalogApps !== 'undefined' && Array.isArray(catalogApps);
  const source = available ? catalogApps : [];
  const extras = typeof AUS_PREVIEWS === 'undefined' ? {} : AUS_PREVIEWS;
  const rank = new Map((prefs.order || []).map((slug, index) => [slug, index]));
  const slugPattern = /^[a-z0-9][a-z0-9_-]{0,79}$/;
  const iconPattern = /^(?:\.\/)?assets\/apps\/([a-zA-Z0-9_-]+)\.(?:webp|png|svg|jpg|jpeg)$/;
  const cmsIcon = /^app-icon\.php\?name=cms-[a-f0-9]{64}\.png$/;
  const text = value => typeof value === 'string' ? value.trim() : '';

  // The direct APK and RuStore links have the same restrictions as catalog-data.php.
  function catalogLink(value, kind) {
    if (typeof value !== 'string' || /[\x00-\x20\x7f\\?#]/.test(value)) return '';
    try {
      const url = new URL(value);
      if (url.protocol !== 'https:' || url.port || url.username || url.password) return '';
      if (kind === 'store') {
        const isRuStore = url.hostname === 'www.rustore.ru' || url.hostname === 'rustore.ru';
        return isRuStore && /^\/catalog\/app\/[a-z0-9_.-]+$/i.test(url.pathname) ? url.href : '';
      }
      if (url.hostname !== 'auskraft.ru') return '';
      const segments = url.pathname.split('/').map(decodeURIComponent);
      const [, section, folder, directory, file] = segments;
      const safe = part => part && part !== '.' && part !== '..' && !/[\x00-\x1f\x7f%/\\]/.test(part);
      return segments.length === 5 && section === 'support-apps' && folder === 'APK для сайта' &&
        safe(directory) && safe(file) && file.length > 4 && /\.apk$/i.test(file) ? url.href : '';
    } catch {
      return '';
    }
  }

  // Display order is independent of which APK is the current download.
  function ordered(entries, keys, newFirst=false) {
    if (!Array.isArray(keys) || !keys.length) return entries;
    const order = new Map(keys.map((key,i)=>[key,i]));
    const rank = entry => order.get(entry.key) ?? (newFirst ? -1 : keys.length);
    return entries.sort((a,b)=>rank(a)-rank(b));
  }
  function actions(item, current, store) {
    const entries = [];
    if (current) entries.push({key:'apk', url:current.apk});
    if (store) entries.push({key:'store', url:store});
    for (const link of Array.isArray(item.extraLinks) ? item.extraLinks : []) {
      const label=text(link?.label), address=text(link?.url);
      if (!label || !/^https?:\/\//i.test(address) || /[\x00-\x20\x7f\\]/.test(address)) continue;
      try {
        const url=new URL(address);
        if (url.username || url.password) continue;
        const key=text(link.cmsOrderId);
        entries.push({key:key==='apk'||key==='store'?'':key,label,url:url.href});
      } catch { /* Skip unfinished links in drafts. */ }
    }
    return ordered(entries,item.displayLinkOrder);
  }
  function asLines(value) {
    return (Array.isArray(value) ? value : [value]).map(text).filter(Boolean);
  }
  function release(item) {
    const changelog = (Array.isArray(item.changelog) ? item.changelog : [])
      .map(section => ({title: text(section?.title), notes: asLines(section?.notes)}));
    return {key:text(item.cmsOrderId), version: text(item.version), apk: catalogLink(item.apkUrl, 'apk'), notes: asLines(item.notes), changelog};
  }

  const ids = new Set();
  function prepare(item, index) {
    const icon = text(item.icon);
    const match = iconPattern.exec(icon);
    const store = catalogLink(item.storeUrl, 'store');
    const packageName = text(item.applicationId) || store.split('/').pop();
    const slug = [text(item.id), match?.[1], packageName.toLowerCase().replace(/\./g, '-')]
      .find(value => value && slugPattern.test(value) && !ids.has(value)) || 'item-' + index;
    ids.add(slug);
    const approvedIcon = match || cmsIcon.test(icon) || icon === 'logo.png';
    const versions = item.releases.map(release).filter(v => v.apk);
    const current = versions[0];
    const history = ordered(versions.slice(1),item.displayReleaseOrder,true);
    const tags = asLines(item.tags);
    const badgeText = tags[0] || text(item.badgeText);
    const preview = Object.hasOwn(extras, slug) ? extras[slug] : {};
    const screens = (preview.screens || []).map(([file, ...rest]) => [new URL(file, root).href, ...rest]);
    const categories = item.categories.filter(cat => typeof cat === 'string');
    const categoryInfo = (Array.isArray(item.categoryInfo) ? item.categoryInfo : []).filter(info =>
      typeof info?.id === 'string' && /^(?:health|work|muslim|pets|tools|games|category-[a-z0-9_-]+)$/.test(info.id)
      && categories.includes(info.id) && text(info.title));
    const sameBuild = current && preview.file === decodeURIComponent(current.apk.split('/').pop());
    return {
      id:slug, slug, applicationId:packageName, title:text(item.name),
      categories, categoryInfo,
      description:text(item.description), highlights:text(item.highlights), badgeText, tags,
      icon:approvedIcon ? new URL(icon, support).href : new URL('assets/auskraft.png', root).href,
      storeUrl:store, store, versions, history, links:actions(item,current,store), ...current,
      android:sameBuild ? preview.android : '', size:sameBuild ? preview.size : 0,
      screens, previewTheme:preview.previewTheme
    };
  }

  const apps = source.map(prepare);
  apps.sort((a, b) => (rank.get(a.slug) ?? Infinity) - (rank.get(b.slug) ?? Infinity));
  const plural = new Intl.PluralRules('ru');
  function count(n) {
    const one = plural.select(n) === 'one';
    const word = one ? 'приложение' : plural.select(n) === 'few' ? 'приложения' : 'приложений';
    return n + ' ' + word;
  }
  return {apps, available, prefs, count};
})();
