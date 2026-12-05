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
- UI 尽量使用 Halo 官方推荐组件与风格（`@halo-dev/components`、FormKit、FilterDropdown、WidgetCard 等）。

## 环境注意
- Java 21、Node 22、pnpm 10；`pnpm install` 需 `--no-frozen-lockfile`（仓库无 lockfile 时）。
- Spring 7 / WebFlux 7：`HttpClientRequest` 已移除，用 `ClientHttpRequest`；`ProblemDetail` 用 `org.springframework.http`。
- vue-tsc 开启了 `noUncheckedIndexedAccess`，数组下标取值需 `!` 或 `?.`。

## 验证状态（2026-12-05）
- `./gradlew spotlessApply build` 通过（后端 15 个单测 + 前端 type-check/lint/vitest），产物 `build/libs/plugin-stellora-1.0.0-SNAPSHOT.jar`。
- 尚未在真实 Halo 实例中冒烟测试。
