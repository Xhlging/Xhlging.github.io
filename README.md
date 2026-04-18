# Xhlging.github.io

个人主页 - 终端美学风格

## 本地预览

```bash
python3 -m http.server 8080
```

访问 http://localhost:8080

## 部署到 GitHub Pages

### 方法 1: 推送到用户名仓库（推荐）

```bash
# 重命名仓库为 username.github.io
git remote add origin git@github.com:Xhlging/Xhlging.github.io.git
git branch -M main
git push -u origin main
```

访问：`https://Xhlging.github.io`

### 方法 2: 推送到普通仓库

```bash
# 推送到任意仓库
git remote add origin git@github.com:Xhlging/personal-site.git
git branch -M main
git push -u origin main
```

然后在 GitHub 仓库设置中：
1. Settings → Pages
2. Source: Deploy from branch
3. Branch: main → root
4. Save

访问：`https://Xhlging.github.io/personal-site`

## 自定义内容

编辑 `index.html` 修改：
- 个人信息（profile 部分）
- 关于我（about 部分）
- 技术栈（skills 部分）
- 项目展示（projects 部分）
- 链接（links 部分）

## 设计特点

- **终端美学**：深色背景、等宽字体、几何符号
- **响应式布局**：适配桌面/平板/手机
- **单文件**：所有样式内联，无需构建
- **零依赖**：纯 HTML/CSS，无 JavaScript 框架

## License

MIT
