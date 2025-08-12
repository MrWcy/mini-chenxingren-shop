// pages/login/login.js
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
    
    // 获取用户授权
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (res) => {
        console.log('获取用户信息成功', res.userInfo);
        
        // 调用微信登录
        wx.login({
          success: (loginRes) => {
            console.log('登录成功', loginRes.code);
            
            // 调用云函数进行登录
            wx.cloud.callFunction({
              name: 'user',
              data: {
                action: 'login',
                userInfo: res.userInfo
              },
              success: (cloudRes) => {
                console.log('云函数调用成功', cloudRes);
                
                // 保存用户信息到本地存储
                const userInfo = {
                  ...res.userInfo,
                  openid: cloudRes.result.openid
                };
                
                wx.setStorageSync('userInfo', userInfo);
                
                // 更新全局数据
                getApp().globalData.userInfo = userInfo;
                
                // 将用户信息存储到users表中
                this.saveUserToDatabase(userInfo);
                
                wx.showToast({
                  title: '登录成功',
                  icon: 'success'
                });
                
                // 检查是否有重定向URL，登录后跳转到原页面
                setTimeout(() => {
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
                }, 1500);
              },
              fail: (err) => {
                console.error('云函数调用失败', err);
                wx.showToast({
                  title: '登录失败，请重试',
                  icon: 'none'
                });
              },
              complete: () => {
                this.setData({ loading: false });
              }
            });
          },
          fail: (err) => {
            console.error('微信登录失败', err);
            wx.showToast({
              title: '登录失败，请重试',
              icon: 'none'
            });
            this.setData({ loading: false });
          }
        });
      },
      fail: (err) => {
        console.error('获取用户信息失败', err);
        wx.showToast({
          title: '需要授权才能使用',
          icon: 'none'
        });
        this.setData({ loading: false });
      }
    });
  },

  // 将用户信息存储到users表中
  saveUserToDatabase(userInfo) {
    wx.cloud.database().collection('users').where({
      openid: userInfo.openid
    }).get({
      success: (res) => {
        if (res.data.length === 0) {
          // 用户不存在，创建新用户记录
          wx.cloud.database().collection('users').add({
            data: {
              openid: userInfo.openid,
              nickname: userInfo.nickName,
              avatarUrl: userInfo.avatarUrl,
              gender: userInfo.gender,
              country: userInfo.country,
              province: userInfo.province,
              city: userInfo.city,
              language: userInfo.language,
              createTime: new Date(),
              updateTime: new Date()
            },
            success: (addRes) => {
              console.log('用户信息保存成功', addRes);
            },
            fail: (err) => {
              console.error('用户信息保存失败', err);
            }
          });
        } else {
          // 用户已存在，更新用户信息
          wx.cloud.database().collection('users').doc(res.data[0]._id).update({
            data: {
              nickname: userInfo.nickName,
              avatarUrl: userInfo.avatarUrl,
              gender: userInfo.gender,
              country: userInfo.country,
              province: userInfo.province,
              city: userInfo.city,
              language: userInfo.language,
              updateTime: new Date()
            },
            success: (updateRes) => {
              console.log('用户信息更新成功', updateRes);
            },
            fail: (err) => {
              console.error('用户信息更新失败', err);
            }
          });
        }
      },
      fail: (err) => {
        console.error('查询用户信息失败', err);
      }
    });
  },

  // 返回首页
  goHome() {
    wx.switchTab({
      url: '/pages/index/index'
    });
  }
});