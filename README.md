# 智能风控 · 服务配置管理（协议管理）原型 v2

> 高保真演示原型，`file://` 双击 `index.html` 即可打开，无需安装任何依赖。
> 方案 A（配置驱动、按页面拆文件）；深度 L3（列表 → 抽屉 → 完整详情页 三级层级）。

## 目录结构

```
yidun-protocol-console-v2/
├─ index.html              入口：封装方法列表
├─ app.config.js           全站配置：产品名、用户、导航菜单、通知
├─ views/
│  ├─ algorithms.html      加解密算法列表
│  ├─ events.html          异常日志列表
│  ├─ script.html          封装方法完整详情页
│  ├─ event.html           异常日志完整详情页
│  └─ algorithm.html       加解密算法完整详情页
├─ scripts/
│  ├─ content.js           ★ 所有页面内容（列表、抽屉、详情、测试工具）
│  ├─ core/shell.js        框架：顶栏 / 侧边导航 / 面包屑 / 全局搜索
│  ├─ core/ui.js           框架：抽屉、弹窗、Toast、Tooltip
│  └─ lib/charts.js        框架：折线 / 环图 / 条形 / 迷你趋势
├─ mock/data.js            ★ 演示数据（脚本、算法、异常日志、趋势）
├─ assets/styles/
│  ├─ business.css         ★ 业务补充样式（测试工具、详情页等）
│  └─ tokens/base/layout/components.css   框架样式
└─ README.md
```

## 改需求时改哪里

| 要改的内容 | 改这个文件 |
|---|---|
| 产品名、登录用户、左侧菜单、通知 | `app.config.js` |
| 列表 / 抽屉 / 详情页的字段、文案、按钮 | `scripts/content.js` |
| 演示数据（新增脚本、算法、异常记录） | `mock/data.js` |
| 业务专属样式 | `assets/styles/business.css` |
| 框架通用样式 / 组件 | `assets/styles/*.css`（尽量不动） |
| 框架行为（导航、抽屉、图表） | `scripts/core/*`、`scripts/lib/*`（尽量不动） |

## 页面与层级

- **封装方法**：KPI + 筛选 + 列表 → 行抽屉（查看/测试/停用）→ 「打开完整详情」进入 `script.html`
  - 「测试」弹窗支持手动输入完整报文，执行后展示 **测试前 / 测试后** 报文对比与结果
- **加解密算法**：列表 → 抽屉 → `algorithm.html`（含近 7 日趋势、关联脚本）
- **异常日志**：KPI + 链路分布 / 错误码分布 + 筛选 + 列表 → 抽屉 → `event.html`（含请求全文，可一键复制）

从列表进入详情再返回时，筛选条件会自动恢复（基于 sessionStorage）。
