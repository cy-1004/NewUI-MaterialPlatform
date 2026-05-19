# TikTok 集成说明

## 功能概述

在任务页面顶部导航栏新增两个按钮：
- **绑定 TikTok**：通过 OAuth 授权将当前用户与 TikTok 账号绑定，绑定后显示头像和昵称（点击可解绑）
- **发布到 TikTok**：弹窗填写标题、文案，从外部视频列表中选择视频，发布至已绑定的 TikTok 账号（隐私设置为仅自己可见）

---

## 改动文件清单

### 后端 `backend/`

| 文件 | 改动内容 |
|------|---------|
| `db.py` | 新增 `tiktok_accounts` 表（字段：user_id、open_id、display_name、avatar_url、access_token、refresh_token） |
| `routers/tiktok.py` | **新建文件**，包含 6 个接口（见下方接口说明） |
| `main.py` | 注册 `tiktok_router` |

#### `routers/tiktok.py` 接口一览

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/tiktok/auth-url` | 生成 TikTok OAuth 授权 URL（携带 base64 state） |
| POST | `/api/tiktok/bind` | 用 state 查询外部历史接口获取 token，写入数据库 |
| GET | `/api/tiktok/account` | 查询当前用户的绑定状态和账号信息 |
| DELETE | `/api/tiktok/account` | 解绑 TikTok 账号 |
| POST | `/api/tiktok/publish` | 调用 TikTok Content Posting API（pull_by_url 模式）发布视频 |
| GET | `/api/tiktok/videos` | 代理外部视频列表接口 |

---

### 前端 `frontend/src/`

| 文件 | 改动内容 |
|------|---------|
| `components/ui/HeadNav.tsx` | 新增 `extraActions?: ReactNode` prop，渲染于右侧图标按钮左侧 |
| `components/TaskNav/index.tsx` | 向 `HeadNav` 传入 `<TikTokButtons>` 作为 `extraActions` |
| `components/TikTok/TikTokButtons.tsx` | **新建文件**，自包含组件（见下方说明） |

#### `TikTokButtons.tsx` 核心逻辑

1. **OAuth 回调检测**：通过 `useSearchParams` 监听 `?tiktok_auth=1&state=<base64>`，自动调用 `/api/tiktok/bind`，完成后清理 URL 参数
2. **绑定按钮**：未绑定时显示"绑定 TikTok"按钮；绑定后显示头像 + 昵称，点击触发解绑确认
3. **发布弹窗**：绑定后出现"发布到 TikTok"按钮，弹窗内含标题输入、文案输入、视频选择列表，确认后调用发布接口

---

## OAuth 授权流程

```
用户点击"绑定 TikTok"
    ↓
前端请求 GET /api/tiktok/auth-url?redirect_to=当前页面URL
    ↓
后端生成 state=base64({"redirect_to":"..."})，返回 TikTok 授权 URL
    ↓
浏览器跳转至 TikTok 授权页
    ↓
TikTok 回调至外部服务 https://service.wh-press.com/api/tiktok/callback
    ↓
外部服务完成 code 换 token，重定向回 {redirect_to}?tiktok_auth=1&state=<base64>
    ↓
前端 TikTokButtons 检测到参数，调用 POST /api/tiktok/bind
    ↓
后端查询 https://service.wh-press.com/api/tiktok/history?state=<base64> 获取 token
    ↓
写入 tiktok_accounts 表，绑定完成
```

---

## 配置项（`backend/.env`）

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `TIKTOK_CLIENT_KEY` | `sbawbhtwpss73izhiu` | TikTok 开发者应用 Client Key |
| `TIKTOK_REDIRECT_URI` | `https://service.wh-press.com/api/tiktok/callback` | OAuth 回调地址（外部服务） |
