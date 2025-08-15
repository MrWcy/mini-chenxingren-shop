// pages/detail/detail.js
const auth = require('../../utils/auth');
const routerGuard = require('../../utils/router-guard');
const config = require('../../utils/config');

Page({
  data: {
    productId: null,
    goodsInfo: {},
    skuList: [],
    loading: true,
    selectedSpecs: {},
    quantity: 1,
    showSpecPopup: false,
    currentAction: '', // 'cart' 或 'buy'
    currentPrice: null, // 当前选中SKU的价格
    currentStock: null, // 当前选中SKU的库存
    updateTimer: null, // 防抖定时器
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
      this.setData({ productId: id });
      this.loadGoodsDetail(id);
    } else {
      wx.showToast({
        title: '商品ID不能为空',
        icon: 'none'
      });
      // 延迟返回上一页
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }
  },

  // 重新加载商品信息
  onRetry() {
    const { productId } = this.data;
    if (productId) {
      this.loadGoodsDetail(productId);
    }
  },

  loadGoodsDetail(id) {
    console.log('加载商品详情:', id);
    this.setData({ loading: true });
    
    // 只获取商品详情，SKU数据在规格弹窗弹出时获取
    this.fetchProductDetail(id).then(productDetail => {
      // 处理商品详情数据，适配新的API返回格式
      const processedGoodsInfo = this.processProductData(productDetail);
      
      this.setData({
        goodsInfo: processedGoodsInfo,
        loading: false
      });
    }).catch(error => {
      console.error('加载商品信息失败:', error);
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      });
      this.setData({ loading: false });
    });
  },

  // 处理商品数据，适配新的API返回格式
  processProductData(productData) {
    // 处理主图
    const mainImage = productData.mainImage ? productData.mainImage.trim() : '';
    
    // 处理详情图片数组
    let detailImages = [];
    if (productData.detailImages && Array.isArray(productData.detailImages)) {
      detailImages = productData.detailImages.map(img => img.trim()).filter(img => img);
    }

    // 处理规格数据并建立键名映射
    let specs = [];
    let specKeyMap = {}; // 中文名称到英文key的映射
    
    if (productData.specConfig && productData.specConfig.specs) {
      specs = productData.specConfig.specs.map(spec => {
        // 建立中文名称到英文key的映射
        specKeyMap[spec.name] = spec.key;
        return {
          name: spec.name,
          key: spec.key,
          options: spec.values || []
        };
      });
    } else if (productData.specInfo && productData.specInfo.specs) {
      specs = productData.specInfo.specs.map(spec => {
        // 如果没有key字段，使用name作为key
        const key = spec.key || spec.name;
        specKeyMap[spec.name] = key;
        return {
          name: spec.name,
          key: key,
          options: spec.values || []
        };
      });
    }

    return {
      id: productData.id,
      title: productData.name || '商品名称',
      price: productData.basePrice || '0.00',
      originPrice: productData.originPrice || null,
      description: productData.description || '暂无描述',
      mainImage: mainImage,
      detailImages: detailImages,
      specs: specs,
      specKeyMap: specKeyMap, // 添加键名映射
      sales: productData.salesCount || 0,
      stock: productData.stock || 0,
      brand: productData.brand,
      status: productData.status
    };
  },

  // 获取商品详情
  fetchProductDetail(id) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: config.buildApiUrl(`/api/products/${id}`),
        method: 'GET',
        header: {
          'content-type': 'application/json'
        },
        success: (res) => {
          if (res.statusCode === 200 && res.data.success) {
            resolve(res.data.data);
          } else {
            reject(new Error(res.data.message || '获取商品详情失败'));
          }
        },
        fail: (error) => {
          reject(error);
        }
      });
    });
  },

  // 获取商品关联SKU
  fetchProductSkus(id) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: config.buildApiUrl(`/api/products/${id}/skus`),
        method: 'GET',
        header: {
          'content-type': 'application/json'
        },
        success: (res) => {
          if (res.statusCode === 200 && res.data.success) {
            resolve(res.data.data || []);
          } else {
            reject(new Error(res.data.message || '获取SKU信息失败'));
          }
        },
        fail: (error) => {
          reject(error);
        }
      });
    });
  },

  onSpecClick() {
    this.showSpecPopupWithSkus('spec');
  },

  onAddToCart() {
    // 检查登录状态
    auth.checkLogin({
      content: '加入购物车需要登录，是否前往登录？',
      success: (userInfo) => {
        // 已登录，显示规格选择弹窗
        this.showSpecPopupWithSkus('cart');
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
        this.showSpecPopupWithSkus('buy');
      },
      fail: (reason) => {
        console.log('用户未登录或取消登录:', reason);
      }
    });
  },

  // 显示规格弹窗并获取SKU数据
  showSpecPopupWithSkus(action) {
    // 初始化价格和库存信息
    const priceStockInfo = this.calculatePriceAndStock({});
    
    // 先显示弹窗
    this.setData({
      showSpecPopup: true,
      currentAction: action,
      currentPrice: priceStockInfo.price,
      currentStock: priceStockInfo.stock,
      selectedSpecs: {} // 重置规格选择
    });
    
    // 如果还没有SKU数据，则获取
    if (!this.data.skuList || this.data.skuList.length === 0) {
      this.fetchProductSkus(this.data.productId).then(skuList => {
        console.log('获取到的SKU数据:', skuList);
        console.log('SKU数据长度:', skuList.length);
        if (skuList.length > 0) {
          console.log('第一个SKU的price字段:', skuList[0].price, '类型:', typeof skuList[0].price);
          console.log('第一个SKU完整数据:', skuList[0]);
        }
        
        this.setData({
          skuList: skuList
        });
        
        // 获取SKU数据后，重新计算价格区间
        const updatedPriceStockInfo = this.calculatePriceAndStock({});
        console.log('重新计算的价格信息:', updatedPriceStockInfo);
        this.setData({
          currentPrice: updatedPriceStockInfo.price,
          currentStock: updatedPriceStockInfo.stock
        });
      }).catch(error => {
        console.error('获取SKU数据失败:', error);
        wx.showToast({
          title: '获取规格信息失败',
          icon: 'none'
        });
      });
    }
  },

  onSpecClose() {
    this.setData({
      showSpecPopup: false,
      currentPrice: null,
      currentStock: null,
      selectedSpecs: {}
    });
  },

  onSpecSelect(event) {
    const { spec, option } = event.currentTarget.dataset;
    const { goodsInfo } = this.data;
    const selectedSpecs = { ...this.data.selectedSpecs };
    
    // 检查是否按顺序选择规格
    const specs = goodsInfo.specs || [];
    const currentSpecIndex = specs.findIndex(s => s.name === spec);
    
    // 如果不是第一个规格，检查前面的规格是否已选择
    if (currentSpecIndex > 0) {
      for (let i = 0; i < currentSpecIndex; i++) {
        if (!selectedSpecs[specs[i].name]) {
          wx.showToast({
            title: `请先选择${specs[i].name}`,
            icon: 'none'
          });
          return;
        }
      }
    }
    
    selectedSpecs[spec] = option;
    
    // 如果选择了非最后一个规格，清空后续规格的选择
    if (currentSpecIndex < specs.length - 1) {
      for (let i = currentSpecIndex + 1; i < specs.length; i++) {
        delete selectedSpecs[specs[i].name];
      }
    }
    
    // 使用防抖机制更新数据，避免频繁更新导致页面闪烁
    this.debouncedUpdateSpecs(selectedSpecs);
  },

  // 根据选择的规格计算价格和库存信息（不直接更新页面数据）
  calculatePriceAndStock(selectedSpecs) {
    const { skuList, goodsInfo } = this.data;
    
    if (!skuList || skuList.length === 0) {
      return {
        price: goodsInfo.price || null,
        stock: goodsInfo.stock || null
      };
    }
    console.log('calculatePriceAndStock: selectedSpecs:', selectedSpecs);
    console.log('calculatePriceAndStock: specKeyMap:', goodsInfo.specKeyMap);

    
    // 如果没有选择任何规格，显示所有SKU的价格区间
    if (Object.keys(selectedSpecs).length === 0) {
      console.log('没有选择规格，显示价格区间');
      return this.showAllSkuPriceRange(skuList, goodsInfo);
    }
    
    // 查找完全匹配的SKU
    const matchingSku = this.findMatchingSku(selectedSpecs, skuList);
    console.log('matchingSku:', matchingSku);
    
    if (matchingSku) {
      // 找到完全匹配的SKU，返回当前价格和库存
      console.log('找到完全匹配的SKU，价格:', matchingSku.price, '类型:', typeof matchingSku.price);
      console.log('完整的matchingSku对象:', matchingSku);
      
      // 确保price字段存在且不为undefined
      const price = matchingSku.price !== undefined ? matchingSku.price : null;
      const stock = matchingSku.stock !== undefined ? matchingSku.stock : null;
      
      console.log('处理后的价格:', price, '库存:', stock);
      
      return {
        price: price,
        stock: stock
      };
    } else {
      // 没有完全匹配的SKU，根据已选择的规格筛选可能的SKU
      const possibleSkus = this.filterPossibleSkus(selectedSpecs, skuList);
      
      if (possibleSkus.length > 0) {
        // 显示可能SKU的价格区间
        const prices = possibleSkus.map(sku => parseFloat(sku.price)).filter(price => !isNaN(price));
        const stocks = possibleSkus.map(sku => sku.stock || 0);
        
        if (prices.length > 0) {
          const minPrice = Math.min(...prices);
          const maxPrice = Math.max(...prices);
          const totalStock = Math.max(...stocks);
          
          let priceDisplay;
          if (minPrice === maxPrice) {
            priceDisplay = minPrice.toFixed(2);
          } else {
            priceDisplay = `${minPrice.toFixed(2)}-${maxPrice.toFixed(2)}`;
          }
          
          return {
            price: priceDisplay,
            stock: totalStock
          };
        }
      }
      
      // 没有可能的SKU，返回基础价格
      return {
        price: goodsInfo.price || null,
        stock: goodsInfo.stock || null
      };
    }
  },

  // 显示所有SKU的价格区间
  showAllSkuPriceRange(skuList, goodsInfo) {
    const prices = skuList.map(sku => parseFloat(sku.price)).filter(price => !isNaN(price));
    const stocks = skuList.map(sku => sku.stock || 0);
    
    if (prices.length > 0) {
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);
      const totalStock = Math.max(...stocks);
      
      let priceDisplay;
      if (minPrice === maxPrice) {
        priceDisplay = minPrice.toFixed(2);
      } else {
        priceDisplay = `${minPrice.toFixed(2)}-${maxPrice.toFixed(2)}`;
      }
      
      return {
        price: priceDisplay,
        stock: totalStock
      };
    } else {
      // 如果SKU价格数据有问题，回退到商品基础价格
      return {
        price: goodsInfo.price || null,
        stock: goodsInfo.stock || null
      };
    }
  },

  // 防抖更新规格选择
  debouncedUpdateSpecs(selectedSpecs) {
    // 清除之前的定时器
    if (this.data.updateTimer) {
      clearTimeout(this.data.updateTimer);
    }
    
    // 立即更新选中的规格和价格库存信息
    const priceStockInfo = this.calculatePriceAndStock(selectedSpecs);
    this.setData({
      selectedSpecs,
      currentPrice: priceStockInfo.price,
      currentStock: priceStockInfo.stock
    });
    
    // 设置新的定时器，用于清理定时器状态
    const timer = setTimeout(() => {
      this.setData({
        updateTimer: null
      });
    }, 100); // 100ms 防抖延迟
    
    this.setData({
      updateTimer: timer
    });
  },

  // 根据选择的规格更新价格和库存信息
  updatePriceAndStock(selectedSpecs) {
    const priceStockInfo = this.calculatePriceAndStock(selectedSpecs);
    
    this.setData({
      currentPrice: priceStockInfo.price,
      currentStock: priceStockInfo.stock
    });
  },

  // 根据已选择的规格筛选可能的SKU
  filterPossibleSkus(selectedSpecs, skuList) {
    // 获取规格键名映射
    const { goodsInfo } = this.data;
    const specKeyMap = goodsInfo.specKeyMap || {};
    
    return skuList.filter(sku => {
      // 检查SKU是否包含所有已选择的规格
      for (const [chineseName, specValue] of Object.entries(selectedSpecs)) {
        // 将中文规格名称映射为英文键名
        const englishKey = specKeyMap[chineseName] || chineseName;
        // 统一使用specValues字段，与findMatchingSku方法保持一致
        if (!sku.specValues || sku.specValues[englishKey] !== specValue) {
          return false;
        }
      }
      return true;
    });
  },

  // 显示价格区间
  showPriceRange() {
    const { skuList, goodsInfo } = this.data;
    
    if (!skuList || skuList.length === 0) {
      // 如果没有SKU数据，显示商品基础价格
      this.setData({
        currentPrice: goodsInfo.price || null,
        currentStock: goodsInfo.stock || null
      });
      return;
    }
    
    // 获取所有SKU的价格
    const prices = skuList.map(sku => parseFloat(sku.price)).filter(price => !isNaN(price));
    const stocks = skuList.map(sku => sku.stock || 0);
    
    if (prices.length > 0) {
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);
      const totalStock = Math.max(...stocks);
      
      let priceDisplay;
      if (minPrice === maxPrice) {
        priceDisplay = minPrice.toFixed(2);
      } else {
        priceDisplay = `${minPrice.toFixed(2)}-${maxPrice.toFixed(2)}`;
      }
      
      this.setData({
        currentPrice: priceDisplay,
        currentStock: totalStock
      });
    } else {
      // 如果SKU价格数据有问题，回退到商品基础价格
      this.setData({
        currentPrice: goodsInfo.price || null,
        currentStock: goodsInfo.stock || null
      });
    }
  },

  onQuantityChange(event) {
    const newQuantity = event.detail;
    this.setData({
      quantity: newQuantity
    });
    
    // 检查新数量是否超过当前库存
    const { currentStock } = this.data;
    if (currentStock !== null && newQuantity > currentStock) {
      wx.showToast({
        title: `库存不足，仅剩${currentStock}件`,
        icon: 'none'
      });
    }
  },

  onSpecConfirm() {
    const { currentAction, selectedSpecs, quantity, goodsInfo, skuList, currentStock } = this.data;
    
    // 检查当前库存是否足够
    if (currentStock !== null && currentStock <= 0) {
      wx.showToast({
        title: '当前规格暂时缺货',
        icon: 'none'
      });
      return;
    }
    
    if (currentStock !== null && quantity > currentStock) {
      wx.showToast({
        title: `库存不足，仅剩${currentStock}件`,
        icon: 'none'
      });
      return;
    }
    
    // 规格选择是可选的，不强制要求选择所有规格
    // 根据选择的规格查找对应的SKU
    const selectedSku = this.findMatchingSku(selectedSpecs, skuList);
    
    if (selectedSku) {
      // 再次检查SKU的具体库存（双重保险）
      if (selectedSku.stock < quantity) {
        wx.showToast({
          title: `库存不足，仅剩${selectedSku.stock}件`,
          icon: 'none'
        });
        return;
      }
    } else if (Object.keys(selectedSpecs).length > 0) {
      // 如果选择了规格但没有找到匹配的SKU，提示用户
      wx.showToast({
        title: '所选规格暂时缺货',
        icon: 'none'
      });
      return;
    }

    // 获取用户信息
    const userInfo = auth.getUserInfo();
    
    if (currentAction === 'cart') {
      // 处理加入购物车逻辑
      this.handleAddToCart(userInfo, selectedSpecs, quantity, selectedSku);
    } else if (currentAction === 'buy') {
      // 处理立即购买逻辑
      this.handleBuyNow(userInfo, selectedSpecs, quantity, selectedSku);
    }

    this.setData({
      showSpecPopup: false
    });
  },

  // 根据选择的规格查找匹配的SKU
  findMatchingSku(selectedSpecs, skuList) {
    if (!skuList || skuList.length === 0) {
      return null;
    }
    
    const selectedSpecKeys = Object.keys(selectedSpecs);
    console.log('findMatchingSku: selectedSpecs:', selectedSpecs);
    console.log('findMatchingSku: selectedSpecKeys:', selectedSpecKeys);
    
    // 如果没有选择任何规格，返回null
    if (selectedSpecKeys.length === 0) {
      return null;
    }
    
    // 获取规格键名映射
    const { goodsInfo } = this.data;
    const specKeyMap = goodsInfo.specKeyMap || {};
    console.log('findMatchingSku: specKeyMap:', specKeyMap);
    
    const result = skuList.find(sku => {
      // 检查SKU的规格是否与选择的规格完全匹配
      if (!sku.specValues) {
        console.log('findMatchingSku: SKU没有specValues:', sku.id);
        return false;
      }
      
      const skuSpecKeys = Object.keys(sku.specValues);
      console.log(`findMatchingSku: SKU ${sku.id} specValues:`, sku.specValues, 'skuSpecKeys:', skuSpecKeys);
      
      // 检查是否完全匹配：选择的规格数量必须等于SKU的规格数量，且每个规格值都匹配
      if (skuSpecKeys.length === selectedSpecKeys.length) {
        const isMatch = selectedSpecKeys.every(chineseName => {
          // 将中文规格名称映射为英文键名
          const englishKey = specKeyMap[chineseName] || chineseName;
          console.log(`findMatchingSku: 检查规格 ${chineseName} -> ${englishKey}`);
          
          const match = sku.specValues[englishKey] === selectedSpecs[chineseName];
          console.log(`findMatchingSku: 检查规格 ${chineseName}(${englishKey}): SKU值=${sku.specValues[englishKey]}, 选择值=${selectedSpecs[chineseName]}, 匹配=${match}`);
          return match;
        });
        console.log(`findMatchingSku: SKU ${sku.id} 完全匹配结果:`, isMatch);
        return isMatch;
      } else {
        console.log(`findMatchingSku: SKU ${sku.id} 规格数量不匹配: SKU有${skuSpecKeys.length}个，选择了${selectedSpecKeys.length}个`);
      }
      
      return false;
    });
    
    console.log('findMatchingSku: 最终结果:', result);
    return result;
  },

  // 处理加入购物车
  handleAddToCart(userInfo, selectedSpecs, quantity, selectedSku) {
    const cartData = {
      goodsId: this.data.goodsInfo.id,
      skuId: selectedSku ? selectedSku.id : null,
      specs: selectedSpecs,
      quantity: quantity,
      price: selectedSku ? selectedSku.price : this.data.goodsInfo.price
    };
    
    // 这里可以调用加入购物车的API
    // this.addToCartApi(cartData);
    
    wx.showToast({
      title: '已加入购物车',
      icon: 'success'
    });
    
    console.log('用户', userInfo.nickName, '加入购物车:', cartData);
  },

  // 处理立即购买
  handleBuyNow(userInfo, selectedSpecs, quantity, selectedSku) {
    const orderData = {
      goodsId: this.data.goodsInfo.id,
      skuId: selectedSku ? selectedSku.id : null,
      specs: selectedSpecs,
      quantity: quantity,
      price: selectedSku ? selectedSku.price : this.data.goodsInfo.price
    };
    
    // 这里可以跳转到订单确认页面
    // wx.navigateTo({
    //   url: `/pages/order/confirm?data=${encodeURIComponent(JSON.stringify(orderData))}`
    // });
    
    wx.showToast({
      title: '立即购买',
      icon: 'success'
    });
    
    console.log('用户', userInfo.nickName, '立即购买:', orderData);
  },

  onImagePreview(event) {
    const { current } = event.currentTarget.dataset;
    const { goodsInfo } = this.data;
    
    // 构建预览图片数组：主图 + 详情图
    const previewUrls = [];
    if (goodsInfo.mainImage) {
      previewUrls.push(goodsInfo.mainImage);
    }
    if (goodsInfo.detailImages && goodsInfo.detailImages.length > 0) {
      previewUrls.push(...goodsInfo.detailImages);
    }
    
    wx.previewImage({
      current: current,
      urls: previewUrls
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
  },

  onUnload() {
    // 页面卸载时清理定时器
    if (this.data.updateTimer) {
      clearTimeout(this.data.updateTimer);
    }
  }
});