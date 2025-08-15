// 云函数入口文件
const cloud = require('wx-server-sdk')
const axios = require('axios')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV }) // 使用当前云环境

// 外部API基础URL
const API_BASE_URL = 'https://de5e0a7.r37.cpolar.top'

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { action, userInfo, code } = event

  try {
    switch (action) {
      case 'login':
        return await handleLogin(wxContext, userInfo)
      case 'getUserInfo':
        return await getUserInfo(wxContext.OPENID)
      default:
        // 默认返回用户基本信息
        return {
          openid: wxContext.OPENID,
          appid: wxContext.APPID,
          unionid: wxContext.UNIONID,
        }
    }
  } catch (error) {
    console.error('云函数执行错误:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

// 处理用户登录
async function handleLogin(wxContext, userInfo) {
  console.log('handleLogin', wxContext, userInfo)
  const openid = wxContext.OPENID
  const unionid = wxContext.UNIONID
  
  if (!openid) {
    throw new Error('获取用户openid失败')
  }

  try {
    // 先尝试获取用户信息
    const existingUser = await getUserInfoFromAPI(openid)
    
    if (existingUser.success) {
      // 用户已存在，直接返回
      return {
        success: true,
        isNewUser: false,
        userInfo: existingUser.userInfo,
        openid: openid
      }
    } else {
      // 用户不存在，创建新用户
      const userData = {
        openid: openid,
        unionid: unionid || '',
        nickname: userInfo?.nickName || '微信用户',
        avatarUrl: userInfo?.avatarUrl || '',
        gender: userInfo?.gender || 0,
        phone: '',
        email: '',
        birthday: ''
      }
      
      const createResult = await createUserViaAPI(userData)
      
      if (createResult.success) {
        return {
          success: true,
          isNewUser: true,
          userInfo: createResult.userInfo,
          openid: openid
        }
      } else {
        throw new Error('创建用户失败: ' + createResult.message)
      }
    }
  } catch (error) {
    console.error('处理用户登录失败:', error)
    throw new Error('登录处理失败: ' + error.message)
  }
}

// 获取用户信息
async function getUserInfo(openid) {
  if (!openid) {
    throw new Error('openid不能为空')
  }

  return await getUserInfoFromAPI(openid)
}

// 通过API获取用户信息
async function getUserInfoFromAPI(openid) {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/users`, {
      params: { openid: openid },
      timeout: 10000
    })
    
    if (response.data && response.data.success) {
      return {
        success: true,
        userInfo: response.data.data
      }
    } else {
      return {
        success: false,
        message: response.data?.message || '用户不存在'
      }
    }
  } catch (error) {
    console.error('获取用户信息失败:', error)
    if (error.response && error.response.status === 404) {
      return {
        success: false,
        message: '用户不存在'
      }
    }
    throw new Error('获取用户信息失败: ' + error.message)
  }
}

// 通过API创建用户
async function createUserViaAPI(userData) {
  try {
    const response = await axios.post(`${API_BASE_URL}/api/users`, userData, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 10000
    })
    
    if (response.data && response.data.success) {
      return {
        success: true,
        userInfo: response.data.data
      }
    } else {
      return {
        success: false,
        message: response.data?.message || '创建用户失败'
      }
    }
  } catch (error) {
    console.error('创建用户失败:', error)
    return {
      success: false,
      message: '创建用户失败: ' + error.message
    }
  }
}