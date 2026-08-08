# Xhlging.github.io

个人主页 - 终端美学风格

## 项目结构

```
├── index.html          # 主 HTML 文件
├── css/
│   └── style.css       # 样式表（BEM 命名规范）
├── js/
│   └── main.js         # JavaScript 交互逻辑
└── README.md           # 项目说明文档
```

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

编辑 `css/style.css` 修改：
- CSS 变量（颜色、字体、间距等）
- 响应式断点
- 组件样式

编辑 `js/main.js` 添加：
- 新的交互功能
- 动画效果
- 第三方集成

## 设计特点

- **终端美学**：深色背景、等宽字体、几何符号
- **响应式布局**：适配桌面/平板/手机
- **模块化结构**：HTML/CSS/JS分离，易于维护
- **BEM 命名规范**：清晰的 CSS 类名组织
- **零依赖**：纯 HTML/CSS/JS，无框架依赖
- **SEO 友好**：语义化 HTML 标签
- **可访问性**：添加 rel="noopener" 安全属性

## 技术栈

- HTML5
- CSS3 (Custom Properties, Grid, Flexbox)
- Vanilla JavaScript (ES6+)

## License

MIT
