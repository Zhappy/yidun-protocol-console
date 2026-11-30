/* 框架配置层：产品信息 / 用户 / 菜单 / 通知。改这里即可换一套产品，不动框架代码。 */
window.APP = {
  storageKey: 'yidun.protocol.v2',
  product: {
    name: '智能风控 · 服务配置管理',
    short: 'YIDUN',
    tagline: 'RISK CONFIG CENTER',
    env: '生产环境'
  },
  user: {
    name: '郑英乐',
    role: '风控运营',
    email: 'zhengyingle@corp.netease.com',
    org: '易盾 · 智能风控'
  },
  /* 顶栏模块切换（不需要时给空数组） */
  modules: [],
  /* 左侧菜单：groups 可折叠；item.badge 可选；hidden:true 的项不在菜单显示但路由可达 */
  nav: [
    { title: '协议管理', open: true, items: [
      { page: 'scripts',       label: '封装方法',   icon: 'code',    href: 'index.html',           badge: '6' },
      { page: 'algorithms',    label: '加解密算法', icon: 'shield',  href: 'views/algorithms.html' },
      { page: 'events',        label: '异常日志',   icon: 'warning', href: 'views/events.html',    badge: '12' },
      { page: 'script-detail', label: '脚本详情',   icon: 'file',    href: 'views/script.html',    hidden: true },
      { page: 'event-detail',  label: '异常明细',   icon: 'file',    href: 'views/event.html',     hidden: true },
      { page: 'algorithm-detail', label: '算法详情',  icon: 'file',    href: 'views/algorithm.html', hidden: true }
    ]}
  ],
  notifications: [
    { type: 'warning', unread: true,  title: '脚本可用性测试未通过', desc: 'PS-1006「海外上报报文」还原结果非 pb 格式，已禁止启用', time: '8 分钟前' },
    { type: 'info',    unread: true,  title: '新链路占比持续上升', desc: '今日新链路请求占比 38.6%，较上周提升 6.2%', time: '42 分钟前' },
    { type: 'error',   unread: false, title: '算法 ALG-3 已停用', desc: '停用期间该编号请求将返回「不支持的算法编号」', time: '昨天 18:20' }
  ]
};
