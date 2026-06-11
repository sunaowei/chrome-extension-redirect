# Proxy Redirect

Chrome/Firefox 浏览器扩展，将指定 IP 地址的请求转发到配置的代理服务器。

## 功能

- 配置目标 IP → 代理服务器的映射规则
- 支持 HTTP / HTTPS / SOCKS5 三种代理类型
- 每条规则可独立开启/关闭
- 规则自动持久化，重启浏览器后生效

## 安装

### Firefox

1. 打开 `about:debugging#/runtime/this-firefox`
2. 点击 **"临时载入附加组件..."**
3. 选择项目根目录的 `manifest.json`

### Chrome

1. 打开 `chrome://extensions`
2. 开启 **"开发者模式"**
3. 点击 **"加载已解压的扩展程序"**
4. 选择 `chrome/` 子目录

## 目录结构

```
├── manifest.json        # Firefox 版本 (MV2)
├── background.js        # 后台脚本（双浏览器兼容）
├── popup.html/js/css    # 弹出页面 UI
├── icons/               # 扩展图标
└── chrome/              # Chrome 版本 (MV3)
    ├── manifest.json
    └── ...（共享代码的副本）
```

## 工作原理

- **Firefox (MV2)**: 使用 `browser.proxy.onRequest` 逐请求拦截，匹配 host 后返回代理配置
- **Chrome (MV3)**: 使用 `chrome.proxy.settings` + PAC 脚本实现按 IP 分流
