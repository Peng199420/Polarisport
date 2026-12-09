# Stitch UI 核对记录

检查日期为 2026-12-07。

## 视觉依据

Stitch 项目 `10750065854461581348` 的本次最新导出采用 Google Wallet / Material 3 设计。

原始 ZIP 位于 `/Users/jeese.ji/Downloads/stitch_xboard_saas_portal_redesign.zip`。

本地设计代码位于 `../../work/stitch-latest/stitch_xboard_saas_portal_redesign/`，采用 `xboard_1440_1024_1` 至 `_6` 及 `xboard_390_844_1` 至 `_6` 页面。

原始导出中的认证页和概览页存在 `hidden` 被 `flex` 样式覆盖的问题。用于截图的本地设计副本增加了 `[hidden] { display: none !important; }`，使其呈现选中的单一状态。原始 ZIP 保留。

实现运行于本地 Docker 的 `http://127.0.0.1:17001`，Vue 源码位于 `theme/Xboard/frontend/src`。

## 截图与比较

截图文件位于 `../../work/ui-qa/`。比较图均将设计截图置于左侧、实现截图置于右侧，同图检查。

桌面比较采用 1440 × 1024 CSS 像素，原图为 1440 × 1024 像素，截图密度为 1。手机比较采用 390 × 844 CSS 像素，原图为 390 × 844 像素，截图密度为 1。比较图顶部增加 32 像素标题区域，未缩放页面内容。

| 页面 | 设计截图 | 实现截图 | 同图比较 |
| --- | --- | --- | --- |
| 桌面认证 | `source-auth-desktop-v2.jpg` | `implementation-auth-desktop-v2.jpg` | `comparison-auth-desktop-v2.jpg` |
| 桌面概览 | `source-dashboard-desktop-v2.jpg` | `implementation-dashboard-desktop-v2.jpg` | `comparison-dashboard-desktop-v2.jpg` |
| 桌面套餐 | `source-plans-desktop-v2.jpg` | `implementation-plans-desktop-final.jpg` | `comparison-plans-desktop-final.jpg` |
| 桌面节点 | `source-nodes-desktop-final.jpg` | `implementation-nodes-desktop-final.jpg` | `comparison-nodes-desktop-final.jpg` |
| 桌面邀请与支持 | `source-support-desktop-final.jpg` | `implementation-support-desktop-final.jpg` | `comparison-support-desktop-final.jpg` |
| 桌面设置 | `source-settings-desktop-v2.jpg` | `implementation-settings-desktop-v2.jpg` | `comparison-settings-desktop-v2.jpg` |
| 手机认证 | `source-auth-mobile-normalized.jpg` | `implementation-auth-mobile-final.jpg` | `comparison-auth-mobile-final.jpg` |
| 手机套餐 | `source-plans-mobile-final.jpg` | `implementation-plans-mobile-final.jpg` | `comparison-plans-mobile-final.jpg` |
| 手机节点 | `source-nodes-mobile-final.jpg` | `implementation-nodes-mobile-final.jpg` | `comparison-nodes-mobile-final.jpg` |
| 手机邀请与支持 | `source-support-mobile-final.jpg` | `implementation-support-mobile-final.jpg` | `comparison-support-mobile-final.jpg` |
| 手机设置 | `source-settings-mobile.jpg` | `implementation-settings-mobile-final.jpg` | `comparison-settings-mobile-final.jpg` |

手机概览补充证据为 `comparison-dashboard-mobile-v2.jpg`，包含订阅信息与节点列表。

局部比较证据为 `focus-auth-form.jpg`、`focus-plan-card.jpg`、`focus-mobile-profile.jpg`，覆盖表单、价格字号、选中状态、身份信息、通知选项和危险操作区域。

最初的桌面参考图为 1280 × 720，与实现的 1440 × 1024 尺寸不同，已改用同尺寸的 `v2` 截图。最初手机认证参考图为 404 × 794，已重新捕获为 `source-auth-mobile-normalized.jpg`。这些旧尺寸截图仅保留排查历史。

## 已修复问题

