/* 框架骨架层：顶栏 / 侧栏 / 面包屑 / 全局交互。配置来自 window.APP，与页面内容解耦。 */
(function () {
  const A = () => window.APP;
  const icon = (n, s) => UI.icon(n, s);
  const esc = s => UI.esc(s == null ? '' : s);

  function navItem(root, it) {
    return `<a class="nav-item ${it.sub ? 'sub' : ''}" data-nav="${it.page}" href="${root}${it.href}">
      <span class="ni">${icon(it.icon || 'dot', 17)}</span><span class="nav-label">${esc(it.label)}</span>
      ${it.badge ? `<span class="nav-badge ${it.badge === 'Beta' ? 'soft' : ''}">${esc(it.badge)}</span>` : ''}
    </a>`;
  }

  function navGroups(root) {
    return A().nav.map(g => `
      <div class="nav-group ${g.open ? 'open' : ''}" data-group="${esc(g.title)}">
        <button class="nav-group-title"><span>${esc(g.title)}</span>${icon('chevron', 14)}</button>
        <div class="nav-sub"><div>${g.items.filter(it => !it.hidden).map(it => navItem(root, it)).join('')}</div></div>
      </div>`).join('');
  }

  function groupOf(page) {
    const g = A().nav.find(x => x.items.some(i => i.page === page));
    return g ? g.title : '';
  }
  function itemOf(page) {
    for (const g of A().nav) { const it = g.items.find(i => i.page === page); if (it) return it; }
    return null;
  }

  function shell(page, root, title) {
    const a = A(), u = a.user, p = a.product;
    const unread = a.notifications.filter(n => n.unread).length;
    const notifHtml = a.notifications.map(n => `
      <div class="notif-i ${n.unread ? 'unread' : ''}">
        <span class="ni-ico ${n.type || 'info'}">${icon(n.type === 'warning' ? 'warning' : n.type === 'success' ? 'check' : 'bell', 14)}</span>
        <div class="ni-b"><div class="ni-t">${esc(n.title)}</div><div class="ni-d">${esc(n.desc)}</div><div class="ni-time">${esc(n.time)}</div></div>
      </div>`).join('');

    const mods = (a.modules || []).map(m => {
      const cur = m.href === (root || '') + (itemOf(page) ? itemOf(page).href : '');
      return `<button class="${cur ? 'on' : ''}" data-mod-href="${esc(m.href)}">
        <span class="mi">${icon(m.icon, 16)}</span><span class="mt"><b>${esc(m.label)}</b><small>${esc(m.sub || '')}</small></span></button>`;
    }).join('');

    return `
    <header class="topbar">
      <a class="brand" href="${root}index.html">
        <span class="brand-mark">${icon('shield', 17)}</span>
        <span class="brand-txt"><b>${esc(p.name)}</b><small>${esc(p.short)} · ${esc(p.tagline)}</small></span>
      </a>
      <span class="env-chip"><i></i>${esc(p.env)}</span>
      ${mods ? `<div class="mod-switch">
        <button class="mod-btn" data-mod-toggle>${icon('panel', 15)} 模块切换 ${icon('chevron', 13)}</button>
        <div class="top-pop mod-pop"><div class="mod-grid">${mods}</div></div>
      </div>` : ''}
      <div class="top-search">${icon('search', 15)}<input placeholder="搜索页面、记录、关键词" data-global-search><span class="kbd">⌘K</span></div>
      <div class="top-right">
        <button class="icon-btn" data-help title="帮助中心">${icon('help', 17)}</button>
        <div class="pop-wrap" data-pop>
          <button class="icon-btn bell" data-pop-btn title="通知中心">${icon('bell', 17)}${unread ? '<span class="dot"></span>' : ''}</button>
          <div class="top-pop notif-pop">
            <div class="notif-head"><b>通知中心</b><span>${unread} 条未读</span><button data-read-all>全部已读</button></div>
            <div class="notif-list">${notifHtml}</div>
            <div class="notif-foot"><button data-all-notif>查看全部通知 ${icon('chevron-right', 13)}</button></div>
          </div>
        </div>
        <span class="top-divider"></span>
        <div class="pop-wrap" data-pop>
          <button class="avatar-btn" data-pop-btn>
            <span class="avatar">${esc(u.name.slice(0, 1))}</span>
            <span class="av-txt"><span class="un">${esc(u.name)}</span><span class="role">${esc(u.role)}</span></span>
            ${icon('chevron', 12)}
          </button>
          <div class="top-pop user-pop">
            <div class="user-card"><span class="avatar">${esc(u.name.slice(0, 1))}</span>
              <div><b>${esc(u.name)}</b><span>${esc(u.email)}</span><span class="chip blue">${esc(u.org)}</span></div></div>
            <button data-user="个人中心">${icon('user', 15)} 个人中心</button>
            <button data-user="账号设置">${icon('settings', 15)} 账号设置</button>
            <button data-user="退出登录" class="danger">${icon('logout', 15)} 退出登录</button>
          </div>
        </div>
      </div>
    </header>
    <div class="app-body">
      <aside class="aside">
        <nav class="side-nav">${navGroups(root)}</nav>
        <div class="side-foot">
          <a class="side-user" href="${root}index.html">
            <span class="avatar">${esc(u.name.slice(0, 1))}</span>
            <span class="su-b"><b>${esc(u.name)}</b><span>${esc(u.role)}</span></span>
          </a>
        </div>
      </aside>
      <div class="main">
        <div class="crumb">
          <button class="icon-btn sm" data-collapse title="折叠菜单">${icon('menu', 16)}</button>
          <a class="c-item" href="${root}index.html">${esc(p.name)}</a>
          <span class="c-sep">${icon('chevron-right', 12)}</span>
          <span class="c-item">${esc(groupOf(page))}</span>
          <span class="c-sep">${icon('chevron-right', 12)}</span>
          <span class="c-item cur">${esc(title)}</span>
          <div class="crumb-tools">
            <span class="crumb-hint">数据更新于 2 分钟前</span>
            <button class="icon-btn sm" data-replay title="重放首屏加载">${icon('refresh', 15)}</button>
          </div>
        </div>
        <main id="page-host"></main>
      </div>
    </div>`;
  }

  function mount() {
    const A = window.APP;
    const page = document.body.dataset.page || 'overview';
    const root = document.body.dataset.root || '';
    const title = document.body.dataset.title || (A.nav[0].items[0] && A.nav[0].items[0].label) || A.product.name;

    const app = document.createElement('div');
    app.className = 'app';
    app.innerHTML = shell(page, root, title);
    document.body.insertBefore(app, document.body.firstChild);

    const appEl = document.querySelector('.app');
    const host = appEl.querySelector('#page-host');
    const key = k => `${A.storageKey}.${k}`;

    const openGroups = JSON.parse(localStorage.getItem(key('nav')) || 'null');
    if (openGroups) appEl.querySelectorAll('.nav-group').forEach(g => g.classList.toggle('open', openGroups.includes(g.dataset.group)));
    const cur = appEl.querySelector(`.nav-item[data-nav="${page}"]`);
    if (cur) {
      cur.classList.add('active');
      const g = cur.closest('.nav-group'); if (g) g.classList.add('open');
    }
    if (localStorage.getItem(key('collapsed')) === '1' || innerWidth < 1080) appEl.classList.add('collapsed');

    appEl.querySelectorAll('[data-pop]').forEach(w => {
      const btn = w.querySelector('[data-pop-btn]');
      btn.addEventListener('click', e => {
        e.stopPropagation();
        document.querySelectorAll('.pop-wrap.open').forEach(x => x !== w && x.classList.remove('open'));
        w.classList.toggle('open');
      });
    });
    const modBtn = appEl.querySelector('[data-mod-toggle]');
    if (modBtn) modBtn.addEventListener('click', e => { e.stopPropagation(); modBtn.parentElement.classList.toggle('open'); });
    document.addEventListener('click', () => {
      document.querySelectorAll('.pop-wrap.open').forEach(x => x.classList.remove('open'));
      const ms = document.querySelector('.mod-switch'); if (ms) ms.classList.remove('open');
    });
    appEl.querySelectorAll('[data-mod-href]').forEach(b => b.addEventListener('click', () => {
      const href = b.dataset.modHref;
      if (href && href !== '#') location.href = root + href;
    }));

    appEl.querySelectorAll('.nav-group-title').forEach(t => t.addEventListener('click', () => {
      const g = t.parentElement;
      g.classList.toggle('open');
      localStorage.setItem(key('nav'), JSON.stringify([...appEl.querySelectorAll('.nav-group.open')].map(x => x.dataset.group)));
    }));
    appEl.querySelectorAll('[data-collapse]').forEach(b => b.addEventListener('click', () => {
      appEl.classList.toggle('collapsed');
      localStorage.setItem(key('collapsed'), appEl.classList.contains('collapsed') ? '1' : '0');
      UI.emitResize();
    }));

    const readAll = appEl.querySelector('[data-read-all]');
    if (readAll) readAll.addEventListener('click', () => {
      A.notifications.forEach(n => n.unread = false);
      UI.toast('已将全部通知标记为已读', 'success');
      const dot = appEl.querySelector('.bell .dot'); if (dot) dot.remove();
      const cnt = appEl.querySelector('.notif-head span'); if (cnt) cnt.textContent = '0 条未读';
      appEl.querySelectorAll('.notif-i.unread').forEach(x => x.classList.remove('unread'));
    });
    const allNotif = appEl.querySelector('[data-all-notif]');
    if (allNotif) allNotif.addEventListener('click', () => UI.toast('通知中心完整列表（演示）', 'info'));
    appEl.querySelectorAll('[data-user]').forEach(b => b.addEventListener('click', () => {
      UI.toast(b.dataset.user + '（演示占位）', 'info');
      b.closest('.pop-wrap').classList.remove('open');
    }));
    const help = appEl.querySelector('[data-help]');
    if (help) help.addEventListener('click', () => UI.toast('帮助中心：使用文档 / 更新日志 / 联系技术支持', 'info'));
    const replay = appEl.querySelector('[data-replay]');
    if (replay) replay.addEventListener('click', () => UI.replayBoot());

    const si = appEl.querySelector('[data-global-search]');
    si.addEventListener('keydown', e => {
      if (e.key === 'Enter' && si.value.trim()) {
        UI.toast(`搜索「${si.value.trim()}」：已匹配 3 个页面 / 12 条记录（演示）`, 'info');
        si.value = '';
      }
    });
    document.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); si.focus(); }
    });

    Content.render(page, host);
    UI.boot(host);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
