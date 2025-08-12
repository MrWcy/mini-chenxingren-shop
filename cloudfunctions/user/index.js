// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV }) // 使用当前云环境

const db = cloud.database()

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
  const openid = wxContext.OPENID
  
  if (!openid) {
    throw new Error('获取用户openid失败')
  }

  try {
    // 查询用户是否已存在
    const userQuery = await db.collection('sys_user').where({
      openid: openid
    }).get()

    const now = new Date()
    const userData = {
      openid: openid,
      nickName: userInfo?.nickName || '微信用户',
      avatarUrl: userInfo?.avatarUrl || '',
      gender: userInfo?.gender || 0,
      country: userInfo?.country || '',
      province: userInfo?.province || '',
      city: userInfo?.city || '',
      language: userInfo?.language || 'zh_CN',
      lastLoginTime: now,
      updateTime: now
    }

    if (userQuery.data.length === 0) {
      // 新用户，创建记录
      userData.createTime = now
      userData.status = 1 // 1: 正常, 0: 禁用
      
      const addResult = await db.collection('sys_user').add({
        data: userData
      })
      
      return {
        success: true,
        isNewUser: true,
        userId: addResult._id,
        userInfo: userData,
        openid: openid
      }
    } else {
      // 老用户，更新登录时间
      const userId = userQuery.data[0]._id
      
      await db.collection('sys_user').doc(userId).update({
        data: {
          lastLoginTime: now,
          updateTime: now,
          // 更新用户信息
          nickName: userInfo?.nickName || userQuery.data[0].nickName,
          avatarUrl: userInfo?.avatarUrl || userQuery.data[0].avatarUrl
        }
      })
      
      return {
        success: true,
        isNewUser: false,
        userId: userId,
        userInfo: { ...userQuery.data[0], ...userData },
        openid: openid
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

  try {
    const userQuery = await db.collection('sys_user').where({
      openid: openid
    }).get()

    if (userQuery.data.length === 0) {
      return {
        success: false,
        message: '用户不存在'
      }
    }

    return {
      success: true,
      userInfo: userQuery.data[0]
    }
  } catch (error) {
    console.error('获取用户信息失败:', error)
    throw new Error('获取用户信息失败: ' + error.message)
  }
}