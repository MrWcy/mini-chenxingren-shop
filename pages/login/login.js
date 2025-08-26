// pages/login/login.js
const { callCloudService } = require('../../utils/config.js');

Page({
  data: {
    loading: false
  },

  onLoad(options) {
    // 页面加载时的逻辑
  },

  // 微信授权登录
  onWxLogin() {
    this.setData({ loading: true });
    
    // 直接调用云服务进行用户认证
    callCloudService('/api/users/wx-auth', 'POST')
      .then((result) => {
        console.log('用户认证成功', result);
        
        // 解析嵌套的数据结构，实际业务数据在 result.data 中
        const responseData = result.data;
        
        if (responseData.success && responseData.data) {
          const userInfo = {
            id: responseData.data.id,
            openid: responseData.data.openid,
            unionid: responseData.data.unionid,
            nickName: responseData.data.nickname,
            avatarUrl: responseData.data.avatarUrl,
            gender: responseData.data.gender,
            phone: responseData.data.phone,
            email: responseData.data.email,
            birthday: responseData.data.birthday,
            status: responseData.data.status,
            createdAt: responseData.data.createdAt,
            updatedAt: responseData.data.updatedAt
          };
          
          // 保存用户信息到本地存储
          wx.setStorageSync('userInfo', userInfo);
          
          // 更新全局数据
          getApp().globalData.userInfo = userInfo;
          
          wx.showToast({
            title: responseData.message || '登录成功',
            icon: 'success'
          });
          
          // 检查是否有重定向URL，登录后跳转到原页面
          setTimeout(() => {
            this.handleRedirect();
          }, 1500);
        } else {
          throw new Error(responseData.message || '登录失败');
        }
      })
      .catch((err) => {
        console.error('用户认证失败', err);
        wx.showToast({
          title: err.message || '登录失败，请重试',
          icon: 'none'
        });
      })
      .finally(() => {
        this.setData({ loading: false });
      });
  },

  // 处理登录后的重定向逻辑
  handleRedirect() {
    const redirectUrl = wx.getStorageSync('redirectUrl');
    if (redirectUrl) {
      // 清除重定向URL
      wx.removeStorageSync('redirectUrl');
      
      // 检查是否为Tab页面
      const tabPages = ['/pages/index/index', '/pages/cart/cart', '/pages/profile/profile'];
      if (tabPages.includes(redirectUrl)) {
        // 如果是Tab页面，使用switchTab
        wx.switchTab({
          url: redirectUrl,
          fail: () => {
            // 如果跳转失败，回到首页
            wx.switchTab({
              url: '/pages/index/index'
            });
          }
        });
      } else {
        // 如果是普通页面，使用navigateTo
        wx.navigateTo({
          url: redirectUrl,
          fail: () => {
            // 如果跳转失败，回到首页
            wx.switchTab({
              url: '/pages/index/index'
            });
          }
        });
      }
    } else {
      // 没有重定向URL，返回上一页或跳转到首页
      const pages = getCurrentPages();
      if (pages.length > 1) {
        wx.navigateBack();
      } else {
        wx.switchTab({
          url: '/pages/index/index'
        });
      }
    }
  },

  // 返回首页
  goHome() {
    wx.switchTab({
      url: '/pages/index/index'
    });
  }
});