| 优先级 | 问题与证据 | 修复 | 复查依据 |
| --- | --- | --- | --- |
| P1 | 空列表错误地渲染了默认内容插槽，出现空表头及重复空状态 | 空状态操作改用具名 `action` 插槽 | 空数据管理员页面复查 |
| P2 | 手机设置身份卡片变为两行大块，危险操作区域高度明显增加 | 恢复紧凑横向身份卡、16 像素内边距和紧凑通知行 | `comparison-settings-mobile.jpg` → `comparison-settings-mobile-v2.jpg` → `comparison-settings-mobile-final.jpg` |
| P2 | 节点的数字字符串时间戳显示为 Invalid Date | 日期格式化兼容秒、毫秒、数字字符串及 ISO 时间 | `implementation-nodes-desktop-v2.jpg` → `implementation-nodes-desktop-final.jpg` |
| P2 | 套餐结算区域和近期订单行过高，手机端表格需要横向滚动 | 紧凑结算布局、桌面订单摘要、独立手机订单列表，手机选择套餐后显示结算 | `comparison-plans-desktop-v2.jpg` → `comparison-plans-desktop-final.jpg`，`implementation-checkout-mobile-final.jpg` |
| P2 | 手机当前套餐的主操作颜色与原稿不同 | 手机选中套餐操作使用主蓝色 | `comparison-plans-mobile-final.jpg` |
| P1 | 平板侧栏隐藏文字后，图标链接缺少可访问名称 | 导航链接增加 `aria-label` 和 `title` | 768 像素视口下可按名称定位全部导航链接，`implementation-tablet-accessible-final.jpg` |
| P2 | 手机邀请卡片中的链接、明细和提现操作使工单与文档过度下移 | 默认保留复制和划转，次要操作放入展开区域，文档搜索按需展开 | `comparison-support-mobile-before-compact.jpg` → `comparison-support-mobile-final.jpg` |

第一轮存在以上问题时核对结果为 blocked。修复后重新构建、刷新页面并捕获复查图，最终无待处理的 P0、P1、P2 问题。

## 必查视觉项

- 字体采用设计使用的 Plus Jakarta Sans、JetBrains Mono 和系统中文回退，字体文件本地提供。标题、表单、数字层级及换行已检查。字间距统一为 0。
- 布局采用浅蓝灰背景、白色工作区、240 像素桌面侧栏、胶囊导航及手机底部导航。检查了页面边距、网格比例、卡片内边距、分隔线、16/24 像素圆角。
- 颜色使用原稿的 `#F0F4F9`、`#FFFFFF`、`#F8FAFD`、`#0B57D0`、`#D3E3FD`、`#C2E7FF` 和语义状态色。已检查选中、错误、禁用及警告状态。
- Logo 直接沿用导出代码中的矢量资产，图标使用 Material Symbols 字体。二维码由真实订阅 URL 生成，未以装饰图片替代功能。页面无需新增摄影或插画资产。
- 页面文案采用设计稿及现有业务字段，动态金额、日期、套餐、节点、订单、工单和文档均来自本地后端。

## 实际业务适配

- 设计稿中的订阅演示状态切换由实际订阅状态驱动。有效、到期、空数据及加载失败通过实际接口结果呈现。
- 现有节点接口提供在线状态、协议、倍率、标签及检查时间。界面显示这些字段，保留刷新和筛选。延迟、负载和在线设备数缺少后端数据。
- 本地测试账户与设计稿示例账户的余额、到期日、订单数量、节点数量及名称可能不同，比较时按动态内容处理。
- 保留原用户端的账单、会话、佣金提现、流量明细等入口。相应的额外操作会增加部分区域高度，使用同一套 Material 3 视觉样式。
- 套餐卡显示所选付费周期对应的月均价格，结算显示真实周期总价。手机端展示全部在售套餐，因此数量可能多于原稿示例。
- 认证语言显示当前简体中文。邮箱、验证码及服务条款字段按现有站点配置和 API 能力显示。
- 移动认证页使用实际可视区域高度，避免原稿固定 884 像素最小高度在较矮设备上产生多余滚动。

## 功能与响应式验证

