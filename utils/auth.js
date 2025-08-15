// utils/auth.js - 用户认证相关工具函数

/**
 * 检查用户是否已登录
 * @returns {boolean} 是否已登录
 */
function isLoggedIn() {
  const userInfo = wx.getStorageSync('userInfo');
  const app = getApp();
  
  // 检查本地存储和全局数据
  if (userInfo && userInfo.openid) {
    // 同步到全局数据
    if (!app.globalData.userInfo) {
      app.globalData.userInfo = userInfo;
    }
    return true;
  }
  
  return false;
}

/**
 * 获取用户信息
 * @returns {Object|null} 用户信息对象或null
 */
function getUserInfo() {
  const userInfo = wx.getStorageSync('userInfo');
  const app = getApp();
  
  if (userInfo && userInfo.openid) {
    // 同步到全局数据
    if (!app.globalData.userInfo) {
      app.globalData.userInfo = userInfo;
    }
    return userInfo;
  }
  
  return app.globalData.userInfo || null;
}

/**
 * 检查登录状态，如果未登录则跳转到登录页
 * @param {Object} options 配置选项
 * @param {boolean} options.showModal 是否显示确认弹窗
 * @param {string} options.title 弹窗标题
 * @param {string} options.content 弹窗内容
 * @param {Function} options.success 登录检查成功回调
 * @param {Function} options.fail 未登录回调
 * @returns {boolean} 是否已登录
 */
function checkLogin(options = {}) {
  const {
    showModal = false, // 默认不显示弹窗，直接跳转
    title = '提示',
    content = '此功能需要登录后才能使用，是否前往登录？',
    success,
    fail
  } = options;
  
  if (isLoggedIn()) {
    // 已登录，执行成功回调
    if (typeof success === 'function') {
      success(getUserInfo());
    }
    return true;
  } else {
    // 未登录，处理跳转逻辑
    if (showModal) {
      wx.showModal({
        title: title,
        content: content,
        confirmText: '去登录',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            // 保存当前页面路径用于登录后重定向
            const pages = getCurrentPages();
            if (pages.length > 0) {
              const currentPage = pages[pages.length - 1];
              const currentRoute = '/' + currentPage.route;
              wx.setStorageSync('redirectUrl', currentRoute);
            }
            navigateToLogin();
          } else {
            // 用户取消，执行失败回调
            if (typeof fail === 'function') {
              fail('用户取消登录');
            }
          }
        }
      });
    } else {
      // 直接跳转到登录页，保存当前页面路径
      const pages = getCurrentPages();
      if (pages.length > 0) {
        const currentPage = pages[pages.length - 1];
        const currentRoute = '/' + currentPage.route;
        wx.setStorageSync('redirectUrl', currentRoute);
      }
      navigateToLogin();
      if (typeof fail === 'function') {
        fail('未登录');
      }
    }
    return false;
  }
}

/**
 * 跳转到登录页面
 */
function navigateToLogin() {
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

/**
 * 退出登录
 * @param {Object} options 配置选项
 * @param {boolean} options.showConfirm 是否显示确认弹窗
 * @param {Function} options.success 成功回调
 */
function logout(options = {}) {
  const {
    showConfirm = true,
    success
  } = options;
  
  const doLogout = () => {
    // 清除本地存储
    wx.removeStorageSync('userInfo');
    
    // 清除全局数据
    const app = getApp();
    app.globalData.userInfo = null;
    
    wx.showToast({
      title: '已退出登录',
      icon: 'success'
    });
    
    // 自动导航到首页
    setTimeout(() => {
      wx.switchTab({
        url: '/pages/index/index',
        fail: (err) => {
          console.error('跳转首页失败:', err);
        }
      });
    }, 1500);
    
    // 执行成功回调
    if (typeof success === 'function') {
      success();
    }
  };
  
  if (showConfirm) {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      confirmText: '退出',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          doLogout();
        }
      }
    });
  } else {
    doLogout();
  }
}

/**
 * 从云端同步用户信息
 * @returns {Promise} 返回Promise对象
 */
function syncUserInfo() {
  return new Promise((resolve, reject) => {
    const localUserInfo = getUserInfo();
    if (!localUserInfo || !localUserInfo.openid) {
      reject(new Error('用户未登录'));
      return;
    }
    
    // 从数据库获取用户信息
    wx.cloud.database().collection('users').where({
      openid: localUserInfo.openid
    }).get({
      success: (res) => {
        if (res.data.length > 0) {
          const dbUserInfo = res.data[0];
          
          // 合并本地用户信息和数据库用户信息
          const updatedUserInfo = {
            ...localUserInfo,
            nickName: dbUserInfo.nickname,
            avatarUrl: dbUserInfo.avatarUrl,
            gender: dbUserInfo.gender,
            country: dbUserInfo.country,
            province: dbUserInfo.province,
            city: dbUserInfo.city,
            language: dbUserInfo.language
          };
          
          // 更新本地存储
          wx.setStorageSync('userInfo', updatedUserInfo);
          
          // 更新全局数据
          const app = getApp();
          app.globalData.userInfo = updatedUserInfo;
          
          resolve(updatedUserInfo);
        } else {
          reject(new Error('用户信息不存在'));
        }
      },
      fail: (err) => {
        console.error('同步用户信息失败:', err);
        reject(err);
      }
    });
  });
}

module.exports = {
  isLoggedIn,
  getUserInfo,
  checkLogin,
  navigateToLogin,
  logout,
  syncUserInfo
};