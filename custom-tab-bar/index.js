const auth = require('../utils/auth');

Component({
  data: {
    active: 0,
    list: [
      {
        pagePath: "/pages/index/index",
        text: "首页",
        icon: "wap-home-o",
        iconActive: "wap-home"
      },
      {
        pagePath: "/pages/cart/cart",
        text: "购物车",
        icon: "shopping-cart-o",
        iconActive: "shopping-cart"
      },
      {
        pagePath: "/pages/profile/profile",
        text: "我的",
        icon: "user-o",
        iconActive: "user"
      }
    ]
  },
  methods: {
    onChange(event) {
      const targetIndex = event.detail;
      const targetPage = this.data.list[targetIndex];
      
      // 检查是否需要登录的页面
      const protectedPages = ['/pages/cart/cart', '/pages/profile/profile'];
      
      if (protectedPages.includes(targetPage.pagePath)) {
        // 检查登录状态
        if (!auth.isLoggedIn()) {
          // 未登录，显示登录提示
          wx.showModal({
            title: '需要登录',
            content: '访问此页面需要先登录，是否前往登录？',
            confirmText: '去登录',
            cancelText: '取消',
            success: (res) => {
              if (res.confirm) {
                // 保存原始跳转路径，登录后可以回到原页面
                wx.setStorageSync('redirectUrl', targetPage.pagePath);
                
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
              // 如果用户取消，保持当前Tab状态不变
            }
          });
          return;
        }
      }
      
      // 跳转到对应页面
      wx.switchTab({
        url: targetPage.pagePath
      });
    },
    init() {
      const pages = getCurrentPages();
      if (pages.length === 0) {
        this.setData({ active: 0 });
        return;
      }
      
      const page = pages[pages.length - 1];
      if (!page || !page.route) {
        this.setData({ active: 0 });
        return;
      }
      
      const active = this.data.list.findIndex(item => item.pagePath === `/${page.route}`);
      this.setData({
        active: active !== -1 ? active : 0
      });
    }
  }
});