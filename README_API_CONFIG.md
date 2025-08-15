# API配置说明

本项目已将API域名配置统一管理，避免在代码中硬编码域名。

## 配置文件位置

`utils/config.js` - 应用配置文件

## 配置说明

### 开发环境
- 域名：`http://localhost:3000`
- 环境标识：`development`

### 生产环境
- 域名：需要在上线前修改 `PROD_BASE_URL`
- 环境标识：`production`

## 使用方法

### 1. 在页面中引入配置

```javascript
const config = require('../../utils/config');
```

### 2. 使用配置构建API URL

```javascript
// 原来的写法（已废弃）
wx.request({
  url: 'http://localhost:3000/api/products',
  // ...
});

// 新的写法
wx.request({
  url: config.buildApiUrl('/api/products'),
  // ...
});
```

## 上线部署步骤

### 1. 修改生产环境域名

编辑 `utils/config.js` 文件：

```javascript
const API_CONFIG = {
  // 开发环境API域名
  DEV_BASE_URL: 'http://localhost:3000',
  
  // 生产环境API域名（修改为实际的生产域名）
  PROD_BASE_URL: 'https://your-production-domain.com',
  
  // 切换到生产环境
  ENV: 'production' // 改为 'production'
};
```

### 2. 动态切换环境（可选）

也可以在应用启动时动态设置环境：

```javascript
// 在 app.js 中
const config = require('./utils/config');

App({
  onLaunch() {
    // 根据某些条件动态设置环境
    if (/* 生产环境条件 */) {
      config.setEnvironment('production');
    }
  }
});
```

## 已配置的接口

目前已配置的接口包括：

1. **商品列表接口** (`pages/index/index.js`)
   - `/api/products?page={page}&pageSize={pageSize}`

2. **商品详情接口** (`pages/detail/detail.js`)
   - `/api/products/{id}`

3. **商品SKU接口** (`pages/detail/detail.js`)
   - `/api/products/{id}/skus`

## 配置文件API

### 方法说明

- `getBaseUrl()` - 获取当前环境的API基础URL
- `buildApiUrl(path)` - 构建完整的API URL
- `setEnvironment(env)` - 设置环境（'development' | 'production'）
- `getEnvironment()` - 获取当前环境

### 使用示例

```javascript
const config = require('../../utils/config');

// 获取基础URL
const baseUrl = config.getBaseUrl();
console.log(baseUrl); // http://localhost:3000 或 https://your-production-domain.com

// 构建API URL
const apiUrl = config.buildApiUrl('/api/products/123');
console.log(apiUrl); // http://localhost:3000/api/products/123

// 检查当前环境
const env = config.getEnvironment();
console.log(env); // 'development' 或 'production'

// 切换环境
config.setEnvironment('production');
```

## 注意事项

1. **上线前必须修改生产域名**：确保 `PROD_BASE_URL` 设置为正确的生产环境域名
2. **环境切换**：上线时将 `ENV` 改为 `'production'`
3. **统一使用**：所有新增的API调用都应使用 `config.buildApiUrl()` 方法
4. **测试验证**：上线前在测试环境验证配置是否正确

## 扩展配置

如需添加其他配置项，可以在 `utils/config.js` 中扩展：

```javascript
const API_CONFIG = {
  // 现有配置...
  
  // 新增配置
  TIMEOUT: 10000, // 请求超时时间
  RETRY_COUNT: 3, // 重试次数
  // ...
};
```