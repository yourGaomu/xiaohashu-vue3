import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useUserStore = defineStore('user', () => {
  const token = ref('')
  // 主页用户信息
  const profile = ref({})

  const setProfile = (newProfile) => {
    // 兼容 id 和 userId，确保两者都有值
    if (newProfile) {
      if (newProfile.userId && !newProfile.id) {
        newProfile.id = newProfile.userId
      } else if (newProfile.id && !newProfile.userId) {
        newProfile.userId = newProfile.id
      }
    }
    profile.value = newProfile || {}
  }

  const setToken = (newToken) => {
    console.log('设置token:', newToken)
    token.value = newToken
  }

  // 退出登录
  const logout = () => {
    token.value = ''
    // 删除用户信息
    profile.value = {}
  }


  return {
    token,
    profile,
    setProfile,
    setToken,
    logout,
  }
}, 
{
  // 开启持久化
  persist: true,
})