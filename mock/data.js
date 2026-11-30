/* 演示数据层：所有业务数字、文案集中在这里，页面只负责渲染。
   数据依据《PRD_协议优化：支持多加密算法&新增接口校验》整理。 */
window.MOCK = {
  date: '2026-11-27',
  linkMeta: {
    interfaces: ['up', 'sdk-check'],
    headers: [
      { k: 'X-Link-Mode', v: '1 旧链路 / 2 新链路', rule: '缺失或异常按旧链路处理，并打降级标记' },
      { k: 'X-Crypto-Algo', v: '算法编号（新链路必填）', rule: '未记录或已停用返回「不支持的算法编号」' },
      { k: 'X-Payload-Script', v: '脚本编号（新链路必填）', rule: '未记录或已停用返回「不支持的脚本编号」' },
      { k: 'X-SDK-Version', v: 'SDK 版本号', rule: '仅记录与筛选，不用于反推算法或脚本' }
    ],
    rules: [
      '服务端只接收校验，不协商、不下发指令、不按 SDK 版本反推算法与脚本。',
      '请求与响应必须对称携带相同的链路标识、算法编号与脚本编号。',
      '处理顺序固定：先解密、后转换；脚本只处理报文内容结构，与加解密无关。',
      '旧链路长期保留，新旧链路并行互不影响，存量客户不升级也可正常使用。'
    ]
  },
  link: {
    kpis: [
      { label: '今日请求总量', value: '1,284,602', unit: '次', delta: '4.8%', dir: 'up', good: true, spark: [82, 96, 88, 104, 112, 108, 126] },
      { label: '新链路占比', value: '38.6', unit: '%', delta: '6.2%', dir: 'up', good: true, spark: [22, 25, 24, 28, 31, 35, 38] },
      { label: '平均端到端耗时', value: '186', unit: 'ms', delta: '24ms', dir: 'down', good: true, spark: [242, 228, 231, 210, 202, 194, 186] },
      { label: '今日异常记录', value: '12', unit: '起', delta: '3', dir: 'up', good: false, spark: [6, 8, 7, 9, 8, 15, 12] }
    ],
    dist: [
      { name: '旧链路', value: 61.4, color: 'gray' },
      { name: '新链路', value: 38.6, color: 'primary' }
    ],
    errors: [
      { name: 'ALGO_NOT_SUPPORTED', value: 486, color: 'danger' },
      { name: 'SCRIPT_NOT_SUPPORTED', value: 312, color: 'warning' },
      { name: 'CONVERT_FAILED', value: 174, color: 'violet' },
      { name: 'SESSION_KEY_DECRYPT_FAILED', value: 96, color: 'info' },
      { name: 'CRYPTO_TIMEOUT', value: 42, color: 'gray' }
    ]
  },
  scripts: [
    {
      id: 'PS-1001', name: 'Android 通用上报报文', use: 'Android / 海外', status: '启用', created: '2026-10-18 11:20',
      author: '李一鸣', audit: { by: '王磊', time: '2026-10-18 15:04', result: '审核通过' },
      enabledAt: '2026-10-19 10:00', limits: { cpu: '50 ms', mem: '64 MB', conc: 32 },
      usage: '8.4 QPS', inflight: 24, size: '18.6 KB', test: { pass: true, time: '2026-10-19 09:42', cost: '16 ms', bytes: '2.4 KB' },
      desc: '将 Android SDK 自定义 JSON 上报结构还原为统一 pb 二进制，仅做字段映射与压缩，不参与加解密。'
    },
    {
      id: 'PS-1002', name: 'iOS 通用上报报文', use: 'iOS / 全球', status: '启用', created: '2026-10-20 16:05',
      author: '李一鸣', audit: { by: '王磊', time: '2026-10-21 09:30', result: '审核通过' },
      enabledAt: '2026-10-21 14:00', limits: { cpu: '50 ms', mem: '64 MB', conc: 32 },
      usage: '6.1 QPS', inflight: 18, size: '17.2 KB', test: { pass: true, time: '2026-10-21 11:18', cost: '18 ms', bytes: '2.2 KB' },
      desc: '处理 iOS SDK 上报的 TLV 报文，还原为统一 pb；响应侧按同编号反向转换。'
    },
    {
      id: 'PS-1003', name: '鸿蒙上报报文', use: 'HarmonyOS / 国内', status: '启用', created: '2026-11-02 10:12',
      author: '陈舟', audit: { by: '王磊', time: '2026-11-02 14:40', result: '审核通过' },
      enabledAt: '2026-11-03 09:30', limits: { cpu: '80 ms', mem: '96 MB', conc: 24 },
      usage: '3.2 QPS', inflight: 9, size: '21.4 KB', test: { pass: true, time: '2026-11-03 09:05', cost: '24 ms', bytes: '3.1 KB' },
      desc: '适配鸿蒙 SDK 分片上报结构，合并分片并校验字节数上限后还原为统一 pb。'
    },
    {
      id: 'PS-1004', name: 'Windows 客户端报文', use: 'Windows / 国内', status: '待测试', created: '2026-11-24 17:36',
      author: '周航', audit: { by: '王磊', time: '2026-11-25 10:08', result: '审核通过' },
      enabledAt: '—', limits: { cpu: '100 ms', mem: '128 MB', conc: 16 },
      usage: '0 QPS', inflight: 0, size: '26.8 KB', test: { pass: null, time: null, cost: null, bytes: null },
      desc: 'Windows SDK 新链路报文，需通过可用性测试后方可启用。'
    },
    {
      id: 'PS-1005', name: '小程序轻量报文', use: '小程序 / 国内', status: '停用', created: '2026-09-28 09:40',
      author: '陈舟', audit: { by: '王磊', time: '2026-09-28 15:22', result: '审核通过' },
      enabledAt: '2026-09-29 11:00', limits: { cpu: '30 ms', mem: '32 MB', conc: 64 },
      usage: '0 QPS', inflight: 0, size: '9.8 KB', test: { pass: true, time: '2026-09-29 10:12', cost: '9 ms', bytes: '1.1 KB' },
      desc: '已停用：编号不可复用，如需恢复请随发布流程新增编号。'
    },
    {
      id: 'PS-1006', name: '海外上报报文 v2', use: 'Android / 海外', status: '测试不通过', created: '2026-11-25 14:22',
      author: '周航', audit: { by: '王磊', time: '2026-11-26 09:15', result: '审核通过' },
      enabledAt: '—', limits: { cpu: '100 ms', mem: '128 MB', conc: 16 },
      usage: '0 QPS', inflight: 0, size: '24.1 KB', test: { pass: false, time: '2026-11-26 16:30', cost: '—', bytes: '—', reason: '还原结果非 pb 格式：缺少 magic number' },
      desc: '测试未通过，禁止启用。请研发修正脚本后随发布流程重新创建新编号。'
    }
  ],
  algorithms: [
    {
      id: 'ALG-1', name: '通用上报加密', impl: 'RSA-2048 + AES-256-GCM', status: '启用', created: '2026-10-12 10:30',
      key: { pub: 'RSA-2048 · SHA-256 指纹 9F3A…C21D', priv: 'KMS 托管 · 不落页面', pubkeyVer: 'pk-2026.10' },
      audit: { by: '王磊', time: '2026-10-12 16:20', result: '审核通过' },
      calls: '612,480', inflight: 86, scripts: ['PS-1001', 'PS-1002', 'PS-1003'],
      trend: [72, 78, 74, 82, 86, 84, 92], desc: '信封模式：公钥加密会话密钥，会话密钥加密正文；公钥随 SDK 版本预置。'
    },
    {
      id: 'ALG-2', name: '高安全场景加密', impl: 'SM2 + SM4-GCM', status: '启用', created: '2026-10-26 14:10',
      key: { pub: 'SM2 · SHA-256 指纹 4B7E…A903', priv: 'KMS 托管 · 不落页面', pubkeyVer: 'pk-2026.10' },
      audit: { by: '王磊', time: '2026-10-26 18:05', result: '审核通过' },
      calls: '214,760', inflight: 31, scripts: ['PS-1003'],
      trend: [18, 24, 22, 28, 31, 36, 42], desc: '国密合规场景使用，信封模式与 ALG-1 一致，密钥对独立。'
    },
    {
      id: 'ALG-3', name: '旧版海外加密', impl: 'RSA-1024 + AES-128-GCM', status: '停用', created: '2026-06-08 11:00',
      key: { pub: 'RSA-1024 · SHA-256 指纹 1C88…77B0', priv: 'KMS 托管 · 不落页面', pubkeyVer: 'pk-2026.06' },
      audit: { by: '王磊', time: '2026-06-08 15:40', result: '审核通过' },
      calls: '0', inflight: 0, scripts: [], trend: [0, 0, 0, 0, 0, 0, 0],
      desc: '已停用，编号不可再次启用；使用该编号的请求将返回「不支持的算法编号」。'
    }
  ],
  events: {
    products: [
      { name: '云音乐', code: 'YD3919393' },
      { name: '网易严选', code: 'YD2048112' },
      { name: '有道词典', code: 'YD7783210' },
      { name: '网易新闻', code: 'YD1130056' },
      { name: '藏宝阁', code: 'YD5590217' }
    ],
    sdks: ['全部版本', 'Android 4.37.1', 'Android 4.36.8', 'iOS 4.37.0', 'iOS 4.35.2', 'HarmonyOS 4.37.1', 'Windows 4.36.0'],
    codes: ['全部错误码', 'ALGO_NOT_SUPPORTED', 'SCRIPT_NOT_SUPPORTED', 'SCRIPT_ID_MISSING', 'CONVERT_FAILED', 'PAYLOAD_FORMAT_ERROR', 'SESSION_KEY_DECRYPT_FAILED', 'CRYPTO_TIMEOUT'],
    rows: [
      { time: '2026-11-27 14:32:08', req: 'REQ-20261127-88412', product: { name: '云音乐', code: 'YD3919393' }, sdk: 'Android 4.37.1', link: '新链路', algo: 'ALG-3', script: 'PS-1001', code: 'ALGO_NOT_SUPPORTED', stage: '参数校验', ip: '123.125.**.24', result: '拒绝 · 未进入解密' },
      { time: '2026-11-27 14:28:51', req: 'REQ-20261127-88397', product: { name: '网易严选', code: 'YD2048112' }, sdk: 'iOS 4.37.0', link: '新链路', algo: 'ALG-1', script: 'PS-1006', code: 'SCRIPT_NOT_SUPPORTED', stage: '参数校验', ip: '106.38.**.11', result: '拒绝 · 未进入解密' },
      { time: '2026-11-27 14:21:36', req: 'REQ-20261127-88355', product: { name: '有道词典', code: 'YD7783210' }, sdk: 'Android 4.36.8', link: '新链路', algo: 'ALG-1', script: 'PS-1004', code: 'CONVERT_FAILED', stage: '转换', ip: '42.99.**.88', result: '拒绝 · 转换超时 100ms' },
      { time: '2026-11-27 14:12:09', req: 'REQ-20261127-88220', product: { name: '藏宝阁', code: 'YD5590217' }, sdk: 'HarmonyOS 4.37.1', link: '新链路', algo: 'ALG-2', script: 'PS-1003', code: 'PAYLOAD_FORMAT_ERROR', stage: '转换后校验', ip: '111.13.**.5', result: '拒绝 · 还原结果非 pb' },
      { time: '2026-11-27 13:58:44', req: 'REQ-20261127-88086', product: { name: '网易新闻', code: 'YD1130056' }, sdk: 'iOS 4.35.2', link: '新链路', algo: 'ALG-1', script: 'PS-1002', code: 'SESSION_KEY_DECRYPT_FAILED', stage: '解密', ip: '58.16.**.201', result: '拒绝 · 公钥不匹配' },
      { time: '2026-11-27 13:41:12', req: 'REQ-20261127-87814', product: { name: '云音乐', code: 'YD3919393' }, sdk: 'Android 4.37.1', link: '新链路', algo: 'ALG-1', script: 'PS-1001', code: 'CRYPTO_TIMEOUT', stage: '解密 / 加密', ip: '123.125.**.66', result: '拒绝 · 耗时超阈值' },
      { time: '2026-11-27 13:20:05', req: 'REQ-20261127-87490', product: { name: '网易严选', code: 'YD2048112' }, sdk: 'Windows 4.36.0', link: '新链路', algo: 'ALG-1', script: '', code: 'SCRIPT_ID_MISSING', stage: '参数校验', ip: '106.38.**.77', result: '拒绝 · 缺少 X-Payload-Script' },
      { time: '2026-11-27 12:55:38', req: 'REQ-20261127-87102', product: { name: '有道词典', code: 'YD7783210' }, sdk: 'Android 4.37.1', link: '旧链路', algo: '—', script: '—', code: 'LINK_MODE_UNKNOWN', stage: '链路判定', ip: '42.99.**.140', result: '按旧链路处理 · 打降级标记' },
      { time: '2026-11-27 12:31:19', req: 'REQ-20261127-86755', product: { name: '网易新闻', code: 'YD1130056' }, sdk: 'Android 4.36.8', link: '新链路', algo: 'ALG-3', script: 'PS-1002', code: 'ALGO_NOT_SUPPORTED', stage: '参数校验', ip: '58.16.**.33', result: '拒绝 · 未进入解密' },
      { time: '2026-11-27 12:04:52', req: 'REQ-20261127-86310', product: { name: '云音乐', code: 'YD3919393' }, sdk: 'iOS 4.37.0', link: '新链路', algo: 'ALG-1', script: 'PS-1003', code: 'CONVERT_FAILED', stage: '转换', ip: '123.125.**.191', result: '拒绝 · 脚本抛出异常' },
      { time: '2026-11-27 11:42:27', req: 'REQ-20261127-85988', product: { name: '网易严选', code: 'YD2048112' }, sdk: 'Android 4.37.1', link: '新链路', algo: 'ALG-2', script: 'PS-1005', code: 'SCRIPT_NOT_SUPPORTED', stage: '参数校验', ip: '106.38.**.52', result: '拒绝 · 未进入解密' },
      { time: '2026-11-27 11:18:03', req: 'REQ-20261127-85601', product: { name: '藏宝阁', code: 'YD5590217' }, sdk: 'HarmonyOS 4.37.1', link: '新链路', algo: 'ALG-2', script: 'PS-1003', code: 'CONVERT_FAILED', stage: '转换', ip: '111.13.**.98', result: '拒绝 · 资源超限 CPU' },
      { time: '2026-11-27 10:56:41', req: 'REQ-20261127-85214', product: { name: '有道词典', code: 'YD7783210' }, sdk: 'iOS 4.35.2', link: '新链路', algo: 'ALG-1', script: 'PS-1001', code: 'PAYLOAD_FORMAT_ERROR', stage: '转换后校验', ip: '42.99.**.6', result: '拒绝 · 超出字节上限' },
      { time: '2026-11-27 10:32:17', req: 'REQ-20261127-84770', product: { name: '网易新闻', code: 'YD1130056' }, sdk: 'Android 4.37.1', link: '新链路', algo: 'ALG-1', script: 'PS-1002', code: 'CRYPTO_TIMEOUT', stage: '解密 / 加密', ip: '58.16.**.120', result: '拒绝 · 耗时超阈值' }
    ]
  },
  codeMap: {
    LINK_MODE_UNKNOWN: '链路标识不可识别', ALGO_ID_MISSING: '算法编号缺失', SCRIPT_ID_MISSING: '脚本编号缺失',
    ALGO_NOT_SUPPORTED: '不支持的算法编号', SCRIPT_NOT_SUPPORTED: '不支持的脚本编号',
    BODY_TOO_LARGE: '报文超出字节上限', SESSION_KEY_DECRYPT_FAILED: '会话密钥解密失败',
    BODY_DECRYPT_FAILED: '正文解密失败', CONVERT_FAILED: '报文转换失败',
    PAYLOAD_FORMAT_ERROR: '报文格式错误', PB_DESERIALIZE_FAILED: '反序列化失败',
    ALGO_IMPL_ERROR: '算法实现异常', CRYPTO_TIMEOUT: '加解密超时', RESOURCE_EXCEEDED: '资源超限',
    UPSTREAM_UNAVAILABLE: '下游服务不可用', UPSTREAM_TIMEOUT: '下游服务超时',
    OFFLINE_FLAG_MISSING: '离线 Token 标识缺失', EXCEPTION_STORE_FAILED: '异常入库失败'
  }
};


