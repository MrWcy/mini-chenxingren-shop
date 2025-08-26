// index.js
const auth = require('../../utils/auth');
const { callCloudService } = require('../../utils/config');

Page({
  data: {
    goodsList: [],
    loading: false,
    finished: false,
    currentPage: 1,
    pageSize: 10
  },
  async onLoad() {
    // 确认已经在 onLaunch 中调用过 wx.cloud.init 初始化环境
    // 加载商品数据
    this.loadProducts(true);
  },
  onShow() {
    // 初始化自定义tabBar
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().init();
    }
  },

  onPullDownRefresh() {
    // 下拉刷新
    this.loadProducts(true, true);
  },
  onReachBottom() {
    if (this.data.finished || this.data.loading) return;
    
    // 加载下一页数据
    this.loadProducts(false);
  },

  // 加载商品数据
  loadProducts(isRefresh = false, isPullRefresh = false) {
    if (this.data.loading) return;
    
    this.setData({ loading: true });
    
    const page = isRefresh ? 1 : this.data.currentPage + 1;
    
    callCloudService(`/api/products?page=${page}&pageSize=${this.data.pageSize}`, 'GET').then((res) => {
      if (res.data && res.data.success) {
        // 修复：实际API返回的是 {success, data: [products], count} 格式
        const productList = res.data.data;
        const total = res.data.count;
        
        // 转换数据格式以适配现有UI
        const formattedList = productList.map(item => ({
          id: item.id,
          title: item.name,
          price: parseFloat(item.basePrice),
          originPrice: parseFloat(item.basePrice) * 1.5, // 假设原价为现价的1.5倍
          sales: item.salesCount,
          image: item.mainImage,
          tag: this.getProductTag(item)
        }));
        
        const newGoodsList = isRefresh ? formattedList : [...this.data.goodsList, ...formattedList];
        const isFinished = newGoodsList.length >= total;
        
        this.setData({
          goodsList: newGoodsList,
          currentPage: page,
          finished: isFinished,
          loading: false
        });
        
        // 如果是下拉刷新，停止刷新动画
        if (isPullRefresh) {
          wx.stopPullDownRefresh();
        }
      } else {
        this.handleLoadError('获取商品数据失败', isPullRefresh);
      }
    }).catch((error) => {
      console.error('请求失败:', error);
      this.handleLoadError('网络请求失败，请检查网络连接', isPullRefresh);
    });
  },

  // 获取商品标签
  getProductTag(product) {
    if (product.salesCount > 100) {
      return '热卖';
    } else if (product.createdAt && this.isNewProduct(product.createdAt)) {
      return '新品';
    }
    return '';
  },

  // 判断是否为新品（7天内创建的商品）
  isNewProduct(createdAt) {
    const createTime = new Date(createdAt).getTime();
    const now = new Date().getTime();
    const daysDiff = (now - createTime) / (1000 * 60 * 60 * 24);
    return daysDiff <= 7;
  },

  // 处理加载错误
  handleLoadError(message, isPullRefresh = false) {
    this.setData({ loading: false });
    
    // 如果是下拉刷新，停止刷新动画
    if (isPullRefresh) {
      wx.stopPullDownRefresh();
    }
    
    wx.showToast({
      title: message,
      icon: 'none',
      duration: 2000
    });
  },
  onGoodsClick(event) {
    const { id } = event.currentTarget.dataset;
    
    // 检查登录状态，未登录时直接跳转到登录页
    auth.checkLogin({
      success: (userInfo) => {
        // 已登录，跳转到商品详情页
        wx.navigateTo({
          url: `/pages/detail/detail?id=${id}`
        });
      },
      fail: (reason) => {
        console.log('用户未登录，已自动跳转到登录页:', reason);
      }
    });
  },

  onAddToCart(event) {
    const { id } = event.currentTarget.dataset;
    
    // 检查登录状态，未登录时直接跳转到登录页
    auth.checkLogin({
      success: (userInfo) => {
        // 已登录，执行加入购物车逻辑
        this.addToCartAction(id, userInfo);
      },
      fail: (reason) => {
        console.log('用户未登录，已自动跳转到登录页:', reason);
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
