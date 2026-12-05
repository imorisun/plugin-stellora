# Stellora Halo 插件 - 项目长期记忆

## 项目定位
- Halo 2.27 插件（`top.puresky.stellora`，名称 `stellora`），作为移动应用 Stellora 的后台数据管理面板。
- 对接 Stellora REST API：固定地址 `https://assist.onoe.cn/api/v1`，`Authorization: Bearer <密钥>`，Pro 会员专属。文档：https://stellora.onoe.cn/api.html

## 架构决策
- 密钥只存服务端：Setting（`stellora-settings`，`$formkit: secret`）保存 Secret 名称，密钥在 Halo `Secret` 的 `apiKey` 键中。
- 后端是固定地址代理（`StelloraClient` + `StelloraEndpoint`，`/apis/console.api.stellora.puresky.top/v1alpha1/*`），JSON 透传；入参校验与 ID 正则防注入。
- 上游 401/403 一律映射为 400 返回给控制台：Console 的 axios 拦截器遇到 401 会弹「登录已过期」，不能直接透传。
- UI 走 `axiosInstance` 手写类型化客户端（`ui/src/api/client.ts`），未使用 `generateApiClient` / `SpringdocRouteBuilder`（本机 Docker 未运行，无法连接 Halo 实例）。
- 写入语义：POST/PATCH/DELETE 返回 `{ok, queued, inbox_id}`，App 同步后生效；删除立即生效。库存只读（写接口开发中）。

## 用户偏好
- UI 全部使用 Halo 官方组件（`@halo-dev/components`、FormKit、FilterDropdown、WidgetCard），但**布局与信息层级由我们自己设计**（2026-12-05 用户明确授权「随心所欲的设计 UI 和布局」并「完全重构」）。
- 设计语言：中性灰底 `#f7f7f8` + 白色 16px 圆角细边卡片 + 细分隔线行 + 低饱和色阶；主色只取控制台注入的 `--colors-secondary`（绿仅作正向强调），危险/警告用柔和红橙。
- 交互约定：行尾操作（编辑/删除）常显但低对比（opacity .55），悬停加深；行内数值用 `.ui-num`（tabular-nums）；时间列固定宽度，保证纵向对齐。
- 页面骨架：`VPageHeader`（标题+页面级动作）→ `.ui-page`（gap 16/20，padding 20-28）；筛选与页签用 `.ui-toolbar` + `.ui-seg` 分段控件，不再用 `VTabbar`。
- 列表统一为「按日期/星期分组的 `.ui-card` + `.ui-subhd` 组头 + `.ui-row` 行」，分页用底部 `VPagination`（不再有「共 N 项」重复文案）。
- 子页签页面（账本/回顾/课表）：父组件持有分段控件与新建按钮，子列表通过 `defineExpose({ openCreate })` 提供弹窗入口。

## 环境注意
- **Halo 不会替插件编译 Tailwind**：插件需自带 `tailwindcss` + `@tailwindcss/vite`（已加入），入口 `src/styles/tailwind.css` 在 `index.ts` 中引入；只引入 theme + utilities，不引入 preflight。主题色通过 `--color-secondary: rgb(var(--colors-secondary))` 接入。
- 设计体系集中在 `ui/src/styles/ui.css`（变量 + `.ui-card/.ui-row/.ui-toolbar/.ui-seg/.ui-chip/.ui-bar` 等结构类）；注意 ui.css 在 utilities 之后引入，同权重类会覆盖 Tailwind 工具类（需要时用 `.ui-bar--lg` 这类修饰类）。
- 无 Halo 实例时的验证回路：`pnpm preview`（vite.preview.config.ts，端口 5273）+ `node preview/shot.mjs <page[|页签]>` 用本机 Edge 无头截图到 `ui/.preview/`（已 gitignore）；`preview/modal-shot.mjs <page> <按钮文案>` 截弹窗。预览通过 `preview/stubs/` 替身模拟控制台全局组件（SearchInput/FilterDropdown/WidgetCard/FormKit）与接口数据。
- Java 21、Node 22、pnpm 10；`pnpm install` 需 `--no-frozen-lockfile`（仓库无 lockfile 时）。
- Spring 7 / WebFlux 7：`HttpClientRequest` 已移除，用 `ClientHttpRequest`；`ProblemDetail` 用 `org.springframework.http`。
- vue-tsc 开启了 `noUncheckedIndexedAccess`，数组下标取值需 `!` 或 `?.`；ESLint 的 `vue/multi-word-component-names` 要求预览组件用多词命名（`PreviewShell`）。

## 验证状态（2026-12-05）
- `./gradlew spotlessApply build` 通过（后端 15 个单测 + 前端 type-check/lint/vitest），产物 `build/libs/plugin-stellora-1.0.0-SNAPSHOT.jar`。
- 8 个页面均在本地预览截图逐页核对；弹窗内的 FormKit 表单在预览里是替身近似渲染，真实外观需在 Halo 控制台确认。
- 尚未在真实 Halo 实例中冒烟测试。