/* 异常日志「请求全文」：按行内字段还原服务端收到的完整请求，便于逐项核对上报参数。
   演示数据将报文内容展开为可读 JSON；请求头按链路规则生成，缺失 / 异常项与错误码呼应。 */
(function buildEventRequests() {
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const SCENES = ['login', 'register', 'payment', 'anti_spam', 'account'];
  function hash(seed, i) {
    let h = (seed ^ Math.imul(i + 1, 2654435761)) >>> 0;
    h ^= h >>> 16; h = Math.imul(h, 2246822519) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 3266489917) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }
  function fakeB64(seed, len) {
    let out = '';
    for (let i = 0; i < len; i++) out += B64[hash(seed, i) % 64];
    return out;
  }
  function fakeHex(seed, len) {
    let out = '';
    for (let i = 0; i < len; i++) out += (hash(seed, i + 97) % 16).toString(16);
    return out;
  }
  MOCK.events.rows.forEach((r, i) => {
    const isNew = r.link === '新链路';
    const seed = parseInt(r.req.slice(-6), 10) || 1;
    const path = i % 4 === 3 ? '/v4/risk/v1/sdk-check' : '/v4/risk/v1/up';
    const bodyObj = {
      requestId: r.req,
      productCode: r.product.code,
      productName: r.product.name,
      sdkVersion: r.sdk,
      linkMode: r.code === 'LINK_MODE_UNKNOWN' ? 'abc' : (isNew ? '2' : '1'),
      algoId: isNew && r.algo !== '—' ? r.algo : null,
      scriptId: isNew && r.script && r.script !== '—' ? r.script : null,
      eventTime: r.time.replace(' ', 'T') + '+08:00',
      bizScene: SCENES[i % SCENES.length],
      payload: fakeB64(seed, 168 + (i % 4) * 56),
      sign: fakeHex(seed, 32)
    };
    const body = JSON.stringify(bodyObj, null, 2);
    const headers = [
      'Host: irisk.yidun.netease.com',
      'User-Agent: ' + r.sdk,
      'X-Link-Mode: ' + bodyObj.linkMode
    ];
    if (isNew && r.algo !== '—') headers.push('X-Crypto-Algo: ' + r.algo);
    if (isNew && r.script && r.script !== '—') headers.push('X-Payload-Script: ' + r.script);
    headers.push('X-SDK-Version: ' + r.sdk, 'X-Request-Id: ' + r.req,
      'Content-Type: application/json', 'Content-Length: ' + new Blob([body]).size,
      'Accept: application/json');
    r.request = 'POST ' + path + ' HTTP/1.1\n' + headers.join('\n') + '\n\n' + body;
  });
})();

