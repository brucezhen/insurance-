# 生日网页更新与部署 SOP

本文档用于维护和发布“小羊生日网页”。日常流程固定为：

```text
Mac 本地修改与预览
→ Git 提交
→ 推送到 GitHub
→ 阿里云服务器 git pull
→ 手机访问验收
```

## 一、项目信息

| 项目 | 当前值 |
| --- | --- |
| Mac 项目目录 | `/Users/brucezhen/Desktop/生日网页` |
| GitHub 仓库 | `https://github.com/brucezhen/birthday_web` |
| 服务器 SSH 别名 | `aliyun` |
| 服务器公网 IP | `47.103.114.254` |
| 服务器项目目录 | `/var/www/birthday_web` |
| 网站发布目录 | `/var/www/birthday_web/birthday-site/dist` |
| 本地发布目录 | `birthday-site/dist` |

> 只修改 Mac 本地项目，不直接修改服务器上的网页文件。服务器只负责拉取和展示已经提交的版本。

## 二、首次部署剩余步骤：配置 Nginx

只需要配置一次。进入服务器：

```bash
ssh aliyun
```

创建 Nginx 配置：

```bash
sudo nano /etc/nginx/sites-available/birthday
```

填入：

```nginx
server {
    listen 80;
    listen [::]:80;

    server_name 47.103.114.254;

    root /var/www/birthday_web/birthday-site/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~* \.(mp4|m4a)$ {
        add_header Accept-Ranges bytes;
        expires 7d;
    }

    location ~* \.(css|js|jpg|jpeg|png|webp)$ {
        expires 7d;
    }
}
```

保存：

1. 按 `Control + O`。
2. 按回车确认。
3. 按 `Control + X` 退出。

启用网站：

```bash
sudo ln -s /etc/nginx/sites-available/birthday /etc/nginx/sites-enabled/birthday
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

`sudo nginx -t` 必须显示配置成功，才能执行 reload。

确认阿里云安全组已经开放：

```text
TCP 80，来源 0.0.0.0/0
```

手机首次访问：

```text
http://47.103.114.254
```

## 三、每次更新网页的标准流程

### 1. 在 Mac 进入项目

```bash
cd "/Users/brucezhen/Desktop/生日网页"
```

### 2. 开始修改前检查状态

```bash
git status
git pull --ff-only
```

理想状态：

```text
nothing to commit, working tree clean
```

### 3. 本地修改和预览

双击：

```text
birthday-site/双击预览.command
```

或在终端启动：

```bash
cd birthday-site/dist
python3 -m http.server 4173 --bind 127.0.0.1
```

浏览器打开：

```text
http://127.0.0.1:4173
```

预览结束后，在终端按 `Control + C` 停止服务器。

### 4. 提交前检查

回到项目根目录：

```bash
cd "/Users/brucezhen/Desktop/生日网页"
git status
git diff
```

重点确认：

- 没有把密码、私钥或服务器凭据加入 Git。
- 原始照片、FLAC 和未压缩视频没有误加入 Git。
- `birthday-site/dist` 中的网页资源已经更新。
- 本地页面可以正常打开。

### 5. 创建 Git 提交

```bash
git add .
git commit -m "fix: 简短描述本次修改"
```

常用提交类型：

```text
feat: 新增功能
fix: 修复问题
style: 调整页面视觉
content: 更新文字、照片或视频
docs: 更新文档
```

示例：

```bash
git commit -m "content: update birthday letter"
git commit -m "fix: improve mobile video layout"
```

### 6. 推送到 GitHub

```bash
git push
```

检查：

```bash
git status
```

应显示本地分支与 `origin/main` 同步。

### 7. 让服务器拉取新版本

```bash
ssh aliyun
cd /var/www/birthday_web
git status
git pull --ff-only
```

确认服务器版本：

```bash
git log -1 --oneline
```

静态网页更新后通常不需要重启或 reload Nginx。

退出服务器：

```bash
exit
```

### 8. 手机验收

用手机打开：

```text
http://47.103.114.254
```

每次至少检查：

- 首页能否正常进入小屋。
- 四个热点是否容易点击。
- 进度是否从 `0/3` 开始。
- 背景音乐能否播放和暂停。
- 播放视频时背景音乐是否停止。
- 两段视频是否会互相暂停。
- 关闭视频页后是否停止后台声音。
- 照片、蛋糕和最终礼物是否完整显示。
- Wi-Fi 和移动网络下能否加载。

如果仍显示旧页面：

- Safari：刷新页面，必要时关闭标签页后重新打开。
- 微信：点击右上角菜单后重新载入，或者清理微信网页缓存。
- Chrome：使用无痕窗口验证。

## 四、最常用的更新命令

### Mac 本地

```bash
cd "/Users/brucezhen/Desktop/生日网页"
git status
git add .
git commit -m "fix: 描述本次修改"
git push
```

### 阿里云服务器

```bash
ssh aliyun
cd /var/www/birthday_web
git pull --ff-only
exit
```

## 五、常见问题

### 1. `git pull` 提示服务器有本地修改

先查看：

```bash
cd /var/www/birthday_web
git status
git diff
```

不要直接执行 `git reset --hard`。先确认服务器上修改了什么，再决定是同步回本地还是放弃服务器修改。

### 2. GitHub 连接超时

服务器仓库已经使用可用的 SSH 配置。先重试：

```bash
cd /var/www/birthday_web
git pull --ff-only
```

检查 GitHub SSH：

```bash
ssh -T git@github.com
```

### 3. 网站显示 403

检查目录权限：

```bash
namei -l /var/www/birthday_web/birthday-site/dist/index.html
```

检查 Nginx 日志：

```bash
sudo tail -n 50 /var/log/nginx/error.log
```

### 4. 网站显示 502

这是纯静态网站，正常情况下不应出现 502。检查 Nginx 配置：

```bash
sudo nginx -t
sudo systemctl status nginx
```

### 5. 页面能打开，但视频或音乐不能播放

确认资源存在：

```bash
ls -lh /var/www/birthday_web/birthday-site/dist/assets/memories
ls -lh /var/www/birthday_web/birthday-site/dist/assets/audio
```

确认请求状态：

```bash
curl -I http://127.0.0.1/assets/memories/birthday-wish.mp4
curl -I http://127.0.0.1/assets/audio/background-music.m4a
```

手机浏览器不允许网页自动播放音乐，需要先点击页面右上角的音乐按钮。

## 六、安全回退上一版

如果新版本出现问题，不要直接修改服务器文件。优先在 Mac 本地创建一个撤销提交。

查看最近提交：

```bash
cd "/Users/brucezhen/Desktop/生日网页"
git log --oneline -5
```

撤销有问题的提交：

```bash
git revert 提交编号
git push
```

服务器应用回退：

```bash
ssh aliyun
cd /var/www/birthday_web
git pull --ff-only
exit
```

这种方式会保留完整历史，比强制重置更安全。

## 七、推荐原则

1. Mac 本地是唯一开发源。
2. GitHub 保存版本历史。
3. 阿里云服务器只执行 `git pull`，不直接开发。
4. 每个独立改动创建一个 Git 提交。
5. 每次发布后都用手机完整走一遍流程。
6. 不把密码、私钥、Token 或服务器凭据提交到仓库。
