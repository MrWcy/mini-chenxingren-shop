// utils/router-guard.js - 路由守卫工具
const auth = require('./auth');

/**
 * 路由守卫配置
 * 定义哪些页面需要登录才能访问
 */
const PROTECTED_PAGES = [
  '/pages/cart/cart',
  '/pages/profile/profile',
  '/pages/detail/detail'
];

/**
 * 不需要登录的页面（白名单）
 */
const PUBLIC_PAGES = [
  '/pages/index/index',
  '/pages/login/login',
  '/pages/logs/logs'
];

/**
 * 检查页面是否需要登录
 * @param {string} url 页面路径
 * @returns {boolean} 是否需要登录
 */
function isProtectedPage(url) {
  // 移除查询参数，只保留路径部分
  const path = url.split('?')[0];
  return PROTECTED_PAGES.some(protectedPath => path.includes(protectedPath));
}

/**
 * 检查页面是否为公开页面
 * @param {string} url 页面路径
 * @returns {boolean} 是否为公开页面
 */
function isPublicPage(url) {
  const path = url.split('?')[0];
  return PUBLIC_PAGES.some(publicPath => path.includes(publicPath));
}

/**
 * 路由守卫检查
 * @param {string} url 要跳转的页面路径
 * @param {Object} options 配置选项
 * @param {Function} options.success 检查通过的回调
 * @param {Function} options.fail 检查失败的回调
 * @returns {boolean} 是否允许跳转
 */
function checkRouteAccess(url, options = {}) {
  const { success, fail } = options;
  
  // 如果是公开页面，直接允许访问
  if (isPublicPage(url)) {
    if (typeof success === 'function') {
      success();
    }
    return true;
  }
  
  // 如果是受保护的页面，检查登录状态
  if (isProtectedPage(url)) {
    if (auth.isLoggedIn()) {
      // 已登录，允许访问
      if (typeof success === 'function') {
        success(auth.getUserInfo());
      }
      return true;
    } else {
      // 未登录，拦截并跳转到登录页
      console.log('路由守卫：用户未登录，拦截访问', url);
      
      wx.showModal({
        title: '需要登录',
        content: '访问此页面需要先登录，是否前往登录？',
        confirmText: '去登录',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            // 保存原始跳转路径，登录后可以回到原页面
            wx.setStorageSync('redirectUrl', url);
            
            wx.navigateTo({
              url: '/pages/login/login',
              fail: (err) => {
                console.error('跳转登录页失败:', err);
                wx.showToast({
                  title: '页面跳转失败',
                  icon: 'none'
                });
              }
            });
          }
          
          if (typeof fail === 'function') {
            fail('用户未登录');
          }
        }
      });
      
      return false;
    }
  }
  
  // 其他页面默认允许访问
  if (typeof success === 'function') {
    success();
  }
  return true;
}

/**
 * 页面加载时的路由守卫检查
 * 在页面的 onLoad 或 onShow 中调用
 * @param {Object} page 页面实例
 * @param {string} pagePath 页面路径
 */
function guardPageLoad(page, pagePath) {
  const currentPages = getCurrentPages();
  const currentPage = currentPages[currentPages.length - 1];
  const route = currentPage ? currentPage.route : pagePath;
  const fullRoute = '/' + route;
  
  // 如果是公开页面，直接允许访问
  if (isPublicPage(fullRoute)) {
    return true;
  }
  
  // 如果是受保护的页面，检查登录状态
  if (isProtectedPage(fullRoute)) {
    if (!auth.isLoggedIn()) {
      // 未登录，显示登录提示并跳转
      console.log('页面守卫：用户未登录，拦截访问', fullRoute);
      
      wx.showModal({
        title: '需要登录',
        content: '访问此页面需要先登录，是否前往登录？',
        confirmText: '去登录',
        cancelText: '返回首页',
        success: (res) => {
          if (res.confirm) {
            // 保存原始跳转路径，登录后可以回到原页面
            wx.setStorageSync('redirectUrl', fullRoute);
            
            wx.navigateTo({
              url: '/pages/login/login',
              fail: (err) => {
                console.error('跳转登录页失败:', err);
                wx.showToast({
                  title: '页面跳转失败',
                  icon: 'none'
                });
                // 跳转失败，返回首页
                wx.switchTab({
                  url: '/pages/index/index'
                });
              }
            });
          } else {
            // 用户选择返回首页
            wx.switchTab({
              url: '/pages/index/index'
            });
          }
        },
        fail: () => {
          // 弹窗失败，直接返回首页
          wx.switchTab({
            url: '/pages/index/index'
          });
        }
      });
      
      return false;
    }
  }
  
  return true;
}

/**
 * 拦截 wx.navigateTo 方法
 * 在跳转前进行路由守卫检查
 */
function interceptNavigateTo() {
  const originalNavigateTo = wx.navigateTo;
  
  wx.navigateTo = function(options) {
    const { url, success, fail, complete } = options;
    
    // 进行路由守卫检查
    const allowed = checkRouteAccess(url, {
      success: () => {
        // 检查通过，执行原始跳转
        originalNavigateTo.call(this, options);
      },
      fail: (reason) => {
        // 检查失败，执行失败回调
        if (typeof fail === 'function') {
          fail({ errMsg: 'navigateTo:fail ' + reason });
        }
        if (typeof complete === 'function') {
          complete({ errMsg: 'navigateTo:fail ' + reason });
        }
      }
    });
  };
}

/**
 * 初始化路由守卫
 * 在 app.js 中调用
 */
function initRouterGuard() {
  console.log('路由守卫已初始化');
  // 可以在这里添加全局路由拦截逻辑
  // interceptNavigateTo(); // 如果需要拦截所有 navigateTo 调用
}

module.exports = {
  isProtectedPage,
  isPublicPage,
  checkRouteAccess,
  guardPageLoad,
  interceptNavigateTo,
  initRouterGuard,
  PROTECTED_PAGES,
  PUBLIC_PAGES
};