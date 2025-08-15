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
          // 未登录，直接跳转到登录页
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
          return; // 直接返回，不继续执行后续逻辑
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