- 已通过真实 API 验证注册、登录、密码修改、旧密码拒绝、订阅密钥重置、会话列表和流量接口。
- 已验证套餐价格单位、年/月切换、优惠码错误、订单创建、重复未支付订单拦截、取消订单、余额支付及开通订阅。
- 已验证邀请链接生成、佣金划转、工单创建、读取、回复，以及文档列表和内容。
- 浏览器已检查导航、认证错误、密码显示开关、通知弹窗、新建工单、工单详情、文档详情、订阅二维码、设置弹窗、手机结算入口。
- 检查了焦点样式、表单标签、弹窗 Escape 关闭与 Tab 焦点限制、图标按钮名称、减少动画设置及移动导航点击区域。
- 768 像素平板和 320 像素窄屏的 `documentElement.scrollWidth` 均等于视口宽度。补充截图为 `implementation-plans-tablet.jpg`、`implementation-plans-320.jpg`。
- 浏览器控制台未发现未处理的 JavaScript 错误。错误密码和无效优惠码会产生预期的失败请求和对应界面提示。
- `pnpm build` 成功。Vite 开发入口、模块和 API 代理均返回 HTTP 200。
- 临时测试账户、套餐、节点、订单、工单、邀请码和文章已清理。原本地管理员的真实数据空状态已复查。

## 验证边界

本地未配置外部支付通道及真实邮件投递。外部支付跳转、支付回调、邮箱收信与外部人机验证服务的完整流程仍需使用相应服务配置验证。

## 后续细节

P3 细节包括部分表单标签的轻微字号差异、真实长订单号的省略展示，以及功能补充引起的局部高度变化。操作和内容保持可访问。

## 实施清单

- [x] 覆盖原用户端路由和桌面、手机布局。
- [x] 接入真实业务 API。
- [x] 完成构建、页面刷新、同尺寸视觉比较和局部比较。
- [x] 修复核对中的 P1、P2 问题并重新验证。
- [x] 清理测试数据并保留本地可运行版本。

final result: passed

---

# 管理后台首轮设计核对

检查日期为 2026-12-07。本轮按管理员工作台界面推进，已生成三张 Stitch 设计稿并完成本地首轮主题适配。

## 设计与截图

原始导出位于 `/Users/jeese.ji/Downloads/stitch_xboard_saas_portal_redesign (2).zip`，设计代码已整理为 `resources/design/admin/overview.html`、`users.html`、`nodes.html`。

实现入口为 `resources/views/admin.blade.php`，主题源码位于 `public/assets/admin-material/`，运行地址为 `http://127.0.0.1:17001/96ad4290`。

截图位于 `../../work/admin-ui-qa/`。桌面设计和实现均为 1440 × 1024 CSS 像素，截图均为 1440 × 1024 像素，密度为 1。比较图将设计放在左侧、实现放在右侧，并增加 32 像素标注区域。

| 页面 | 设计截图 | 实现截图 | 同图比较 |
| --- | --- | --- | --- |
| 运营概览 | `source-dashboard.jpg` | `implementation-dashboard-desktop-final.jpg` | `comparison-dashboard-desktop.jpg` |
| 用户管理 | `source-users.jpg` | `implementation-users-desktop-final.jpg` | `comparison-users-desktop.jpg` |
| 节点管理 | `source-nodes.jpg` | `implementation-nodes-desktop-final.jpg` | `comparison-nodes-desktop.jpg` |

局部比较为 `comparison-table-focus.jpg`，用于检查标题、表格、搜索框和文字层级。

响应式补充截图包括 `implementation-dashboard-mobile-final.jpg`、`implementation-dashboard-320.jpg`、`implementation-users-mobile-first.jpg`、`implementation-node-form-mobile.jpg`、`implementation-nodes-tablet-final.jpg`。分别覆盖 390 × 844、320 × 740 和 768 × 1024 CSS 像素。

设计稿包含示例收入、四位用户和四个节点。实际本地库有一位管理员，节点与业务统计主要为空，因此数据行数、金额与队列状态存在业务状态差异。全页比较用于识别结构差异，字体、颜色、圆角和控件通过局部比较复查。

## 已修复的首轮问题

