// index.js
const auth = require('../../utils/auth');

Page({
  data: {
    goodsList: [
      {
        id: 1,
        title: '商品1',
        price: 99.99,
        originPrice: 199.99,
        sales: 100,
        image: 'https://img.yzcdn.cn/vant/ipad.jpeg',
        tag: '新品'
      },
      {
        id: 2,
        title: '商品2',
        price: 199.99,
        originPrice: 299.99,
        sales: 200,
        image: 'https://img.yzcdn.cn/vant/apple-1.jpg',
        tag: '热卖'
      },
      {
        id: 3,
        title: '商品3',
        price: 99.99,
        originPrice: 199.99,
        sales: 300,
        image: 'https://img.yzcdn.cn/vant/apple-2.jpg',
        tag: '限时'
      },
      {
        id: 4,
        title: '商品4',
        price: 299.99,
        originPrice: 399.99,
        sales: 400,
        image: 'https://img.yzcdn.cn/vant/apple-3.jpg',
        tag: '热卖'
      },
      {
        id: 5,
        title: '商品5',
        price: 399.99,
        originPrice: 599.99,
        sales: 500,
        image: 'https://img.yzcdn.cn/vant/cat.jpeg',
        tag: '新品'
      },
      {
        id: 6,
        title: '商品6',
        price: 129.99,
        originPrice: 199.99,
        sales: 600,
        image: 'https://img.yzcdn.cn/vant/sand.jpg',
        tag: '限时'
      }
    ],
    loading: false,
    finished: false
  },
  onLoad() {
    // 模拟加载数据
    setTimeout(() => {
      this.setData({
        loading: false
      });
    }, 1000);
  },
  onShow() {
    // 初始化自定义tabBar
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().init();
    }
  },
  onReachBottom() {
    if (this.data.finished) return;
    
    this.setData({ loading: true });
    // 模拟加载更多数据
    setTimeout(() => {
      const newGoods = [
        {
          id: 7,
          title: '商品7',
          price: 159.99,
          originPrice: 259.99,
          sales: 700,
          image: 'https://img.yzcdn.cn/vant/cat.jpeg',
          tag: '新品'
        },
        {
          id: 8,
          title: '商品8',
          price: 259.99,
          originPrice: 359.99,
          sales: 800,
          image: 'https://img.yzcdn.cn/vant/sand.jpg',
          tag: '热卖'
        }
      ];
      
      this.setData({
        goodsList: [...this.data.goodsList, ...newGoods],
        loading: false,
        finished: true // 全部加载完成
      });
    }, 1000);
  },
  onGoodsClick(event) {
    const { id } = event.currentTarget.dataset;
    
    // 检查登录状态
    auth.checkLogin({
      content: '查看商品详情需要登录，是否前往登录？',
      success: (userInfo) => {
        // 已登录，跳转到商品详情页
        wx.navigateTo({
          url: `/pages/detail/detail?id=${id}`
        });
      },
      fail: (reason) => {
        console.log('用户未登录或取消登录:', reason);
      }
    });
  },

  onAddToCart(event) {
    const { id } = event.currentTarget.dataset;
    
    // 检查登录状态
    auth.checkLogin({
      content: '加入购物车需要登录，是否前往登录？',
      success: (userInfo) => {
        // 已登录，执行加入购物车逻辑
        this.addToCartAction(id, userInfo);
      },
      fail: (reason) => {
        console.log('用户未登录或取消登录:', reason);
      }
    });
  },

  // 执行加入购物车的具体逻辑
  addToCartAction(goodsId, userInfo) {
    // 这里可以调用云函数或其他逻辑来处理加入购物车
    wx.showToast({
      title: `商品${goodsId}已加入购物车`,
      icon: 'success'
    });
    
    console.log('用户', userInfo.nickName, '将商品', goodsId, '加入购物车');
  }
})
