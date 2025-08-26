// utils/config.js - 应用配置文件

/**
 * API配置
 */
const API_CONFIG = {
  // 开发环境API域名
  DEV_BASE_URL: 'http://localhost:3030',
  
  // 生产环境API域名（上线时修改此处）
  PROD_BASE_URL: 'https://your-production-domain.com',
  
  // 当前环境（可通过小程序后台配置或其他方式动态设置）
  ENV: 'development' // 'development' | 'production'
};

/**
 * 微信云服务配置
 */
const CLOUD_CONFIG = {
  // 微信云托管的环境ID
  ENV_ID: 'prod-8gx21yen9b251012',
  
  // 服务名称
  SERVICE_NAME: 'chenxingren-be'
};

/**
 * 获取当前环境的API基础URL
 * @returns {string} API基础URL
 */
function getBaseUrl() {
  return API_CONFIG.ENV === 'production' ? API_CONFIG.PROD_BASE_URL : API_CONFIG.DEV_BASE_URL;
}

/**
 * 构建完整的API URL
 * @param {string} path API路径，如 '/api/products/123'
 * @returns {string} 完整的API URL
 */
function buildApiUrl(path) {
  const baseUrl = getBaseUrl();
  // 确保路径以 / 开头
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${normalizedPath}`;
}

/**
 * 设置环境
 * @param {string} env 环境类型 'development' | 'production'
 */
function setEnvironment(env) {
  if (env === 'development' || env === 'production') {
    API_CONFIG.ENV = env;
  } else {
    console.warn('无效的环境类型，只支持 development 或 production');
  }
}

/**
 * 获取当前环境
 * @returns {string} 当前环境
 */
function getEnvironment() {
  return API_CONFIG.ENV;
}

/**
 * 调用微信云服务的统一方法
 * @param {string} path API路径
 * @param {string} method HTTP方法，默认GET
 * @param {object} data 请求数据
 * @param {object} additionalHeaders 额外的请求头
 * @returns {Promise} 云服务调用Promise
 */
function callCloudService(path, method = 'GET', data = null, additionalHeaders = {}) {
  const config = {
    config: {
      env: CLOUD_CONFIG.ENV_ID,
    },
    path: path,
    method: method,
    header: {
      'X-WX-SERVICE': CLOUD_CONFIG.SERVICE_NAME,
      ...additionalHeaders
    }
  };
  
  if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
    config.data = data;
  }
  
  return wx.cloud.callContainer(config);
}

module.exports = {
  API_CONFIG,
  CLOUD_CONFIG,
  getBaseUrl,
  buildApiUrl,
  setEnvironment,
  getEnvironment,
  callCloudService
};