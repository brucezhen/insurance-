# 保险网站更新与部署 SOP

日常更新流程：Mac 修改并预览 → 构建 `dist/` → 提交并推送 GitHub → 阿里云拉取 → 公网验收。

| 项目 | 地址 |
| --- | --- |
| Mac 项目目录 | `/Users/brucezhen/Desktop/港险产品智能化介绍` |
| 本地开发预览 | `http://localhost:5173/` |
| 本地生产预览 | `http://localhost:4173/` |
| GitHub | `https://github.com/brucezhen/insurance-` |
| 阿里云 SSH 别名 | `aliyun` |
| 服务器仓库 | `/var/www/insurance_web` |
| Nginx 发布目录 | `/var/www/insurance_web/dist` |
| 公网根地址 | `http://47.103.114.254/` |

## 1. Mac 本地修改与预览

```bash
cd "/Users/brucezhen/Desktop/港险产品智能化介绍"
git status --short --branch
```

如果工作区干净，开始修改前运行 `git pull --ff-only`。首次下载项目或 `package-lock.json` 有变化时，执行 `npm ci`。然后启动开发预览：

```bash
npm run dev
```

打开 `http://localhost:5173/`。人民币视角可用 `http://localhost:5173/?currency=cny`。iPad 和 Mac 连同一 Wi-Fi 时，用 iPad 打开 Vite 当次显示的 `Network` 地址。

每个项目只运行一个 Vite 开发进程。修改文件后刷新原来的页面即可，结束时在运行 Vite 的终端按 **Control + C**。

### 遇到 Vite 启动报错

- **`Found another Vite dev process`**：优先打开报错里列出的地址。如果之前按过 **Control + Z**，回到原终端执行 `jobs -l`，找到挂起的任务，例如编号为 1 就执行 `fg %1`。恢复后可以直接刷新网页。需要重启时，先按 **Control + C**，再执行 `npm run dev`。
- **原终端已找不到**：用 `ps -p <PID> -o pid=,stat=,command=` 核对报错里的 PID，状态带 `T` 表示暂停。确认是本项目的旧 Vite 才对该 PID 发送 `kill -TERM <PID>`，如果仍暂停，再发 `kill -CONT <PID>` 让它处理退出信号。确认退出后重新启动。
- **`Port 5173 is already in use`**：先确认 5173 上是否已经是本项目。若是其他服务，可执行 `npm run dev -- --port 5174`，按终端显示的地址打开。Vite 配置为端口冲突时直接报错，避免无提示切换端口。项目进程锁仍需先处理，换端口无法解除该锁。

## 2. 构建并发布到 GitHub

```bash
npm run build
```

需要核对生产文件时，另开终端执行 `npm run preview`，打开 `http://localhost:4173/`。预览完成后按 **Control + C**。

确认无误后提交源码、文档及最新构建产物。下面以本次改动为例，以后按实际修改范围暂存并更新提交说明。

```bash
git status --short
git add -- src/App.tsx src/styles.css public/sw.js vite.config.ts dist/ "保险网站更新与部署SOP.md"
git diff --cached --stat
git commit -m "feat: add five-year and currency analysis"
git push origin main
```

每次发布页面改动都要先构建。`dist/` 随提交发布，阿里云直接提供这些文件。
含客户姓名的原始利益演示图片仅留在本机。发布时检查 `dist/` 和待提交文件。

## 3. 阿里云拉取并验收

```bash
ssh aliyun
cd /var/www/insurance_web
git status --short --branch
git pull --ff-only
git log -1 --oneline
```

服务器上的提交号应与 Mac 上用于发布的提交号一致。用 `bruce` 账号拉取。日常更新静态文件无需重新启动 Nginx。若首次切换站点地址或调整 Nginx，先用 `sudo nginx -t` 验证配置，通过后才执行 `sudo systemctl reload nginx`。

用无痕窗口检查实际公网地址，再用 iPad 横屏核对。按根地址方案部署时，首页应显示保险网站。

- 默认打开是方案 C、第 5 年、美元视角和 100% 原始演示，首屏显示前期退保风险。
- 切换第 5 年后，美元口径保证年化 IRR 约为 4.35%，并说明其按现金价值及实际投入计算。
- 人民币案例在投保时和未来汇率同为 7.20 时，初始等值投入为 ¥1,015,200，第 5 年等值保证价值为 ¥1,256,076。切换未来汇率后，人民币金额与 IRR 应联动。
- 第 1 年封闭期提示、非保证利益及定存模拟口径应清晰可见。

如果本地新版正常而公网还是旧版，先比对服务器提交号和 Nginx 发布目录，再用无痕窗口排查缓存。HTTPS 下还可检查 Service Worker 是否仍在使用旧缓存。

## 4. 回退发布

在 Mac 上用 `git log --oneline -5` 找到要回退的发布提交。确认后执行 `git revert <提交号>`，检查回退同时覆盖源码和对应的 `dist/`，再推送 GitHub。服务器按第 3 步拉取并重新验收。
