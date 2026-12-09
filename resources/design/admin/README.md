# Xboard 管理后台设计

本轮将“后端设计”理解为管理员工作台的界面设计，沿用用户端已经确认的 Google Wallet / Material 3 风格。

## 本地入口

管理后台位于 `http://127.0.0.1:17001/96ad4290`，由 `xboard-local` 容器提供。

从项目根目录启动服务。

```sh
open -a Docker
docker compose -f compose.local.yaml up -d
```

## 设计文件

Stitch 项目为 `10750065854461581348`，三张管理员页面于 2026-12-07 生成并导出。

| 文件 | 内容 |
| --- | --- |
| `overview.html` | 八项运营指标、收入趋势、队列状态和流量排行 |
| `users.html` | 用户检索、套餐与状态筛选、用户列表和编辑抽屉 |
| `nodes.html` | 协议与状态筛选、节点列表和配置抽屉 |

HTML 文件可独立打开，包含设计演示数据和交互。设计预览使用 Tailwind CDN 和 Google Fonts。

## 当前实现

本轮交付管理员后台的首轮主题适配。可编辑文件位于 `public/assets/admin-material/`。

| 文件 | 职责 |
| --- | --- |
| `style.css` | Material 3 色彩、字体、导航、工作区、表格、表单、弹窗和响应式布局 |
| `theme.js` | 路由样式标记、初始导航分组折叠、路由跳转后展开对应分组 |
| `logo.svg` | Stitch 导出的 Xboard 标识 |
| `fonts/` | 本地字体和字体许可证 |

Laravel 入口为 `resources/views/admin.blade.php`。页面先加载 `public/assets/admin/manifest.json` 声明的 React 应用，再加载主题文件。主题地址使用文件修改时间作为缓存版本。

现有 React 管理前端以发布产物保存在 `public/assets/admin/`。主题适配依赖该版本的导航 DOM、Tailwind 类名和 Radix 属性，升级管理前端后应复查选择器。

更新样式和脚本后刷新后台即可查看。修改 Blade 模板后可清理视图缓存并重载 Octane。

```sh
docker exec xboard-local php artisan view:clear
docker exec xboard-local php artisan octane:reload
```

## 页面与接口

| 模块 | 页面路由 | 接口前缀 |
| --- | --- | --- |
| 运营概览 | `#/` | `/api/v2/{secure_path}/stat` 和 `/system` |
| 用户与工单 | `#/user/manage`、`#/user/ticket` | `/user`、`/ticket` |
| 节点与服务器 | `#/server/manage`、`#/server/machine` | `/server/manage`、`/server/machine` |
| 权限组与路由 | `#/server/group`、`#/server/route` | `/server/group`、`/server/route` |
| 套餐与订单 | `#/finance/plan`、`#/finance/order` | `/plan`、`/order` |
| 优惠券与礼品卡 | `#/finance/coupon`、`#/finance/gift-card` | `/coupon`、`/gift-card` |
| 系统与内容 | `#/config/*` | `/config`、`/notice`、`/knowledge`、`/payment`、`/theme` |

管理接口由 `app/Http/Routes/V2/AdminRoute.php` 注册，经过 `admin` 和 `log` 中间件。控制器位于 `app/Http/Controllers/V2/Admin/`，模型与业务服务分别位于 `app/Models/` 和 `app/Services/`。

## 后续逐页细化

三张设计稿为后台结构重构提供依据。当前实际界面继续呈现现有管理员字段、操作、搜索和筛选，适配了整体视觉、导航密度、概览排版与手机和平板布局。

本地数据主要为空。现有排行组件在空数据时持续显示“加载中”，收入趋势为空。该空状态需要在后续管理前端源代码重构中修正。

本地 Compose 使用 `ENABLE_HORIZON=false`，队列连接为 `sync`。现有概览将 Horizon 未运行显示为“异常”，后续应区分同步队列与 Horizon 服务状态。

本轮已检查页面读取、搜索、筛选、编辑窗口、协议切换、导航和响应式布局。新增、删除、付款、权限修改和真实节点连通性仍需在对应业务改造时验证。
