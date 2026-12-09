# Xboard 用户端

根据 Google Stitch 项目 `10750065854461581348` 在 2026-12-07 导出的 Material 3 代码实现，包含桌面端与移动端。

## 开发

使用 Node.js 22.12+ 和 pnpm，先启动项目根目录的 `compose.local.yaml`。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

开发服务器默认使用 `http://127.0.0.1:17003`，API 代理至本地 Docker 服务的 `17001` 端口，支持热更新。

```sh
pnpm build
```

构建结果写入 `../assets/stitch`，本地 Docker 挂载目录后可直接访问 `http://127.0.0.1:17001`。

当前机器的默认 Node 来自签名的 ChatGPT 应用，构建时需要使用已安装的独立 Node 运行时。

```sh
PATH="/Users/jeese.ji/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" pnpm build
```

## 文件结构

- `src/App.vue` 包含桌面侧栏、移动导航、账户菜单及公告。
- `src/pages` 包含认证、概览、套餐结算、订单、节点、邀请与支持、设置。
- `src/components` 包含公共图标、弹窗、空状态、订单列表及人机验证。
- `src/api.js` 管理认证、API 请求、账户状态与显示格式。
- `src/style.css` 包含 Stitch 视觉变量及响应式布局。
- `../dashboard.blade.php` 是 Laravel 用户端入口。

页面使用真实 `/api/v1` 接口。设计稿中的演示状态切换由实际订阅状态驱动。节点延迟、在线设备数等未由现有 API 提供的指标，以实际可用字段呈现。支付方式、套餐、节点和文档由后台配置。
