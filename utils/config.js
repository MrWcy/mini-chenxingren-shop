// utils/config.js - 应用配置文件

/**
 * API配置
 */
const API_CONFIG = {
  // 开发环境API域名
  DEV_BASE_URL: 'http://localhost:3000',
  
  // 生产环境API域名（上线时修改此处）
  PROD_BASE_URL: 'https://your-production-domain.com',
  
  // 当前环境（可通过小程序后台配置或其他方式动态设置）
  ENV: 'development' // 'development' | 'production'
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

module.exports = {
  API_CONFIG,
  getBaseUrl,
  buildApiUrl,
  setEnvironment,
  getEnvironment
};