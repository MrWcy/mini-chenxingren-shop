// pages/cart/cart.js
const auth = require('../../utils/auth');
const routerGuard = require('../../utils/router-guard');

Page({
  data: {
    cartList: [
      {
        id: 1,
        title: '商品1',
        price: 99.99,
        num: 1,
        thumb: 'https://img.yzcdn.cn/vant/ipad.jpeg',
        checked: true
      },
      {
        id: 2,
        title: '商品2',
        price: 199.99,
        num: 2,
        thumb: 'https://img.yzcdn.cn/vant/apple-1.jpg',
        checked: true
      }
    ],
    checkedAll: true,
    totalPrice: 0
  },
  onLoad() {
    this.calculateTotal();
  },
  onShow() {
    this.calculateTotal();
    // 初始化自定义tabBar
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().init();
    }
  },
  onChange(event) {
    const { index } = event.currentTarget.dataset;
    const checkbox = event.detail;
    const cartList = this.data.cartList;
    cartList[index].checked = checkbox;
    this.setData({
      cartList: cartList
    });
    this.calculateTotal();
    this.checkAllStatus();
  },
  checkAllStatus() {
    const checkedAll = this.data.cartList.every(item => item.checked);
    this.setData({
      checkedAll: checkedAll
    });
  },
  onCheckAllChange(event) {
    const checked = event.detail;
    const cartList = this.data.cartList.map(item => {
      return {
        ...item,
        checked: checked
      };
    });
    this.setData({
      cartList: cartList,
      checkedAll: checked
    });
    this.calculateTotal();
  },
  onNumChange(event) {
    const { index } = event.currentTarget.dataset;
    const cartList = this.data.cartList;
    cartList[index].num = event.detail;
    this.setData({
      cartList: cartList
    });
    this.calculateTotal();
  },
  calculateTotal() {
    const cartList = this.data.cartList;
    let totalPrice = 0;
    cartList.forEach(item => {
      if (item.checked) {
        totalPrice += item.price * item.num;
      }
    });
    this.setData({
      totalPrice: totalPrice.toFixed(2)
    });
  },
  onDeleteItem(event) {
    const { index } = event.currentTarget.dataset;
    const cartList = this.data.cartList;
    cartList.splice(index, 1);
    this.setData({
      cartList: cartList
    });
    this.calculateTotal();
    this.checkAllStatus();
  },
  onSubmit() {
    // 检查登录状态
    auth.checkLogin({
      content: '结算需要登录，是否前往登录？',
      success: (userInfo) => {
        // 已登录，执行结算逻辑
        this.processCheckout(userInfo);
      },
      fail: (reason) => {
        console.log('用户未登录或取消登录:', reason);
      }
    });
  },

  // 处理结算逻辑
  processCheckout(userInfo) {
    const checkedItems = this.data.cartList.filter(item => item.checked);
    
    if (checkedItems.length === 0) {
      wx.showToast({
        title: '请选择要结算的商品',
        icon: 'none'
      });
      return;
    }
    
    wx.showToast({
      title: '结算成功',
      icon: 'success',
      duration: 2000
    });
    
    console.log('用户', userInfo.nickName, '结算商品:', checkedItems);
  }
})