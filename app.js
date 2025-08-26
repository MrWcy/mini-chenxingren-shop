// app.js
const routerGuard = require('./utils/router-guard');
const { CLOUD_CONFIG } = require('./utils/config');

App({
  onLaunch() {
    // 初始化云开发环境
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        // 使用统一配置的环境ID
        env: CLOUD_CONFIG.ENV_ID,
        traceUser: true,
      });
    }

    // 初始化路由守卫
    routerGuard.initRouterGuard();

    // 展示本地存储能力
    const logs = wx.getStorageSync('logs') || [];
    logs.unshift(Date.now());
    wx.setStorageSync('logs', logs);

    // 检查用户登录状态
    this.checkUserLoginStatus();
  },

  // 检查用户登录状态
  checkUserLoginStatus() {
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo && userInfo.openid) {
      // 用户已登录，同步到全局数据
      this.globalData.userInfo = userInfo;
      console.log('用户已登录:', userInfo.nickName);
    } else {
      console.log('用户未登录');
    }
  },

  // 获取用户信息
  getUserInfo() {
    return this.globalData.userInfo || wx.getStorageSync('userInfo');
  },

  // 设置用户信息
  setUserInfo(userInfo) {
    this.globalData.userInfo = userInfo;
    if (userInfo) {
      wx.setStorageSync('userInfo', userInfo);
    } else {
      wx.removeStorageSync('userInfo');
    }
  },

  globalData: {
    userInfo: null
  }
})
