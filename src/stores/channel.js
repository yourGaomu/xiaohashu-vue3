import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getAllChannel } from '@/api/channel'

export const useChannelStore = defineStore('channel', () => {
  // 存储所有频道数据
  const channels = ref([])
  
  // 默认频道数据
  const defaultChannels = [
    // { id: 0, name: '我的测试' }
  ]
  
  // 加载所有频道数据
  const loadChannels = async () => {
    try {
      const res = await getAllChannel()
      console
      if (res.success && res.data) {
        // 将默认频道和API返回的频道合并
        channels.value = [...defaultChannels, ...res.data]
      } else {
        // 如果API失败，使用默认频道
        channels.value = defaultChannels
      }
    } catch (error) {
      console.error('加载频道数据失败:', error)
      // API失败时使用默认频道
      channels.value = defaultChannels
    }
  }
  
  // 根据ID获取频道名称
  const getChannelNameById = (id) => {
    const channel = channels.value.find(item => item.id === id)
    return channel ? channel.name : ''
  }
  
  return {
    channels,
    loadChannels,
    getChannelNameById
  }
}) 