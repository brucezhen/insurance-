# 保险产品可视化网站更新与部署 SOP

本项目采用纯前端静态部署：

```text
Mac 本地修改和构建
→ Git 提交
→ 推送 GitHub
→ 阿里云服务器 git pull
→ 浏览器和 iPad 验收
```

## 一、项目信息

| 项目 | 当前值 |
| --- | --- |
| Mac 项目目录 | `/Users/brucezhen/Desktop/港险产品智能化介绍` |
| GitHub 仓库 | `https://github.com/brucezhen/insurance-` |
| 服务器 SSH 别名 | `aliyun` |
| 服务器公网 IP | `47.103.114.254` |
| 建议服务器目录 | `/var/www/insurance_web` |
| 网站发布目录 | `/var/www/insurance_web/dist` |
| 建议临时访问路径 | `http://47.103.114.254/insurance/` |

`dist/` 会提交到 Git，服务器不需要安装 Node.js 或执行前端构建。

## 二、本地开发

```bash
cd "/Users/brucezhen/Desktop/港险产品智能化介绍"
npm install
npm run dev
```

如果 5173 已被占用：

```bash
npm run dev -- --port 5174
```

## 三、每次发布

```bash
cd "/Users/brucezhen/Desktop/港险产品智能化介绍"
git pull --ff-only
npm run build
git status
git add .
git commit -m "style: describe the update"
git push
```

必须在提交前执行 `npm run build`，确保服务器拉取到最新的 `dist/`。

## 四、服务器首次部署

```bash
ssh aliyun
cd /var/www
sudo git clone git@github.com:brucezhen/insurance-.git insurance_web
sudo chown -R $USER:$USER /var/www/insurance_web
ls -lah /var/www/insurance_web/dist
```

在现有 Nginx `server` 配置的 `location /` 前加入：

```nginx
location = /insurance {
    return 301 /insurance/;
}

location ^~ /insurance/ {
    alias /var/www/insurance_web/dist/;
    index index.html;
}
```

检查并重载：

```bash
sudo nginx -t
sudo systemctl reload nginx
```

## 五、服务器日常更新

```bash
ssh aliyun
cd /var/www/insurance_web
git status
git pull --ff-only
git log -1 --oneline
exit
```

静态文件更新通常不需要重启 Nginx。

## 六、发布验收

- 默认展示方案 A、第 20 年及 100% 原始演示情景。
- 三个方案的保费与现金价值数据正确。
- 时间轴、快捷年份及图表选点联动正常。
- 第 1 年封闭期和本金损失提示清晰。
- 第 2 年没有承诺实际退保条件。
- 保证与非保证利益明确区分。
- 定存对比明确标注为固定利率模拟。
- 高级设置中的敏感性分析标注为自定义情景。
- iPad 横屏无需频繁滚动即可完成核心讲解。
- 手机和桌面浏览器没有横向溢出。

如果页面仍显示旧版本，可关闭标签页后重新打开，或清理该网站缓存。项目启用了 Service Worker，更新后需要在线刷新一次才能更新离线缓存。

## 七、安全回退

本地查看最近提交：

```bash
git log --oneline -5
```

使用可追溯的撤销提交：

```bash
git revert 提交编号
git push
```

然后在服务器执行：

```bash
cd /var/www/insurance_web
git pull --ff-only
```

不要直接在服务器修改网页，也不要未经确认执行 `git reset --hard`。
