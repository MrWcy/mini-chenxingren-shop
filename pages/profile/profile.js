// pages/profile/profile.js
const auth = require('../../utils/auth');
const routerGuard = require('../../utils/router-guard');

Page({
  data: {
    userInfo: {
      avatarUrl: 'https://img.yzcdn.cn/vant/cat.jpeg',
      nickName: '微信用户'
    },
    hasUserInfo: false,
    isLoggedIn: false,
    canIUseGetUserProfile: wx.canIUse('getUserProfile'),
    orderItems: [
      { icon: 'logistics', text: '待发货', badge: 0 },
      { icon: 'completed', text: '待收货', badge: 1 },
      { icon: 'comment-o', text: '待评价', badge: 0 },
      { icon: 'after-sale', text: '退款/售后', badge: 0 }
    ],
    serviceItems: [
      { icon: 'location-o', text: '收货地址' },
      { icon: 'coupon-o', text: '优惠券' },
      { icon: 'service-o', text: '联系客服' },
    ]
  },
  onLoad() {
    this.checkLoginStatus();
  },
  onShow() {
    this.checkLoginStatus();
    // 初始化自定义tabBar
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().init();
    }
  },

  // 检查登录状态
  checkLoginStatus() {
    const isLoggedIn = auth.isLoggedIn();
    const userInfo = auth.getUserInfo();
    
    this.setData({
      isLoggedIn: isLoggedIn,
      hasUserInfo: isLoggedIn && userInfo,
      userInfo: userInfo || {
        avatarUrl: 'https://img.yzcdn.cn/vant/cat.jpeg',
        nickName: '微信用户'
      }
    });
    
    // 如果已登录，从数据库获取最新的用户信息
    if (isLoggedIn && userInfo && userInfo.openid) {
      this.loadUserFromDatabase(userInfo.openid);
    }
  },

  // 从数据库加载用户信息
  loadUserFromDatabase(openid) {
    wx.cloud.database().collection('users').where({
      openid: openid
    }).get({
      success: (res) => {
        if (res.data.length > 0) {
          const dbUserInfo = res.data[0];
          console.log(dbUserInfo);
          
          // 更新页面显示的用户信息
          this.setData({
            userInfo: {
              ...this.data.userInfo,
              nickName: dbUserInfo.nickname,
              avatarUrl: dbUserInfo.avatarUrl
            }
          });
          
          // 同时更新本地存储的用户信息
          const localUserInfo = wx.getStorageSync('userInfo') || {};
          const updatedUserInfo = {
            ...localUserInfo,
            nickName: dbUserInfo.nickname,
            avatarUrl: dbUserInfo.avatarUrl
          };
          wx.setStorageSync('userInfo', updatedUserInfo);
          getApp().globalData.userInfo = updatedUserInfo;
        }
      },
      fail: (err) => {
        console.error('获取用户信息失败', err);
      }
    });
  },
  // 登录
  onLogin() {
    wx.navigateTo({
      url: '/pages/login/login'
    });
  },

  // 退出登录
  onLogout() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          auth.logout();
          this.checkLoginStatus();
          wx.showToast({
            title: '已退出登录',
            icon: 'success'
          });
        }
      }
    });
  },

  getUserProfile() {
    wx.getUserProfile({
      desc: '用于完善会员资料',
      success: (res) => {
        this.setData({
          userInfo: res.userInfo,
          hasUserInfo: true
        });
      }
    });
  },
  onClickOrderItem(event) {
    const { index } = event.currentTarget.dataset;
    
    // 检查登录状态
    auth.checkLogin({
      content: '查看订单需要登录，是否前往登录？',
      success: (userInfo) => {
        // 已登录，处理订单点击
        const orderTypes = ['pending', 'sending', 'receiving', 'comment', 'aftersale'];
        wx.showToast({
          title: `点击了${this.data.orderItems[index].text}`,
          icon: 'none'
        });
        console.log('用户', userInfo.nickName, '查看订单:', this.data.orderItems[index].text);
      }
    });
  },
  
  onClickServiceItem(event) {
    const { index } = event.currentTarget.dataset;
    const serviceItem = this.data.serviceItems[index];
    
    // 某些服务需要登录
    if (serviceItem.text === '收货地址' || serviceItem.text === '优惠券') {
      auth.checkLogin({
        content: `使用${serviceItem.text}功能需要登录，是否前往登录？`,
        success: (userInfo) => {
          wx.showToast({
            title: `点击了${serviceItem.text}`,
            icon: 'none'
          });
          console.log('用户', userInfo.nickName, '使用服务:', serviceItem.text);
        }
      });
    } else {
      // 不需要登录的服务
      wx.showToast({
        title: `点击了${serviceItem.text}`,
        icon: 'none'
      });
    }
  }
});