# Stellora

Stellora - Halo 插件：移动应用 [Stellora](https://stellora.onoe.cn) 的后台数据管理面板。

插件通过 [Stellora REST API](https://stellora.onoe.cn/api.html) 读写 App 同步到云端的数据，并在 Halo 控制台中提供统一的管理界面。

## 功能

- **概览**：连接状态检查、月度小票、心情年历、近期待办 / 续费 / 临期物品；并提供可添加到控制台仪表盘的小部件。
- **瞬间**：按月份、标签、关键字浏览，查看详情、追记、编辑（含图片上传）与删除。
- **待办**：按状态与时间筛选，新建、编辑（优先级分普通 / 重要 / 紧急，编辑时可改分类）、完成、删除。
- **习惯**：今日进度、打卡、打卡记录与撤销、编辑与删除。
- **账本**：支出记录（月度汇总与分类占比）、订阅（续费提醒）。
- **回顾**：纪念日、每日问答、时间胶囊。
- **课表**：周视图 / 列表视图、单双周筛选、作息表查看。
- **物品**：只读查看库存、分类筛选与临期提醒。

## 前置要求

- Halo >= 2.27.0
- Stellora **Pro 会员**：在 App「我的 → MCP 接入」中获取 API 密钥（REST 接口仅对 Pro 开放）。

## 使用

1. 在 Halo 控制台安装本插件并启用。
2. 打开插件设置，填写「Stellora API 密钥」并保存。密钥以 Halo `Secret` 的形式保存在服务端，不会下发到浏览器。
3. 在左侧菜单的「Stellora」分组中使用各项功能。

## 数据同步说明

- 读取到的是 App **最近一次同步到云端**的快照。
- 在 Halo 中提交的新增、修改、删除会进入 Stellora 同步队列（`queued: true`），**App 完成同步后才真正生效**；删除操作除外，它会立即生效。
- Stellora 的库存写入接口仍在开发中，因此「物品」页面为只读。
- 读取接口限制 600 次 / 10 分钟，写入接口限制 300 次 / 10 分钟，触发限流时插件会把等待时间提示给操作者。

## 权限

插件接口默认仅超级管理员可以访问。API 密钥拥有账号内的全部读写权限，请勿将插件权限下放给不受信任的用户。

## 开发环境

- Java 21+
- Node.js >= 22.12.0
- pnpm

前端样式使用 Tailwind CSS 4（`ui/src/styles/tailwind.css`）。Halo 控制台不会替插件编译样式，因此插件自带 Tailwind，并在这个文件中定义与 Stellora App 一致的设计变量。

界面结构集中在 `ui/src/styles/ui.css`：

- 设计变量：中性灰底 `--ui-bg`、白色卡片 `--ui-surface`、分隔线 `--ui-line`、三级文字 `--ui-ink / --ui-text / --ui-muted`、强调色 `--ui-accent`、圆角 `--ui-radius`。
- 结构类：`.ui-page`（页面容器）、`.ui-card`（卡片）、`.ui-toolbar`（工具栏）、`.ui-subhd`（卡片内分组标题）、`.ui-row`（列表行）、`.ui-seg`（分段控件）、`.ui-chip`（胶囊标签）、`.ui-check`（勾选框）、`.ui-bar`（细进度条）、`.ui-metric__value`（数值排版）。
- 颜色只来自变量或控制台注入的 `--colors-secondary`，不写死品牌色，换主题时界面自动跟随。

```bash
# 启动本地 Halo（需要 Docker）并在其中装载插件
./gradlew haloServer

# 单独开发前端
cd ui
pnpm install
pnpm dev
```

### 本地预览（没有 Halo 实例时）

`ui/vite.preview.config.ts` 用假数据渲染真实页面，不需要 Halo 实例即可核对视觉效果：

```bash
cd ui
pnpm preview                       # http://localhost:5273/preview/index.html?page=overview
node preview/shot.mjs todos habits # 用本机 Edge 无头截图到 .preview/
node preview/modal-shot.mjs todos 新建待办   # 截取弹窗
```

可用的 `page` 参数：`overview`、`moments`、`todos`、`habits`、`ledger`、`memories`、`schedule`、`inventory`。
截图脚本支持 `page|页签` 形式（例如 `memories|每日一问`），也支持加查询参数：

```bash
node preview/shot.mjs "overview&empty=1"   # 所有接口返回空数据，检查空状态
node preview/shot.mjs "overview&sparse=1"  # 只返回一两条数据，检查「数据很少」时的排版
```

预览与截图脚本都不参与插件打包。

> 预览环境用 `preview/stubs/` 下的替身模拟了控制台全局组件（`SearchInput`、`FilterDropdown`、`WidgetCard`、`FormKit`）与接口数据，因此弹窗里的表单只是近似排版，最终外观以真实控制台为准。

## 构建与检查

```bash
./gradlew spotlessApply build   # 格式化 + 后端测试 + 前端检查 + 打包

cd ui
pnpm lint        # oxlint + eslint
pnpm type-check  # vue-tsc
pnpm test        # vitest 单元测试
```

构建完成后，可以在 `build/libs` 目录找到插件 jar 文件。

## 许可证

[GPL-3.0](./LICENSE) © 晨阳
