// pages/detail/detail.js
const auth = require('../../utils/auth');
const routerGuard = require('../../utils/router-guard');

Page({
  data: {
    goodsInfo: {
      id: 1,
      title: '高品质商品',
      price: 299.99,
      originPrice: 399.99,
      sales: 1000,
      images: [
        'https://img.yzcdn.cn/vant/ipad.jpeg',
        'https://img.yzcdn.cn/vant/apple-1.jpg',
        'https://img.yzcdn.cn/vant/apple-2.jpg'
      ],
      description: '这是一款高品质的商品，采用优质材料制作，工艺精良，性价比极高。',
      specs: [
        {
          name: '颜色',
          options: ['白色', '黑色', '蓝色']
        },
        {
          name: '尺寸',
          options: ['S', 'M', 'L', 'XL']
        }
      ]
    },
    selectedSpecs: {},
    quantity: 1,
    showSpecPopup: false,
    currentAction: '', // 'cart' 或 'buy'
    comments: [
      {
        id: 1,
        user: '用户1',
        avatar: 'https://img.yzcdn.cn/vant/cat.jpeg',
        rating: 5,
        content: '商品质量很好，物流很快，非常满意！',
        images: ['https://img.yzcdn.cn/vant/apple-1.jpg'],
        time: '2024-01-15'
      },
      {
        id: 2,
        user: '用户2',
        avatar: 'https://img.yzcdn.cn/vant/cat.jpeg',
        rating: 4,
        content: '性价比不错，推荐购买。',
        images: [],
        time: '2024-01-14'
      }
    ],
    questions: [
      {
        id: 1,
        question: '这个商品的材质是什么？',
        answer: '采用优质环保材料制作，安全无害。',
        time: '2024-01-13'
      },
      {
        id: 2,
        question: '发货时间大概多久？',
        answer: '一般1-3个工作日内发货。',
        time: '2024-01-12'
      }
    ]
  },

  onLoad(options) {
    // 使用路由守卫检查页面访问权限
    routerGuard.guardPageLoad(this, 'pages/detail/detail');
    
    const { id } = options;
    if (id) {
      this.loadGoodsDetail(id);
    }
  },

  loadGoodsDetail(id) {
    // 模拟加载商品详情
    console.log('加载商品详情:', id);
  },

  onSpecClick() {
    this.setData({
      showSpecPopup: true,
      currentAction: 'spec'
    });
  },

  onAddToCart() {
    // 检查登录状态
    auth.checkLogin({
      content: '加入购物车需要登录，是否前往登录？',
      success: (userInfo) => {
        // 已登录，显示规格选择弹窗
        this.setData({
          showSpecPopup: true,
          currentAction: 'cart'
        });
      },
      fail: (reason) => {
        console.log('用户未登录或取消登录:', reason);
      }
    });
  },

  onBuyNow() {
    // 检查登录状态
    auth.checkLogin({
      content: '立即购买需要登录，是否前往登录？',
      success: (userInfo) => {
        // 已登录，显示规格选择弹窗
        this.setData({
          showSpecPopup: true,
          currentAction: 'buy'
        });
      },
      fail: (reason) => {
        console.log('用户未登录或取消登录:', reason);
      }
    });
  },

  onSpecClose() {
    this.setData({
      showSpecPopup: false
    });
  },

  onSpecSelect(event) {
    const { spec, option } = event.currentTarget.dataset;
    const selectedSpecs = { ...this.data.selectedSpecs };
    selectedSpecs[spec] = option;
    this.setData({
      selectedSpecs
    });
  },

  onQuantityChange(event) {
    this.setData({
      quantity: event.detail
    });
  },

  onSpecConfirm() {
    const { currentAction, selectedSpecs, quantity, goodsInfo } = this.data;
    
    // 检查是否选择了所有规格
    const requiredSpecs = goodsInfo.specs.length;
    const selectedCount = Object.keys(selectedSpecs).length;
    
    if (selectedCount < requiredSpecs) {
      wx.showToast({
        title: '请选择完整规格',
        icon: 'none'
      });
      return;
    }

    // 获取用户信息
    const userInfo = auth.getUserInfo();
    
    if (currentAction === 'cart') {
      // 处理加入购物车逻辑
      this.handleAddToCart(userInfo, selectedSpecs, quantity);
    } else if (currentAction === 'buy') {
      // 处理立即购买逻辑
      this.handleBuyNow(userInfo, selectedSpecs, quantity);
    }

    this.setData({
      showSpecPopup: false
    });
  },

  // 处理加入购物车
  handleAddToCart(userInfo, selectedSpecs, quantity) {
    wx.showToast({
      title: '已加入购物车',
      icon: 'success'
    });
    
    console.log('用户', userInfo.nickName, '加入购物车:', {
      goodsId: this.data.goodsInfo.id,
      specs: selectedSpecs,
      quantity: quantity
    });
  },

  // 处理立即购买
  handleBuyNow(userInfo, selectedSpecs, quantity) {
    wx.showToast({
      title: '立即购买',
      icon: 'success'
    });
    
    console.log('用户', userInfo.nickName, '立即购买:', {
      goodsId: this.data.goodsInfo.id,
      specs: selectedSpecs,
      quantity: quantity
    });
  },

  onImagePreview(event) {
    const { current } = event.currentTarget.dataset;
    wx.previewImage({
      current: current,
      urls: this.data.goodsInfo.images
    });
  },

  onCommentImagePreview(event) {
    const { urls, current } = event.currentTarget.dataset;
    wx.previewImage({
      current: current,
      urls: urls
    });
  },

  onShare() {
    wx.showShareMenu({
      withShareTicket: true
    });
  },

  onCollect() {
    // 检查登录状态
    auth.checkLogin({
      content: '收藏商品需要登录，是否前往登录？',
      success: (userInfo) => {
        // 已登录，执行收藏逻辑
        wx.showToast({
          title: '已收藏',
          icon: 'success'
        });
        
        console.log('用户', userInfo.nickName, '收藏商品:', this.data.goodsInfo.id);
      },
      fail: (reason) => {
        console.log('用户未登录或取消登录:', reason);
      }
    });
  }
});