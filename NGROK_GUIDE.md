# 多人协作 · 内网穿透全流程

## 适用场景

你想让朋友通过互联网访问你本地的赛程编辑器，一起协作编辑。

---

## 前置条件

- 已启动本地的协作服务器
- 有 ngrok 账号（免费即可）

---

## 一、安装 ngrok

```bash
sudo snap install ngrok
```

装完验证：

```bash
ngrok version
# 输出示例：ngrok version 3.x.x
```

---

## 二、注册 ngrok 账号

打开 https://dashboard.ngrok.com/signup

可以用 GitHub / Google 账号登录，或者邮箱注册。免费版够用。

---

## 三、获取并配置 Authtoken

登录后打开 https://dashboard.ngrok.com/get-started/your-authtoken

复制那一串 token（类似 `3EWAFix1DJI5NA3J9s8n580a0J9_xxx`），然后在终端执行：

```bash
ngrok config add-authtoken 你复制的那个token
```

成功后显示：

```
Authtoken saved to configuration file: /home/qy/snap/ngrok/xxx/.config/ngrok/ngrok.yml
```

---

## 四、启动隧道

### 第一步：启动赛程协作服务器

```bash
cd /home/qy/race
node server.js
```

看到：

```
  🧁 赛程编辑器 - 协作服务器
  ─────────────────────────
  本地访问: http://localhost:3000
```

保持这个终端开着，不要关。

### 第二步：新开一个终端，启动 ngrok 隧道

```bash
ngrok http 3000
```

看到：

```
Session Status                online
Account                       你的账号名 (Plan: Free)
Forwarding                    https://xxxx.ngrok-free.dev -> http://localhost:3000
```

那个 `https://xxxx.ngrok-free.dev` 就是你的公网地址。

---

## 五、分享给朋友

把下面的链接发给朋友，他们打开就能和你一起编辑：

```
https://xxxx.ngrok-free.dev/?room=demo&mode=edit
```

- `room=demo` —— 房间名，你和朋友用同一个房间名才能看到对方
- `mode=edit` —— 可编辑模式；改为 `view` 就是仅查看

你也可以自己先打开 `http://localhost:3000/?room=demo&mode=edit`，然后让朋友打开 ngrok 链接，你们在编辑器里做的任何修改会实时同步。

---

## 常见问题

### Q: 提示 "Usage of ngrok requires a verified account and authtoken"

没有配置 authtoken。回到第三步。

### Q: 启动后地址变了

免费版每次启动 ngrok 会生成不同的地址。每次重新启动后，需要把新地址发给朋友。

### Q: 朋友打不开链接

检查防火墙是否阻止了端口。或者试试把链接中的 `https` 改成 `http`。

### Q: 能访问但看不到对方的编辑

确认双方都在同一个 `room` 参数下。检查地址栏里的 `room=xxx` 是否一致。

### Q: ngrok 频繁断开连接

免费版有连接数限制和超时机制。试试减少同时在线人数，或者升级 ngrok 付费版。

---

## 完整启动流程速查

```bash
# 终端 1：启动协作服务器
cd /home/qy/race && node server.js

# 终端 2：启动 ngrok 隧道
ngrok http 3000

# 浏览器 1：自己使用
http://localhost:3000/?room=demo&mode=edit

# 把 ngrok 地址发朋友
https://xxxx.ngrok-free.dev/?room=demo&mode=edit
```