| 优先级 | 初始观察 | 修复与复查 |
| --- | --- | --- |
| P2 | 导航分组默认全部展开，用户和工单入口下移 | 初始化时折叠其他分组，跳转时展开对应分组。使用全局搜索从节点跳转套餐、再跳转用户，检查路由标记和导航状态 |
| P2 | 只监听 hashchange 时，React Router 的内部跳转未同步主题路由标记 | 观察路由提交产生的 DOM 更新，按稳定分组图标匹配模块。已验证跨模块跳转与手动折叠 |
| P2 | 概览趋势图占据过多高度，队列状态下移 | 缩短图表区域，桌面采用趋势与队列并排。证据为 `implementation-dashboard-first.jpg` 与最终概览截图 |
| P2 | 平板分页区域的计数与“每页显示”逐字换行 | 平板侧栏收窄，分页摘要独立一行，控件分组允许整体换行。证据为 `implementation-nodes-tablet-first.jpg` 与 `implementation-nodes-tablet-final.jpg` |
| P2 | 390 像素概览中的标题和日期受到筛选按钮挤压 | 标题与日期占满一行，筛选控件放到下一行。最终标题宽度为 284 像素，证据为手机概览最终截图 |

## 待继续的完整移植工作

- [P2] 用户和节点管理仍采用现有发布版的表格列、工具栏及编辑流程。设计稿中的协议胶囊、筛选条布局、主操作位置与精简信息层级需要逐页实现。证据为用户、节点全页比较。
- [P2] 概览标题位置、趋势摘要和排行密度仍与设计稿不同。完整结构重构需要将当前管理页面组件改为可维护源码。证据为概览全页比较。
- [P2] 现有排行组件在空数据时持续呈现“加载中”。需要提供明确的加载、空列表和失败状态，并按接口返回结果切换。
- [P2] 本地 `ENABLE_HORIZON=false`、队列驱动为 `sync`，当前界面将 Horizon 未运行统一显示为“异常”。需要分开表达同步任务处理模式与 Horizon 服务状态。

## 五项视觉检查

- 字体使用本地 Plus Jakarta Sans、JetBrains Mono 与系统中文回退。检查了 24 像素标题、13 像素表格、数字排版、手机换行与字间距。
- 布局已应用白色工作区、16/24 像素圆角和紧凑指标网格。平板分页与手机筛选栏问题已修复，完整页面信息结构有上述待实现项。
- 颜色应用 `#F0F4F9`、`#FFFFFF`、`#F8FAFD`、`#0B57D0` 和 `#C2E7FF`。检查了浅色和深色切换、导航选中态、输入焦点、禁用与警告状态。
- Logo 使用 Stitch 原始 SVG 资产，图标沿用管理应用现有的 Tabler、Lucide 与 Radix 资产。页面使用本地字体。
- 实际界面继续显示现有业务字段。设计稿中的待处理佣金金额和本地接口的待处理订单数量存在口径差异，逐页重构时需明确指标名称与单位。

## 验证记录

- Docker Desktop 和 `xboard-local` 已启动，用户端与管理入口返回 HTTP 200。
- 已检查登录、用户搜索、高级筛选、用户编辑抽屉、节点创建表单、VLess 协议切换、取消、Escape、全局搜索、导航折叠和跨模块路由同步。
- 检查了 1440、768、390 和 320 像素宽度。390、320 与 768 像素视口的文档滚动宽度均等于视口宽度。
- 浏览器控制台未发现错误或警告。主题脚本语法检查、CSS 解析与 Blade PHP 语法检查通过。
- 本轮检查使用已有数据和未提交的表单，业务写入、付款、权限修改与真实节点连通性仍需在后续业务改造中验证。

## 后续实施清单

- [x] 恢复本地 Docker 服务并检查后台入口。
- [x] 生成并导出运营概览、用户管理和节点管理设计稿。
- [x] 接入可编辑主题并修复首轮响应式与路由同步问题。
- [x] 整理源码位置、接口分组、设计文件和比较截图。
- [ ] 完成上述逐页组件结构重构。
- [ ] 修正空排行与同步队列状态提示，再进行完整后台视觉验收。

管理后台完整设计移植的验收仍有上述待处理项。

final result: blocked