/* 封装方法「可用性测试」：为每个脚本生成一份可粘贴的完整测试报文（请求行 + 请求头 + 报文内容）。
   测试时由页面读取输入内容，不再使用服务端写死的固定样例。
   PS-1006 的脚本本身存在缺陷：即使报文合法，还原结果仍缺少 pb magic number。 */
(function buildScriptSamples() {
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function hash(seed, i) {
    let h = (seed ^ Math.imul(i + 1, 2654435761)) >>> 0;
    h ^= h >>> 16; h = Math.imul(h, 2246822519) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 3266489917) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }
  function fakeB64(seed, len) {
    let out = '';
    for (let i = 0; i < len; i++) out += B64[hash(seed, i) % 64];
    return out;
  }
  function fakeHex(seed, len) {
    let out = '';
    for (let i = 0; i < len; i++) out += (hash(seed, i + 97) % 16).toString(16);
    return out;
  }
  const META = {
    'PS-1001': { product: '云音乐', code: 'YD3919393', sdk: 'Android/5.8.2', ua: 'AndroidSDK/5.8.2', algo: 'ALG-1', scene: 'login' },
    'PS-1002': { product: '云音乐', code: 'YD3919393', sdk: 'iOS/5.7.0',    ua: 'iOSSDK/5.7.0',    algo: 'ALG-1', scene: 'register' },
    'PS-1003': { product: '易盾',   code: 'YD1000001', sdk: 'HarmonyOS/1.4.0', ua: 'HarmonySDK/1.4.0', algo: 'ALG-2', scene: 'anti_spam' },
    'PS-1004': { product: '云信',   code: 'YD2024001', sdk: 'Windows/2.3.1',  ua: 'WinSDK/2.3.1',    algo: 'ALG-2', scene: 'payment' },
    'PS-1005': { product: '云音乐', code: 'YD3919393', sdk: 'MiniApp/3.1.4', ua: 'MiniAppSDK/3.1.4', algo: 'ALG-1', scene: 'account' },
    'PS-1006': { product: '云音乐', code: 'YD3919393', sdk: 'Android/5.9.0',  ua: 'AndroidSDK/5.9.0', algo: 'ALG-3', scene: 'login' }
  };
  MOCK.scripts.forEach((s, i) => {
    const m = META[s.id] || META['PS-1001'];
    const seed = 9001 + i * 137;
    const bodyObj = {
      requestId: `req-20261127-${String(1001 + i)}`,
      productCode: m.code,
      productName: m.product,
      sdkVersion: m.sdk,
      linkMode: '2',
      algoId: m.algo,
      scriptId: s.id,
      eventTime: '2026-11-27T14:32:08+08:00',
      bizScene: m.scene,
      payload: fakeB64(seed, 240 + (i % 3) * 64),
      sign: fakeHex(seed, 32)
    };
    const body = JSON.stringify(bodyObj, null, 2);
    const headers = [
      'Host: irisk.yidun.netease.com',
      'User-Agent: ' + m.ua,
      'X-Link-Mode: 2',
      'X-Crypto-Algo: ' + m.algo,
      'X-Payload-Script: ' + s.id,
      'X-SDK-Version: ' + m.sdk,
      'X-Request-Id: ' + bodyObj.requestId,
      'Content-Type: application/json',
      'Content-Length: ' + new Blob([body]).size,
      'Accept: application/json'
    ];
    s.sampleRequest = 'POST /v4/risk/v1/up HTTP/1.1\n' + headers.join('\n') + '\n\n' + body;
  });
  MOCK.scripts.find(s => s.id === 'PS-1006').test.intrinsicFail =
    '脚本还原异常：输出缺少 pb magic number，无法反序列化为统一 pb';
})();
