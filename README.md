# Stellora

Stellora - Halo 插件：移动应用 [Stellora](https://stellora.onoe.cn) 的后台数据管理面板。

插件通过 [Stellora REST API](https://stellora.onoe.cn/api.html) 读写 App 同步到云端的数据，并在 Halo 控制台中提供统一的管理界面。

## 功能

- **概览**：连接状态检查、月度小票、心情年历、近期待办 / 续费 / 临期物品；并提供可添加到控制台仪表盘的小部件。
- **瞬间**：按月份、标签、关键字浏览，查看详情、追记、编辑（含图片上传）与删除。
- **待办**：按状态与时间筛选，新建、编辑、完成、删除。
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

```bash
# 启动本地 Halo（需要 Docker）并在其中装载插件
./gradlew haloServer

# 单独开发前端
cd ui
pnpm install
pnpm dev
```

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
