/* 页面内容层：协议管理（封装方法 / 加解密算法 / 异常日志）+ 三个完整详情子页。
   只写业务视图与交互，不包含框架骨架。
   信息层级：列表页 → 抽屉快速预览（右上角「打开完整详情」）→ 独立子页（可承载更多内容、可分享链接）。 */
(function () {
  const M = () => window.MOCK;
  const esc = s => UI.esc(s == null ? '' : s);
  const icon = (n, s) => UI.icon(n, s);
  const R = () => document.body.dataset.root || '';          // 子页相对根路径（index.html 为空，views/ 下为 ../）
  const q = k => new URLSearchParams(location.search).get(k);
  /* 列表筛选条件：进入详情页前暂存，返回列表时恢复 */
  const FKEY = { scripts: 'yidun.protocol.v2.filter.scripts', events: 'yidun.protocol.v2.filter.events', algorithms: 'yidun.protocol.v2.filter.algorithms' };
  function saveFilter(key, val) { try { sessionStorage.setItem(key, JSON.stringify(val || {})); } catch (e) { /* 忽略 */ } }
  function takeFilter(key) {
    try { const v = sessionStorage.getItem(key); if (!v) return null; sessionStorage.removeItem(key); return JSON.parse(v); } catch (e) { return null; }
  }

  /* ---------- 可复用片段 ---------- */
  function head(title, desc, actions) {
    return `<div class="page-head">
      <div class="page-head-l"><h1 class="page-title">${title}</h1>${desc ? `<p class="page-sub">${desc}</p>` : ''}</div>
      <div class="page-actions">${actions || ''}</div>
    </div>`;
  }
  function kpiCard(k) {
    const cls = k.good ? 'good' : 'bad';
    const arrow = k.dir === 'up' ? '↑' : '↓';
    return `<div class="card kpi" data-span="3">
      <div class="kpi-top"><span class="kpi-label">${esc(k.label)}</span>
        <button class="icon-btn sm" data-kpi-help="${esc(k.label)}" title="查看口径">${icon('help', 15)}</button></div>
      <div class="kpi-val">${esc(k.value)}${k.unit ? `<span class="kpi-unit">${esc(k.unit)}</span>` : ''}</div>
      <div class="kpi-foot"><span class="delta ${cls}">${arrow} ${esc(k.delta)}<em>较上周</em></span>
        <div class="kpi-spark" data-spark></div></div>
    </div>`;
  }
  function table(heads, rows, opts) {
    return `<div class="table-wrap"><table class="table${(opts && opts.cls) ? ' ' + opts.cls : ''}">
      <thead><tr>${heads.map(h => `<th${h.w ? ` style="width:${h.w}"` : ''}>${h.text}</th>`).join('')}</tr></thead>
      <tbody>${rows}</tbody></table></div>${(opts && opts.foot) || ''}`;
  }
  function foot(total) {
    return `<div class="table-foot"><span class="muted">共 ${total} 条记录</span>
      <div class="pager"><button class="pg" disabled>${icon('chevron-left', 14)}</button>
      <button class="pg on">1</button><button class="pg">2</button><button class="pg">3</button>
      <button class="pg">${icon('chevron-right', 14)}</button></div></div>`;
  }
  function loading(btn, done, ms) {
    if (btn._loading) return;
    btn._loading = true;
    const old = btn.innerHTML;
    btn.classList.add('is-loading');
    btn.innerHTML = `<span class="spin"></span>${btn.dataset.loadingText || '处理中'}`;
    setTimeout(() => { btn._loading = false; btn.classList.remove('is-loading'); btn.innerHTML = old; done && done(); }, ms == null ? 700 : ms);
  }
  function tag(s) {
    const map = { '启用': 'green', '正常': 'green', '通过': 'green', '停用': 'red', '不通过': 'red',
      '测试不通过': 'red', '待测试': 'orange', '测试中': 'orange', '降级中': 'orange' };
    return `<span class="tag ${map[s] || 'gray'}">${esc(s)}</span>`;
  }
  function codeTag(code) {
    const meta = codeMeta(code);
    return `<span class="tag ${meta.cls}" title="${esc(meta.cat)} · ${esc(meta.mean)}">${esc(code)}</span>`;
  }
  function codeMeta(code) {
    const map = {
      '编号类': ['ALGO_NOT_SUPPORTED', 'SCRIPT_NOT_SUPPORTED'],
      '格式类': ['LINK_MODE_UNKNOWN', 'ALGO_ID_MISSING', 'SCRIPT_ID_MISSING', 'BODY_TOO_LARGE', 'SESSION_KEY_DECRYPT_FAILED', 'BODY_DECRYPT_FAILED', 'PAYLOAD_FORMAT_ERROR', 'PB_DESERIALIZE_FAILED', 'OFFLINE_FLAG_MISSING'],
      '执行类': ['CONVERT_FAILED', 'ALGO_IMPL_ERROR', 'CRYPTO_TIMEOUT', 'RESOURCE_EXCEEDED'],
      '依赖类': ['UPSTREAM_UNAVAILABLE', 'UPSTREAM_TIMEOUT', 'EXCEPTION_STORE_FAILED']
    };
    let cat = '其他', cls = 'gray';
    Object.keys(map).forEach(k => { if (map[k].includes(code)) { cat = k; cls = k === '编号类' ? 'red' : k === '格式类' ? 'orange' : k === '执行类' ? 'violet' : 'gray'; } });
    return { cat, cls, mean: (M().codeMap[code] || '—') };
  }
  function opsBtn(op, text, cls) {
    return `<button class="btn small ${cls || 'ghost'}" data-op="${op}">${text}</button>`;
  }
  /* 处理建议：按错误码分类给固定文案，抽屉与子页共用 */
  function adviceText(cat) {
    if (cat === '编号类') return `确认该编号已创建或未被误停用；如为误用，请接入方切换至有效编号。需要止损时在封装方法 / 加解密算法中人工停用对应编号。`;
    if (cat === '格式类') return `检查 SDK 请求头是否完整、算法与脚本编号是否匹配；同类触发条件下文案保持稳定，不会时好时坏。`;
    return `关注服务端实现与依赖健康度；执行类与依赖类异常按错误码维度告警，不触发自动停用。`;
  }
  function adviceCls(cat) { return cat === '编号类' ? 'danger' : cat === '格式类' ? 'warning' : 'info'; }
  function adviceAlert(cat) {
    return `<div class="alert ${adviceCls(cat)}">${icon(cat === 'info' ? 'info' : 'warning', 15)}<div>${adviceText(cat)}</div></div>`;
  }
  /* 抽屉右上角「打开完整详情」：进入子页前先暂存列表筛选 */
  function bindUpgrade(ov, key, getFilter) {
    const up = ov.querySelector('.drawer-upgrade');
    if (up && getFilter) up.addEventListener('click', () => saveFilter(key, getFilter()));
  }
  function notFound(title, desc, href, label) {
    return `<div class="page-head"><div class="page-head-l"><a class="back-link" href="${href}">${icon('arrow-left', 14)} ${label}</a>
        <h1 class="page-title">${title}</h1><p class="page-sub">${desc}</p></div></div>
      <div class="card" data-span="12" style="margin-top:12px"><div class="card-body">${UI.errorState(title, desc, false)}
        <div style="margin-top:12px"><a class="btn" href="${href}">${label}</a></div></div></div>`;
  }
  const TREND_LABELS = (() => { const d = new Date('2026-11-27T00:00:00'), out = [];
    for (let i = 6; i >= 0; i--) { const x = new Date(d - i * 86400000); out.push(`${x.getMonth() + 1}/${x.getDate()}`); } return out; })();

  /* ================= 封装方法 ================= */
  function scriptsPage() {
    return head('封装方法', '报文转化脚本管理：脚本随发布流程创建，启用前必须通过可用性测试',
        `<button class="btn" data-act="replay">${icon('refresh', 15)} 刷新</button>
         <button class="btn primary" data-act="new">${icon('plus', 15)} 新增脚本</button>`)
      + `<div class="content">
        <div class="alert info" data-span="12">${icon('info', 15)}<div>
          <b>处理顺序固定：先解密、后转换。</b>脚本只处理报文内容结构，与加解密严格分离；请求与响应必须使用同一脚本成对处理。脚本在受限环境执行（禁网络 / 文件 / 进程 / 反射），不提供在线编辑，任何变更走发布流程。
        </div></div>
        <div class="card" data-span="12" id="scripts-card"></div>
      </div>`;
  }
  const SCRIPT_HEADS = [
    { text: '脚本标识', w: '96px' }, { text: '用途 / 说明' }, { text: '状态', w: '90px' },
    { text: '创建时间', w: '150px' }, 
    { text: '当前使用量', w: '96px' }, { text: '操作', w: '176px' }
  ];
  /* 列表渲染：st 为筛选条件 {q,status}；不传则沿用当前输入框的值（刷新 / 操作后回填） */
  function renderScripts(root, st) {
    const card = root.querySelector('#scripts-card');
    if (!card) return;
    const prev = st || curScriptsFilter(root) || { q: '', status: '' };
    card.innerHTML = `
      <div class="filter-bar">
        <label class="field inline">${icon('search', 15)}<input id="s-q" value="${esc(prev.q)}" placeholder="搜索脚本标识 / 用途"></label>
        <select id="s-status">${['', '启用', '待测试', '测试不通过', '停用'].map(v => `<option value="${v}"${v === prev.status ? ' selected' : ''}>${v || '全部状态'}</option>`).join('')}</select>
        <button class="btn primary" id="s-query" data-loading-text="查询中">${icon('filter', 15)} 查询</button>
        <div class="filter-spacer"></div><span class="muted" id="s-count"></span>
      </div>
      <div class="card-body flush" id="s-table"></div>`;
    const apply = () => {
      const kw = card.querySelector('#s-q').value.trim();
      const status = card.querySelector('#s-status').value;
      const list = M().scripts.filter(s => (!kw || (s.id + s.name + s.use).includes(kw)) && (!status || s.status === status));
      card.querySelector('#s-count').textContent = `共 ${list.length} 条`;
      card.querySelector('#s-table').innerHTML = list.length
        ? table(SCRIPT_HEADS, list.map(s => scriptRow(s)).join(''), { foot: foot(list.length), cls: 'dense' })
        : UI.empty('没有匹配的脚本', '调整筛选条件后重试', `<button class="btn small" id="s-reset">重置筛选</button>`);
      bindScriptRows(card);
      const rs = card.querySelector('#s-reset');
      if (rs) rs.addEventListener('click', () => { card.querySelector('#s-q').value = ''; card.querySelector('#s-status').value = ''; apply(); });
    };
    apply();
    const btn = card.querySelector('#s-query');
    const query = () => loading(btn, apply, 600);
    btn.addEventListener('click', query);
    card.querySelector('#s-status').addEventListener('change', query);
    card.querySelector('#s-q').addEventListener('keydown', e => { if (e.key === 'Enter') query(); });
  }
  function curScriptsFilter(root) {
    const card = root.querySelector('#scripts-card');
    if (!card || !card.querySelector('#s-q')) return null;
    return { q: card.querySelector('#s-q').value.trim(), status: card.querySelector('#s-status').value };
  }
  /* 脚本状态变化后：列表页按当前筛选重绘；子页则重挂子页 */
  function refreshScripts() {
    if (document.querySelector('#scripts-card')) renderScripts(document);
    else if (document.body.dataset.page === 'script-detail') Content.render('script-detail', document.getElementById('page-host'));
  }
  function scriptRow(s) {
    let ops = opsBtn('view', '详情');
    if (s.status === '启用') ops = opsBtn('disable', '停用', 'danger-ghost') + opsBtn('view', '详情');
    if (s.status === '待测试') ops = opsBtn('test', '测试', 'primary') + opsBtn('view', '详情');
    if (s.status === '测试不通过') ops = opsBtn('test', '重新测试', 'primary') + opsBtn('view', '详情');
    if (s.status === '停用') ops = `<span class="muted" style="font-size:12px">编号已停用，不可再启用</span>`;
    return `<tr data-script="${s.id}">
      <td class="mono">${esc(s.id)}</td>
      <td><b>${esc(s.name)}</b><span class="muted" style="display:block;font-size:12px">${esc(s.use)}</span></td>
      <td>${tag(s.status)}</td><td>${s.created}</td>
      <td class="num">${s.usage}</td>
      <td class="num"><span style="display:inline-flex;gap:6px">${ops}</span></td></tr>`;
  }
  function bindScriptRows(card) {
    card.querySelectorAll('tr[data-script]').forEach(tr => {
      tr.addEventListener('click', () => openScript(tr.dataset.script));
      tr.querySelectorAll('[data-op]').forEach(b => {
        b.addEventListener('click', e => {
          e.stopPropagation();
          const id = tr.dataset.script, op = b.dataset.op;
          if (op === 'view') openScript(id);
          if (op === 'test') openTest(id);
          if (op === 'disable') confirmDisableScript(id);
        });
      });
    });
  }
  function openScript(id) {
    const s = M().scripts.find(x => x.id === id);
    if (!s) return;
    const t = s.test;
    const onList = document.body.dataset.page === 'scripts';
    const footer = s.status === '启用'
      ? `<button class="btn" data-close>关闭</button><button class="btn danger-ghost" data-act="disable">${icon('warning', 15)} 停用脚本</button>`
      : (s.status === '待测试' || s.status === '测试不通过')
        ? `<button class="btn" data-close>关闭</button><button class="btn primary" data-act="test">${icon('play', 15)} 可用性测试</button>`
        : `<button class="btn" data-close>关闭</button>`;
    UI.drawer({
      kicker: '封装方法详情', title: `${s.id} · ${s.name}`, width: 'xl',
      upgrade: onList ? { href: `${R()}views/script.html?id=${encodeURIComponent(s.id)}` } : null,
      body: `<div class="dw-sec"><div class="dw-status">${tag(s.status)}<span class="chip">${esc(s.use)}</span></div>
        <div class="kv">
          <div><span>脚本标识</span><b class="mono">${esc(s.id)}</b></div>
          <div><span>编号规则</span><b>编号即版本 · 不可复用</b></div>
          <div><span>用途</span><b>${esc(s.name)}</b></div>
          <div><span>创建时间</span><b>${s.created}</b></div>
          <div><span>创建人</span><b>${esc(s.author)}</b></div>
          <div><span>启用时间</span><b>${s.enabledAt}</b></div>
          <div><span>当前使用量</span><b>${s.usage}</b></div>
          <div><span>在途请求量</span><b>${s.inflight} 条</b></div>
        </div></div>
        <div class="dw-sec"><div class="dw-h">最近一次测试</div>
          ${t.time ? (t.pass ? `<div class="alert success">${icon('check-circle', 15)}<div>测试通过 · ${t.time} · 还原耗时 ${t.cost} · 字节数 ${t.bytes}</div></div>`
            : `<div class="alert danger">${icon('x-circle', 15)}<div>测试未通过 · ${t.time}<p>${esc(t.reason)}</p></div></div>`)
              + (t.last ? `<button class="btn small ghost" style="margin-top:8px" data-act="lasttest">${icon('file', 15)} 查看测试前后报文</button>` : '')
            : `<p class="dw-p">尚未执行可用性测试，测试通过后才允许启用。</p>`}</div>
        <div class="dw-sec"><div class="dw-h">说明</div><p class="dw-p">${esc(s.desc)}</p></div>`,
      footer,
      onMount: ov => {
        bindUpgrade(ov, FKEY.scripts, onList ? () => curScriptsFilter(document) : null);
        const d = ov.querySelector('[data-act="disable"]');
        if (d) d.addEventListener('click', () => { UI.closeDrawer(); confirmDisableScript(s.id); });
        const t2 = ov.querySelector('[data-act="test"]');
        if (t2) t2.addEventListener('click', () => { UI.closeDrawer(); openTest(s.id); });
        const lt = ov.querySelector('[data-act="lasttest"]');
        if (lt) lt.addEventListener('click', () => { UI.closeDrawer(); openTest(s.id, true); });
      }
    });
  }
  function confirmDisableScript(id) {
    const s = M().scripts.find(x => x.id === id);
    if (!s) return;
    UI.confirm({
      title: `停用脚本 ${s.id}`, danger: true, okText: '确认停用',
      body: `停用后，使用该脚本编号的请求将返回「<b>不支持的脚本编号</b>」，且不会进入解密与反序列化环节。<br><br>
        当前在途请求量 <b>${s.inflight} 条</b> · 当前使用量 <b>${s.usage}</b>，请确认影响后再操作。<br>
        <span class="muted">编号停用后不可复用，如需恢复请随发布流程新增编号。</span>`,
      onOk: () => {
        s.status = '停用'; s.enabledAt = '—';
        refreshScripts();
        UI.toast(`${s.id} 已停用，在途请求将逐步收敛`, 'warning');
      }
    });
  }
  function kb(text) { return (new Blob([text || '']).size / 1024).toFixed(1) + ' KB'; }
  function nowTime() {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    return `${M().date} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  /* 解析测试报文全文：请求行 + 请求头 + 空行 + JSON 报文内容 */
  function parseTestRequest(text) {
    const parts = String(text || '').trim().split(/\r?\n\r?\n/);
    const head = (parts.shift() || '').trim();
    const body = parts.join('\n\n').trim();
    const lines = head.split(/\r?\n/);
    const headers = {};
    lines.slice(1).forEach(l => {
      const i = l.indexOf(':');
      if (i > 0) headers[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim();
    });
    let json = null, jsonErr = null;
    try { json = body ? JSON.parse(body) : null; } catch (e) { jsonErr = e.message; }
    return { requestLine: (lines[0] || '').trim(), headers, body, json, jsonErr };
  }
  function convertedText(j, s) {
    const bytes = j && j.payload ? Math.max(1, Math.floor(j.payload.length * 0.75)) : 0;
    return [
      `message RiskUpEvent {          // 统一 pb · 由 ${s.id} 还原`,
      `  request_id  = "${j.requestId}"`,
      `  product     = "${j.productName || ''}（${j.productCode || ''}）"`,
      `  sdk_version = "${j.sdkVersion || ''}"`,
      `  event_time  = "${j.eventTime || ''}"`,
      `  biz_scene   = "${j.bizScene || ''}"`,
      `  payload     = bytes(${bytes})`,
      `  sign        = "${j.sign || ''}"`,
      `}`,
      ``,
      `// 以上为 pb 字段结构可视化，实际传输为二进制；`,
      `// 已完成解密（${j.algoId || '—'}）与结构还原，等待反序列化校验。`
    ].join('\n');
  }
  /* 测试校验链：输入 → 请求行 → 请求头 → 报文内容 → 脚本还原 */
  function runTest(s, text) {
    const before = String(text || '').trim();
    const fail = (stage, reason, output) => ({ pass: false, stage, reason, before, after: output || '', cost: '—', bytes: '—' });
    if (!before) return fail('输入校验', '请输入测试报文全文');
    const p = parseTestRequest(before);
    if (!/^POST\s+\/v4\/risk\/v1\/(up|sdk-check)\s+HTTP\/1\.1$/i.test(p.requestLine))
      return fail('请求行校验', '请求行不合法，需以「POST /v4/risk/v1/up HTTP/1.1」开头');
    if (p.headers['x-link-mode'] !== '2')
      return fail('请求头校验', `X-Link-Mode 为「${p.headers['x-link-mode'] || '缺失'}」，新链路脚本测试要求为 2`);
    if (!p.headers['x-crypto-algo'])
      return fail('请求头校验', '缺少 X-Crypto-Algo，无法确定解密算法');
    if ((p.headers['x-payload-script'] || '').toUpperCase() !== s.id)
      return fail('请求头校验', `X-Payload-Script 为「${p.headers['x-payload-script'] || '缺失'}」，与当前脚本 ${s.id} 不一致`);
    if (!p.body) return fail('报文内容校验', '请求报文内容为空');
    if (p.jsonErr) return fail('报文内容校验', '报文内容不是合法 JSON，无法解析上报参数');
    const miss = ['requestId', 'productCode', 'payload'].filter(k => !p.json[k]);
    if (miss.length) return fail('报文内容校验', `报文内容缺少必填字段：${miss.join('、')}`);
    if (s.test.intrinsicFail) return fail('脚本还原', s.test.intrinsicFail);
    const after = convertedText(p.json, s);
    return { pass: true, stage: '全部通过', reason: '', before, after, cost: s.test.cost || '18 ms', bytes: kb(after) };
  }
  function testResultHtml(run) {
    const pass = run.pass;
    const afterText = run.after || (pass ? '' : '— 未产出还原结果');
    return `<div class="alert ${pass ? 'success' : 'danger'}">${icon(pass ? 'check-circle' : 'x-circle', 15)}<div>
        <b>测试${pass ? '通过' : '未通过'}</b>
        <p>${pass ? '还原结果可被正常反序列化，允许启用。' : esc(run.reason)}</p>
        ${pass ? '' : `<p class="muted">失败环节：${esc(run.stage)}</p>`}</div></div>
      <div class="kv" style="margin-top:12px">
        <div><span>还原耗时</span><b>${run.cost}${pass ? '（上限 50 ms）' : ''}</b></div>
        <div><span>输出字节数</span><b>${run.bytes}</b></div>
        <div><span>pb 格式校验</span><b class="${pass ? 'good' : 'bad'}">${pass ? '通过' : '不通过'}</b></div>
        <div><span>反序列化</span><b class="${pass ? 'good' : 'bad'}">${pass ? '通过' : '不通过'}</b></div>
        <div><span>执行时间</span><b>${esc(run.time || '—')}</b></div>
        <div><span>用例</span><b>1 / 1 ${pass ? '通过' : '失败'}</b></div>
      </div>
      <div class="test-io">
        <div class="io-col"><div class="io-h"><b>测试前报文（输入）</b><span>${kb(run.before)}</span></div>
          <pre class="code io-code">${esc(run.before)}</pre></div>
        <div class="io-col"><div class="io-h"><b>测试后报文（还原结果）</b><span>${pass ? kb(run.after) : '—'}</span></div>
          <pre class="code io-code ${pass ? '' : 'err'}">${esc(afterText)}</pre></div>
      </div>`;
  }
  /* 操作型抽屉：输入报文全文 → 执行 → 看前后对比；不提供「完整详情」跳转 */
  function openTest(id, showLast) {
    const s = M().scripts.find(x => x.id === id);
    if (!s) return;
    const last = showLast ? s.test.last : null;
    UI.drawer({
      kicker: '可用性测试', title: `${s.id} · ${s.name}`, width: 'full',
      body: `<div class="dw-sec"><div class="dw-status">${tag(s.status)}<span class="chip">${esc(s.use)}</span></div>
        <div class="kv">
          <div><span>脚本标识</span><b class="mono">${esc(s.id)}</b></div>
          <div><span>测试目的</span><b>验证还原结果可被正常反序列化</b></div>
          <div><span>报文来源</span><b>手工输入 / 粘贴实际请求</b></div>
          <div><span>校验规则</span><b>pb 格式标识 + 字节数上限 1 MB</b></div>
        </div></div>
        <div class="dw-sec"><div class="dw-h">测试报文（必填）</div>
          <div class="test-tools"><span class="muted">粘贴 SDK 实际上报的完整请求：请求行 + 请求头 + 报文内容</span>
            <div class="test-tool-btns">
              <button class="btn small ghost" id="t-sample">${icon('file', 14)} 载入示例报文</button>
              <button class="btn small ghost" id="t-clear">清空</button>
            </div></div>
          <textarea id="t-input" class="code-input" rows="14" spellcheck="false"
            placeholder="POST /v4/risk/v1/up HTTP/1.1&#10;Host: irisk.yidun.netease.com&#10;X-Link-Mode: 2&#10;X-Crypto-Algo: ALG-1&#10;X-Payload-Script: ${esc(s.id)}&#10;Content-Type: application/json&#10;&#10;{ ... 上报报文内容 ... }"></textarea>
          <p class="field-err" id="t-err"></p>
          <p class="muted" style="font-size:12px;line-height:20px">测试直接使用你输入的报文全文，服务端不再内置固定测试数据；请求头需携带 X-Link-Mode / X-Crypto-Algo / X-Payload-Script，并与当前脚本编号一致。</p>
        </div>
        <div class="dw-sec"><div class="dw-h">执行结果</div><div id="test-out">
          ${last ? testResultHtml(last) : `<div class="alert info">${icon('info', 15)}<div>尚未执行测试。输入报文全文后点击「开始测试」，将展示测试前后的报文内容。</div></div>`}
        </div>
        ${last && last.pass && s.status === '待测试' ? `<button class="btn primary" style="margin-top:12px" data-act="enable">${icon('check', 15)} 测试通过，去启用</button>` : ''}</div>`,
      footer: `<button class="btn" data-close>关闭</button><button class="btn primary" id="test-run">${icon('play', 15)} 开始测试</button>`,
      onMount: ov => {
        const input = ov.querySelector('#t-input');
        const err = ov.querySelector('#t-err');
        if (last) input.value = last.before;
        ov.querySelector('#t-sample').addEventListener('click', () => {
          input.value = s.sampleRequest || '';
          err.textContent = ''; input.classList.remove('invalid'); input.focus();
        });
        ov.querySelector('#t-clear').addEventListener('click', () => { input.value = ''; input.focus(); });
        ov.querySelector('#test-run').addEventListener('click', function () {
          if (!input.value.trim()) {
            err.textContent = '请输入测试报文全文后再开始测试';
            input.classList.add('invalid'); input.focus();
            UI.toast('请输入测试报文全文', 'warning');
            return;
          }
          err.textContent = ''; input.classList.remove('invalid');
          loading(this, () => {
            const run = runTest(s, input.value);
            run.time = nowTime();
            s.test = Object.assign({}, s.test, {
              pass: run.pass, time: run.time, cost: run.cost, bytes: run.bytes,
              reason: run.pass ? '' : run.reason, last: run
            });
            if (run.pass) { if (s.status === '测试不通过' || s.status === '待测试') s.status = '待测试'; }
            else s.status = '测试不通过';
            const out = ov.querySelector('#test-out');
            out.innerHTML = testResultHtml(run);
            const wrap = out.parentElement;
            const oldBtn = wrap.querySelector('[data-act="enable"]');
            if (oldBtn) oldBtn.remove();
            if (run.pass && s.status === '待测试') {
              const b = document.createElement('button');
              b.className = 'btn primary'; b.style.marginTop = '12px';
              b.innerHTML = `${icon('check', 15)} 测试通过，去启用`;
              b.addEventListener('click', () => { UI.closeDrawer(); enableScript(s.id); });
              wrap.appendChild(b);
            }
            refreshScripts();
            UI.toast(run.pass ? '测试通过，脚本可启用' : '测试未通过，禁止启用', run.pass ? 'success' : 'warning');
          }, 900);
        });
        const en = ov.querySelector('[data-act="enable"]');
        if (en) en.addEventListener('click', () => { UI.closeDrawer(); enableScript(s.id); });
      }
    });
  }
  function enableScript(id) {
    const s = M().scripts.find(x => x.id === id);
    if (!s) return;
    if (s.test.pass === false) { UI.toast('测试未通过，禁止启用', 'error'); return; }
    UI.confirm({
      title: `启用脚本 ${s.id}`, okText: '确认启用',
      body: `启用后，SDK 可在请求头 <b class="mono">X-Payload-Script</b> 中选择该编号。<br>
        请求与响应将使用同一脚本成对处理，处理顺序固定为先解密、后转换。`,
      onOk: () => {
        s.status = '启用'; s.enabledAt = `${M().date} 15:05`;
        s.test = Object.assign({}, s.test, { pass: true, time: s.test.time || `${M().date} 15:02`, cost: s.test.cost || '18 ms', bytes: s.test.bytes || '2.6 KB' });
        refreshScripts();
        UI.toast(`${s.id} 已启用，SDK 可选择该编号`, 'success');
      }
    });
  }
  function mountScripts(root) {
    renderScripts(root, takeFilter(FKEY.scripts) || undefined);
    root.querySelector('[data-act="replay"]').addEventListener('click', () => UI.replayBoot());
    root.querySelector('[data-act="new"]').addEventListener('click', () => UI.modal({
      title: '新增封装方法', kicker: '协议管理 / 封装方法', width: 'lg', okText: '提交创建',
      body: `<div class="form">
        <label class="field"><span>用途名称</span><input placeholder="如：Android 通用上报报文"></label>
        <label class="field"><span>适用范围</span><input placeholder="如：Android / 海外"></label>
        <label class="field"><span>脚本文件</span><input type="file" id="script-file"></label>
        <label class="field"><span>说明</span><textarea rows="3" placeholder="补充报文结构、字段映射与适用 SDK 版本"></textarea></label>
        <div class="alert warning">${icon('warning', 15)}<div>脚本由研发编写后随发布流程创建，页面不提供在线编辑；新编号默认「待测试」，通过可用性测试后才可启用。</div></div>
      </div>`,
      onOk: (ov, btn) => loading(btn, () => {
        UI.closeModal();
        UI.toast('创建申请已提交，将随发布流程生成编号', 'success');
      }, 800)
    }));
  }

  /* ================= 异常日志 ================= */
  function eventsPage() {
    const L = M().link;
    const E = M().events;
    return head('异常日志', '新链路异常与降级事件入库记录 · 支持按产品 / SDK 版本 / 错误码钻取',
        `<button class="btn" data-act="replay">${icon('refresh', 15)} 刷新</button>
         <button class="btn" data-act="contract">${icon('file', 15)} 请求头契约</button>
         <button class="btn" data-act="export">${icon('download', 15)} 导出</button>`)
      + `<div class="content">
        ${L.kpis.map(k => kpiCard(k)).join('')}
        <div class="card" data-span="5">
          <div class="card-head"><div><div class="card-title">链路分布</div><div class="card-sub">今日请求占比 · 仅含 up 与 sdk-check 接口</div></div>
            <div class="card-tools"><span class="chip blue">新链路可选 · 非强制</span></div></div>
          <div class="card-body chart-host" id="ev-donut"></div>
        </div>
        <div class="card" data-span="7">
          <div class="card-head"><div><div class="card-title">错误码分布</div><div class="card-sub">今日 · Top 5</div></div></div>
          <div class="card-body chart-host" id="ev-errors"></div>
        </div>
        <div class="alert warning" data-span="12">${icon('warning', 15)}<div>
          <b>告警只通知，不触发自动停用或封禁。</b>编号类与格式类异常按单产品单位时间异常量告警；执行类与依赖类按错误码维度告警；异常入库失败一旦出现即告警。确认编号类故障后，请在封装方法或加解密算法中人工停用对应编号。
        </div></div>
        <div class="card" data-span="12" id="events-card">
          <div class="filter-bar">
            <label class="field inline">${icon('search', 15)}<input id="e-q" placeholder="搜索请求标识 / 来源 IP"></label>
            <select id="e-product">${['全部产品'].concat(E.products.map(p => p.name)).map(c => `<option>${esc(c)}</option>`).join('')}</select>
            <select id="e-sdk">${E.sdks.map(c => `<option>${esc(c)}</option>`).join('')}</select>
            <select id="e-code">${E.codes.map(c => `<option>${esc(c)}</option>`).join('')}</select>
            <button class="btn primary" id="e-query" data-loading-text="查询中">${icon('filter', 15)} 查询</button>
            <div class="filter-spacer"></div><span class="muted" id="e-count">共 ${E.rows.length} 条</span>
          </div>
          <div class="card-body flush" id="e-table"></div>
        </div>
      </div>`;
  }
  function eventRows(list) {
    return list.map(r => `<tr data-event="${esc(r.req)}">
      <td>${r.time}</td><td>${esc(r.product.name)}<span class="muted">（<span class="mono">${r.product.code}</span>）</span></td><td>${esc(r.sdk)}</td>
      <td><span class="tag ${r.link === '新链路' ? 'blue' : 'gray'}">${r.link}</span></td>
      <td class="mono">${esc(r.algo)}</td><td class="mono">${esc(r.script)}</td>
      <td>${codeTag(r.code)}</td><td>${esc(r.stage)}</td><td class="mono">${r.ip}</td>
      <td class="num"><span class="link">查看明细</span></td></tr>`).join('');
  }
  function eventHeads() {
    return [{ text: '请求时间', w: '132px' }, { text: '产品', w: '160px' }, { text: 'SDK 版本', w: '90px' },
      { text: '链路', w: '74px' }, { text: '算法编号', w: '104px' }, { text: '脚本编号', w: '90px' },
      { text: '错误码', w: '190px' }, { text: '失败环节', w: '94px' }, { text: '来源 IP', w: '130px' }, { text: '操作', w: '72px' }];
  }
  /* 请求信息 kv：抽屉与子页共用（无设备标识） */
  function eventKv(r, cls) {
    return `<div class="${cls || 'kv'}">
          <div><span>请求标识</span><b class="mono">${r.req}</b></div>
          <div><span>请求时间</span><b>${r.time}</b></div>
          <div><span>产品</span><b>${esc(r.product.name)}</b></div>
          <div><span>产品编号</span><b class="mono">${r.product.code}</b></div>
          <div><span>SDK 版本</span><b>${esc(r.sdk)}</b></div>
          <div><span>算法编号</span><b class="mono">${esc(r.algo)}</b></div>
          <div><span>脚本编号</span><b class="mono">${esc(r.script)}</b></div>
          <div><span>失败环节</span><b>${esc(r.stage)}</b></div>
          <div><span>处理结果</span><b>${esc(r.result)}</b></div>
          <div><span>来源 IP</span><b class="mono">${r.ip}</b></div>
          <div><span>入库时间</span><b>${r.time.slice(0, 10)} ${r.time.slice(11, 16)}:03</b></div>
        </div>`;
  }
  const REQ_DESC = '服务端收到的完整请求，含请求行、请求头与上报报文内容，用于逐项核对各参数。演示数据已将报文内容展开为可读 JSON。';
  const SAFE_NOTE = '错误响应仅返回错误码与可操作提示，不回显脚本名、密钥标识、堆栈、内部实现类名与文件路径。';
  function openContract() {
    const C = M().linkMeta;
    UI.drawer({
      kicker: '异常日志', title: '新链路请求头契约', width: 'lg',
      body: `<div class="dw-sec"><div class="dw-h">服务端只接收校验，不协商、不下发指令</div>
          <div class="kv">
            ${C.headers.map(h => `<div><span class="mono">${esc(h.k)}</span><b>${esc(h.v)}<span class="muted" style="display:block;font-weight:400">${esc(h.rule)}</span></b></div>`).join('')}
          </div>
          <div class="alert info" style="margin-top:14px">${icon('info', 15)}<div>${C.rules.map(r => `<p>${esc(r)}</p>`).join('')}</div></div>
        </div>`,
      footer: `<button class="btn" data-close>关闭</button>`
    });
  }
  function curEventsFilter(card) {
    return { q: card.querySelector('#e-q').value.trim(), product: card.querySelector('#e-product').value,
      sdk: card.querySelector('#e-sdk').value, code: card.querySelector('#e-code').value };
  }
  function filterEvents(st) {
    return M().events.rows.filter(r => (!st.q || (r.req + r.ip).includes(st.q))
      && (st.product === '全部产品' || r.product.name === st.product)
      && (st.sdk === '全部版本' || r.sdk === st.sdk)
      && (st.code === '全部错误码' || r.code === st.code));
  }
  function mountEvents(root) {
    const L = M().link;
    const E = M().events;
    root.querySelectorAll('.kpi').forEach((el, i) => Charts.spark(el.querySelector('[data-spark]'), L.kpis[i].spark));
    Charts.donut(root.querySelector('#ev-donut'), {
      data: L.dist, centerValue: '38.6%', centerLabel: '新链路占比', size: 176, thickness: 20
    });
    Charts.hbars(root.querySelector('#ev-errors'), { data: L.errors, unit: '次', fmt: v => v.toLocaleString() + ' 次' });
    const card = root.querySelector('#events-card');
    const draw = list => {
      card.querySelector('#e-table').innerHTML = list.length
        ? table(eventHeads(), eventRows(list), { foot: foot(list.length), cls: 'dense nw ev-table' })
        : UI.empty('没有匹配的异常记录', '调整产品、SDK 版本或错误码筛选后重试', `<button class="btn small" id="e-reset">重置筛选</button>`);
      card.querySelector('#e-count').textContent = `共 ${list.length} 条`;
      card.querySelectorAll('tr[data-event]').forEach(tr => tr.addEventListener('click', () => openEvent(tr.dataset.event)));
      const rs = card.querySelector('#e-reset');
      if (rs) rs.addEventListener('click', () => {
        card.querySelector('#e-q').value = '';
        card.querySelectorAll('select').forEach(s => s.selectedIndex = 0);
        draw(E.rows);
      });
    };
    /* 从子页返回时恢复离开前的筛选条件 */
    const saved = takeFilter(FKEY.events);
    if (saved) {
      card.querySelector('#e-q').value = saved.q || '';
      if (saved.product) card.querySelector('#e-product').value = saved.product;
      if (saved.sdk) card.querySelector('#e-sdk').value = saved.sdk;
      if (saved.code) card.querySelector('#e-code').value = saved.code;
      draw(filterEvents(curEventsFilter(card)));
    } else draw(E.rows);
    const q = card.querySelector('#e-query');
    q.addEventListener('click', () => loading(q, () => draw(filterEvents(curEventsFilter(card))), 650));
    card.querySelector('#e-q').addEventListener('keydown', e => { if (e.key === 'Enter') q.click(); });
    root.querySelector('[data-act="replay"]').addEventListener('click', () => UI.replayBoot());
    root.querySelector('[data-act="contract"]').addEventListener('click', openContract);
    root.querySelector('[data-act="export"]').addEventListener('click', () => UI.csv(
      [['请求时间', '产品', 'SDK 版本', '链路', '算法编号', '脚本编号', '错误码', '失败环节', '来源 IP']]
        .concat(E.rows.map(r => [r.time, `${r.product.name}（${r.product.code}）`, r.sdk, r.link, r.algo, r.script, r.code, r.stage, r.ip])),
      '异常日志-20261127.csv'));
  }
  function openEvent(req) {
    const r = M().events.rows.find(x => x.req === req);
    if (!r) return;
    const m = codeMeta(r.code);
    const onList = document.body.dataset.page === 'events';
    UI.drawer({
      kicker: '异常日志', title: `${r.code} · ${esc(r.product.name)}`, width: 'xl',
      upgrade: onList ? { href: `${R()}views/event.html?id=${encodeURIComponent(r.req)}` } : null,
      body: `<div class="dw-sec"><div class="dw-status">${codeTag(r.code)}<span class="chip">${m.cat}</span><span class="chip">${r.link}</span></div>
        ${eventKv(r)}</div>
      <div class="dw-sec"><div class="dw-h" style="display:flex;align-items:center;justify-content:space-between">请求全文<button class="btn small" id="ev-copy">复制全文</button></div>
        <p class="dw-p" style="margin-bottom:8px">${REQ_DESC}</p>
        <pre class="code" id="ev-req">${esc(r.request)}</pre></div>
      <div class="dw-sec"><div class="dw-h">错误码释义</div><p class="dw-p"><b>${esc(r.code)}</b> · ${esc(m.cat)} · ${esc(m.mean)}</p>
        <p class="dw-p">${SAFE_NOTE}</p></div>
      <div class="dw-sec"><div class="dw-h">处理建议</div>${adviceAlert(m.cat)}</div>`,
      footer: `<button class="btn" data-close>关闭</button><a class="btn primary" href="${R()}index.html">前往封装方法</a>`,
      onMount: ov => {
        const btn = ov.querySelector('#ev-copy');
        if (btn) btn.addEventListener('click', () => UI.copy(r.request));
        const card = document.getElementById('events-card');
        bindUpgrade(ov, FKEY.events, onList && card ? () => curEventsFilter(card) : null);
      }
    });
  }

  /* ================= 加解密算法 ================= */
  function algorithmsPage() {
    return head('加解密算法', '算法由研发审核后随发布内置创建，列表仅支持启用 / 禁用',
        `<button class="btn" data-act="replay">${icon('refresh', 15)} 刷新</button>`)
      + `<div class="content">
        <div class="alert info" data-span="12">${icon('info', 15)}<div>
          <b>一个算法对应一对固定密钥</b>，采用信封模式：公钥加密会话密钥，会话密钥加密正文；公钥随 SDK 版本预置，不在线换发。算法实现与密钥对不在页面内编辑，列表不提供新增 / 删除；已停用编号不可再次启用，须新增编号。
        </div></div>
        <div class="card" data-span="12" id="alg-card"></div>
      </div>`;
  }
  const ALG_HEADS = [
    { text: '算法编号', w: '100px' }, { text: '用途 / 实现组合' }, { text: '状态', w: '90px' },
    { text: '创建时间', w: '150px' }, { text: '公钥版本', w: '112px' }, { text: '7 日调用量', w: '100px' }, { text: '操作', w: '176px' }
  ];
  function algRow(a) {
    const ops = a.status === '启用'
      ? opsBtn('disable', '停用', 'danger-ghost') + opsBtn('view', '详情')
      : `<span class="muted" style="font-size:12px">编号已停用，不可再启用</span>`;
    return `<tr data-alg="${a.id}">
      <td class="mono">${esc(a.id)}</td>
      <td><b>${esc(a.name)}</b><span class="muted" style="display:block;font-size:12px">${esc(a.impl)}</span></td>
      <td>${tag(a.status)}</td><td>${a.created}</td><td class="mono">${esc(a.key.pubkeyVer)}</td>
      <td class="num">${a.calls}</td><td class="num"><span style="display:inline-flex;gap:6px">${ops}</span></td></tr>`;
  }
  function bindAlgRows(card) {
    card.querySelectorAll('tr[data-alg]').forEach(tr => {
      tr.addEventListener('click', () => openAlgorithm(tr.dataset.alg));
      tr.querySelectorAll('[data-op]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation();
        if (b.dataset.op === 'view') openAlgorithm(tr.dataset.alg);
        if (b.dataset.op === 'disable') confirmDisableAlg(tr.dataset.alg);
      }));
    });
  }
  function curAlgorithmsFilter(root) {
    const card = root.querySelector('#alg-card');
    if (!card || !card.querySelector('#a-q')) return null;
    return { q: card.querySelector('#a-q').value.trim(), status: card.querySelector('#a-status').value };
  }
  /* 列表渲染：st 为 {q,status}，不传则沿用当前输入框 */
  function renderAlgorithms(root, st) {
    const card = root.querySelector('#alg-card');
    if (!card) return;
    const prev = st || curAlgorithmsFilter(root) || { q: '', status: '' };
    card.innerHTML = `
      <div class="filter-bar">
        <label class="field inline">${icon('search', 15)}<input id="a-q" value="${esc(prev.q)}" placeholder="搜索算法编号 / 用途"></label>
        <select id="a-status">${['', '启用', '停用'].map(v => `<option value="${v}"${v === prev.status ? ' selected' : ''}>${v || '全部状态'}</option>`).join('')}</select>
        <button class="btn primary" id="a-query" data-loading-text="查询中">${icon('filter', 15)} 查询</button>
        <div class="filter-spacer"></div><span class="muted" id="a-count"></span>
      </div>
      <div class="card-body flush" id="a-table"></div>`;
    const apply = () => {
      const kw = card.querySelector('#a-q').value.trim();
      const stt = card.querySelector('#a-status').value;
      const list = M().algorithms.filter(a => (!kw || (a.id + a.name + a.impl).includes(kw)) && (!stt || a.status === stt));
      card.querySelector('#a-count').textContent = `共 ${list.length} 条`;
      card.querySelector('#a-table').innerHTML = list.length
        ? table(ALG_HEADS, list.map(algRow).join(''), { foot: foot(list.length), cls: 'dense nw' })
        : UI.empty('没有匹配的算法', '调整筛选条件后重试', `<button class="btn small" id="a-reset">重置筛选</button>`);
      bindAlgRows(card);
      const rs = card.querySelector('#a-reset');
      if (rs) rs.addEventListener('click', () => { card.querySelector('#a-q').value = ''; card.querySelector('#a-status').value = ''; apply(); });
    };
    apply();
    const btn = card.querySelector('#a-query');
    btn.addEventListener('click', () => loading(btn, apply, 600));
    card.querySelector('#a-status').addEventListener('change', () => loading(btn, apply, 600));
    card.querySelector('#a-q').addEventListener('keydown', e => { if (e.key === 'Enter') btn.click(); });
  }
  function refreshAlgorithms() {
    if (document.querySelector('#alg-card')) renderAlgorithms(document);
    else if (document.body.dataset.page === 'algorithm-detail') Content.render('algorithm-detail', document.getElementById('page-host'));
  }
  const ENV_NOTE = '会话密钥由 SDK 每次生成，公钥加密后随请求携带；服务端按算法编号取私钥解出会话密钥，再解密正文。公钥随 SDK 版本预置，不在线换发。';
  function algKv(a, cls) {
    return `<div class="${cls || 'kv'}">
          <div><span>算法编号</span><b class="mono">${esc(a.id)}</b></div>
          <div><span>用途</span><b>${esc(a.name)}</b></div>
          <div><span>实现组合</span><b>${esc(a.impl)}</b></div>
          <div><span>创建时间</span><b>${a.created}</b></div>
          <div><span>审核记录</span><b>${esc(a.audit.by)} · ${esc(a.audit.result)}</b></div>
          <div><span>公钥版本</span><b class="mono">${esc(a.key.pubkeyVer)}</b></div>
          <div><span>公钥指纹</span><b class="mono">${esc(a.key.pub)}</b></div>
          <div><span>私钥</span><b>${esc(a.key.priv)}</b></div>
          <div><span>7 日调用量</span><b>${a.calls}</b></div>
          <div><span>在途请求量</span><b>${a.inflight} 条</b></div>
        </div>`;
  }
  function openAlgorithm(id) {
    const a = M().algorithms.find(x => x.id === id);
    if (!a) return;
    const onList = document.body.dataset.page === 'algorithms';
    UI.drawer({
      kicker: '加解密算法详情', title: `${a.id} · ${a.name}`, width: 'xl',
      upgrade: onList ? { href: `${R()}views/algorithm.html?id=${encodeURIComponent(a.id)}` } : null,
      body: `<div class="dw-sec"><div class="dw-status">${tag(a.status)}<span class="chip">${esc(a.impl)}</span></div>
        ${algKv(a)}</div>
      <div class="dw-sec"><div class="dw-h">近 7 日调用量</div><div class="chart-host" id="alg-chart" style="height:150px"></div></div>
      <div class="dw-sec"><div class="dw-h">关联脚本</div>
        ${a.scripts.length ? `<div class="chip-row">${a.scripts.map(s => `<a class="chip blue" href="${R()}views/script.html?id=${encodeURIComponent(s)}">${esc(s)}</a>`).join('')}</div>`
          : `<p class="dw-p">暂无关联脚本。</p>`}</div>
      <div class="dw-sec"><div class="dw-h">密钥与信封模式</div><p class="dw-p">${esc(a.desc)}</p>
        <p class="dw-p">${ENV_NOTE}</p></div>`,
      footer: a.status === '启用'
        ? `<button class="btn" data-close>关闭</button><button class="btn danger-ghost" data-act="disable">${icon('warning', 15)} 停用算法</button>`
        : `<button class="btn" data-close>关闭</button>`,
      onMount: ov => {
        /* 横轴日期按数据日期生成；演示数据不单独维护日期数组 */
        Charts.line(ov.querySelector('#alg-chart'), { height: 150, labels: TREND_LABELS, series: [
          { name: '调用量', unit: '千', color: 'primary', data: a.trend }
        ] });
        const d = ov.querySelector('[data-act="disable"]');
        if (d) d.addEventListener('click', () => { UI.closeDrawer(); confirmDisableAlg(a.id); });
        const card = document.getElementById('alg-card');
        bindUpgrade(ov, FKEY.algorithms, onList && card ? () => curAlgorithmsFilter(document) : null);
      }
    });
  }
  function confirmDisableAlg(id) {
    const a = M().algorithms.find(x => x.id === id);
    if (!a) return;
    UI.confirm({
      title: `停用算法 ${a.id}`, danger: true, okText: '确认停用',
      body: `停用后，使用该算法编号的请求将返回「<b>不支持的算法编号</b>」，不尝试其他算法，也不回退到明文路径。<br><br>
        当前在途请求量 <b>${a.inflight} 条</b>，关联脚本 <b>${a.scripts.length ? a.scripts.join('、') : '无'}</b>。<br>
        <span class="muted">已停用编号不可再次启用同名编号，如需恢复请新增编号。</span>`,
      onOk: () => {
        a.status = '停用'; a.inflight = 0; a.calls = '0'; a.trend = [0, 0, 0, 0, 0, 0, 0];
        refreshAlgorithms();
        UI.toast(`${a.id} 已停用，该编号请求将被拒绝`, 'warning');
      }
    });
  }
  function mountAlgorithms(root) {
    renderAlgorithms(root, takeFilter(FKEY.algorithms) || undefined);
    root.querySelector('[data-act="replay"]').addEventListener('click', () => UI.replayBoot());
  }

  /* ================= 完整详情子页 ================= */
  function detailHead(backHref, backLabel, title, sub, actions) {
    return `<div class="page-head">
      <div class="page-head-l"><a class="back-link" href="${backHref}">${icon('arrow-left', 14)} ${backLabel}</a>
        <h1 class="page-title">${title}</h1><p class="page-sub">${sub}</p></div>
      <div class="page-actions">${actions || ''}</div>
    </div>`;
  }
  function scriptDetailPage() {
    const s = M().scripts.find(x => x.id === q('id'));
    if (!s) return notFound('未找到该脚本', '链接可能已失效或脚本编号不存在', `${R()}index.html`, '返回封装方法');
    const t = s.test;
    let actions = '';
    if (s.status === '启用') actions = `<button class="btn" data-act="test-last">${icon('play', 15)} 重新测试</button><button class="btn danger-ghost" data-act="disable">${icon('warning', 15)} 停用脚本</button>`;
    else if (s.status === '待测试' || s.status === '测试不通过') actions = `<button class="btn primary" data-act="test">${icon('play', 15)} 可用性测试</button>`;
    const lastBlock = t.time
      ? (t.pass ? `<div class="alert success">${icon('check-circle', 15)}<div>测试通过 · ${t.time} · 还原耗时 ${t.cost} · 字节数 ${t.bytes}</div></div>`
        : `<div class="alert danger">${icon('x-circle', 15)}<div>测试未通过 · ${t.time}<p>${esc(t.reason)}</p></div></div>`)
      : `<p class="muted">尚未执行可用性测试，测试通过后才允许启用。</p>`;
    return detailHead(`${R()}index.html`, '返回封装方法', `${esc(s.id)} · ${esc(s.name)}`,
      `${esc(s.use)} · 创建于 ${s.created} · ${esc(s.author)}`, actions)
      + `<div class="content">
        <div class="card" data-span="12"><div class="card-body"><div class="detail-hero">
          ${tag(s.status)}
          <div class="chip-row"><span class="chip">${esc(s.use)}</span>
            <span class="chip">脚本大小 ${s.size}</span><span class="chip">在途 ${s.inflight} 条</span></div>
        </div></div></div>
        <div class="card" data-span="5">
          <div class="card-head"><div><div class="card-title">基本信息</div><div class="card-sub">编号即版本，停用后不可复用</div></div></div>
          <div class="card-body"><div class="kv kv-3">
            <div><span>脚本标识</span><b class="mono">${esc(s.id)}</b></div>
            <div><span>编号规则</span><b>编号即版本 · 不可复用</b></div>
            <div><span>用途</span><b>${esc(s.name)}</b></div>
            <div><span>适用范围</span><b>${esc(s.use)}</b></div>
            <div><span>创建时间</span><b>${s.created}</b></div>
            <div><span>创建人</span><b>${esc(s.author)}</b></div>
            <div><span>启用时间</span><b>${s.enabledAt}</b></div>
            <div><span>当前使用量</span><b>${s.usage}</b></div>
          </div></div>
        </div>
        <div class="card" data-span="7">
          <div class="card-head"><div><div class="card-title">最近一次测试</div><div class="card-sub">可用性测试结果</div></div></div>
          <div class="card-body">
            <div class="detail-sec"><div class="dw-h">最近一次测试</div>${lastBlock}
              ${t.last ? `<button class="btn small ghost" style="margin-top:8px" data-act="test-last">${icon('file', 15)} 查看测试前后报文</button>` : ''}</div>
          </div>
        </div>
        <div class="card" data-span="12">
          <div class="card-head"><div><div class="card-title">最近一次测试 · 前后报文对比</div><div class="card-sub">测试直接使用手工输入的报文全文，服务端不内置固定测试数据</div></div>
            <div class="card-tools">${t.last ? `<button class="btn small" data-act="test-last">${icon('file', 15)} 查看测试前后报文</button>` : ''}</div></div>
          <div class="card-body">${t.last ? testResultHtml(t.last) : UI.empty('暂无测试记录', '执行一次可用性测试后，这里会保留测试前后的报文内容', `<button class="btn small primary" data-act="test">${icon('play', 14)} 开始测试</button>`)}</div>
        </div>
        <div class="card" data-span="12">
          <div class="card-head"><div><div class="card-title">说明</div></div></div>
          <div class="card-body"><p class="dw-p">${esc(s.desc)}</p></div>
        </div>
      </div>`;
  }
  function mountScriptDetail(root) {
    const s = M().scripts.find(x => x.id === q('id'));
    if (!s) return;
    root.querySelectorAll('[data-act="test"]').forEach(b => b.addEventListener('click', () => openTest(s.id)));
    root.querySelectorAll('[data-act="test-last"]').forEach(b => b.addEventListener('click', () => openTest(s.id, true)));
    root.querySelectorAll('[data-act="disable"]').forEach(b => b.addEventListener('click', () => confirmDisableScript(s.id)));
  }
  function eventDetailPage() {
    const r = M().events.rows.find(x => x.req === q('id'));
    if (!r) return notFound('未找到该异常记录', '链接可能已失效或请求标识不存在', `${R()}views/events.html`, '返回异常日志');
    const m = codeMeta(r.code);
    return detailHead(`${R()}views/events.html`, '返回异常日志', `<span class="mono">${esc(r.code)}</span> · ${esc(r.product.name)}`,
      `<span class="mono">${r.req}</span> · ${r.time} · ${esc(r.stage)}`,
      `<button class="btn" data-act="copy">${icon('copy', 15)} 复制请求全文</button>
       <a class="btn primary" href="${R()}index.html">${icon('code', 15)} 前往封装方法</a>`)
      + `<div class="content">
        <div class="alert ${adviceCls(m.cat)}" data-span="12">${icon('warning', 15)}<div><b>处理建议：</b>${adviceText(m.cat)}</div></div>
        <div class="card" data-span="5">
          <div class="card-head"><div><div class="card-title">请求信息</div><div class="card-sub">${codeTag(r.code)} <span class="chip">${m.cat}</span> <span class="chip">${r.link}</span></div></div></div>
          <div class="card-body">${eventKv(r, 'kv kv-3')}</div>
        </div>
        <div class="card" data-span="7">
          <div class="card-head"><div><div class="card-title">请求全文</div><div class="card-sub">含请求行、请求头与上报报文内容</div></div>
            <div class="card-tools"><button class="btn small" data-act="copy">${icon('copy', 14)} 复制全文</button></div></div>
          <div class="card-body flush"><pre class="code detail-code" style="border:0;border-radius:0">${esc(r.request)}</pre></div>
        </div>
        <div class="card" data-span="12">
          <div class="card-head"><div><div class="card-title">错误码释义与处理建议</div></div></div>
          <div class="card-body">
            <div class="kv" style="margin-bottom:14px">
              <div><span>错误码</span><b class="mono">${esc(r.code)}</b></div>
              <div><span>分类</span><b>${esc(m.cat)}</b></div>
              <div><span>释义</span><b>${esc(m.mean)}</b></div>
              <div><span>处理结果</span><b>${esc(r.result)}</b></div>
            </div>
            ${adviceAlert(m.cat)}
            <p class="muted" style="font-size:12px;margin-top:10px">${SAFE_NOTE}</p>
          </div>
        </div>
      </div>`;
  }
  function mountEventDetail(root) {
    const r = M().events.rows.find(x => x.req === q('id'));
    if (!r) return;
    root.querySelectorAll('[data-act="copy"]').forEach(b => b.addEventListener('click', () => UI.copy(r.request)));
  }
  function algorithmDetailPage() {
    const a = M().algorithms.find(x => x.id === q('id'));
    if (!a) return notFound('未找到该算法', '链接可能已失效或算法编号不存在', `${R()}views/algorithms.html`, '返回加解密算法');
    const actions = a.status === '启用' ? `<button class="btn danger-ghost" data-act="disable">${icon('warning', 15)} 停用算法</button>` : '';
    return detailHead(`${R()}views/algorithms.html`, '返回加解密算法', `${esc(a.id)} · ${esc(a.name)}`, `${esc(a.impl)} · 创建于 ${a.created}`, actions)
      + `<div class="content">
        <div class="card" data-span="5">
          <div class="card-head"><div><div class="card-title">基本信息</div><div class="card-sub">${tag(a.status)}</div></div></div>
          <div class="card-body">${algKv(a, 'kv kv-3')}</div>
        </div>
        <div class="card" data-span="7">
          <div class="card-head"><div><div class="card-title">近 7 日调用量</div><div class="card-sub">单位：千次</div></div></div>
          <div class="card-body chart-host" id="alg-chart" style="height:220px"></div>
        </div>
        <div class="card" data-span="12">
          <div class="card-head"><div><div class="card-title">关联脚本与密钥说明</div><div class="card-sub">一个算法对应一对固定密钥，采用信封模式</div></div></div>
          <div class="card-body">
            <div class="detail-sec"><div class="dw-h">关联脚本</div>
              ${a.scripts.length ? `<div class="chip-row">${a.scripts.map(s => `<a class="chip blue" href="${R()}views/script.html?id=${encodeURIComponent(s)}">${esc(s)} →</a>`).join('')}</div>` : `<p class="dw-p">暂无关联脚本。</p>`}</div>
            <div class="detail-sec"><div class="dw-h">密钥与信封模式</div>
              <p class="dw-p">${esc(a.desc)}</p><p class="dw-p">${ENV_NOTE}</p></div>
          </div>
        </div>
      </div>`;
  }
  function mountAlgorithmDetail(root) {
    const a = M().algorithms.find(x => x.id === q('id'));
    if (!a) return;
    Charts.line(root.querySelector('#alg-chart'), { height: 220, labels: TREND_LABELS, series: [
      { name: '调用量', unit: '千', color: 'primary', data: a.trend }
    ] });
    root.querySelectorAll('[data-act="disable"]').forEach(b => b.addEventListener('click', () => confirmDisableAlg(a.id)));
  }

  /* ================= 页面注册 ================= */
  const PAGES = { scripts: scriptsPage, events: eventsPage, algorithms: algorithmsPage,
    'script-detail': scriptDetailPage, 'event-detail': eventDetailPage, 'algorithm-detail': algorithmDetailPage };
  const MOUNTS = { scripts: mountScripts, events: mountEvents, algorithms: mountAlgorithms,
    'script-detail': mountScriptDetail, 'event-detail': mountEventDetail, 'algorithm-detail': mountAlgorithmDetail };
  window.Content = {
    render(page, host) { host.innerHTML = (PAGES[page] || scriptsPage)(); this.mount(page, host); },
    mount(page, root) { if (MOUNTS[page]) MOUNTS[page](root); window.dispatchEvent(new Event('resize')); }
  };
})();
