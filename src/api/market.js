import axios from '@/axios'

// 模拟数据
const mockItems = [
  {
    id: 1,
    title: 'iPhone 14 Pro Max 256GB 暗夜紫',
    price: 6500,
    originalPrice: 8999,
    description: '换新手机了，出闲置。成色99新，电池健康95%，无拆无修，箱说全。',
    images: ['https://images.unsplash.com/photo-1678652197831-2d180705cd2c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'],
    seller: {
      id: 101,
      name: '数码发烧友',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix'
    },
    category: 'digital',
    location: '北京',
    createTime: '2023-10-25T10:00:00Z',
    likes: 12,
    views: 345
  },
  {
    id: 2,
    title: '宜家书桌，白色，九成新',
    price: 150,
    originalPrice: 399,
    description: '搬家带不走，低价出。自提，坐标朝阳区。',
    images: ['https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'],
    seller: {
      id: 102,
      name: '爱生活的喵',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Bella'
    },
    category: 'furniture',
    location: '上海',
    createTime: '2023-10-24T15:30:00Z',
    likes: 5,
    views: 120
  },
  {
    id: 3,
    title: 'Sony WH-1000XM4 降噪耳机',
    price: 1200,
    originalPrice: 2299,
    description: '音质超棒，降噪无敌。买来用的不多，耳罩有点磨损，其他功能正常。',
    images: ['https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'],
    seller: {
      id: 103,
      name: '音乐达人',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jack'
    },
    category: 'digital',
    location: '广州',
    createTime: '2023-10-23T09:15:00Z',
    likes: 28,
    views: 560
  },
  {
    id: 4,
    title: '复古胶片相机 Canon AE-1',
    price: 1800,
    originalPrice: 3000,
    description: '经典机型，快门清脆，测光准确。送两卷胶卷。',
    images: ['https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'],
    seller: {
      id: 104,
      name: '光影记录者',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sophie'
    },
    category: 'camera',
    location: '杭州',
    createTime: '2023-10-22T14:20:00Z',
    likes: 45,
    views: 890
  },
  {
    id: 5,
    title: 'Nike Air Jordan 1 芝加哥',
    price: 2500,
    originalPrice: 1299,
    description: '全新未穿，42码。抽签中的，毒APP鉴定为真。',
    images: ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'],
    seller: {
      id: 105,
      name: 'SneakerHead',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Max'
    },
    category: 'clothing',
    location: '成都',
    createTime: '2023-10-21T11:00:00Z',
    likes: 88,
    views: 1200
  },
  {
    id: 6,
    title: 'Switch 游戏机 动森限定版',
    price: 1600,
    originalPrice: 2099,
    description: '箱说全，屏幕贴膜，无划痕。带动森游戏卡带。',
    images: ['https://images.unsplash.com/photo-1578303512597-81e6cc155b3e?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'],
    seller: {
      id: 106,
      name: '游戏玩家小王',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Lily'
    },
    category: 'game',
    location: '深圳',
    createTime: '2023-10-20T16:45:00Z',
    likes: 32,
    views: 450
  }
]

// 模拟 API 延迟
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms))

export default {
  // 获取商品列表
  async getMarketItems(params) {
    await delay(500) // 模拟网络延迟
    console.log('Fetching market items with params:', params)
    
    // 简单的过滤逻辑
    let filteredItems = [...mockItems]
    if (params && params.category && params.category !== 'all') {
      filteredItems = filteredItems.filter(item => item.category === params.category)
    }

    if (params && params.keyword) {
      const lowerKeyword = params.keyword.toLowerCase()
      filteredItems = filteredItems.filter(item => 
        item.title.toLowerCase().includes(lowerKeyword) || 
        item.description.toLowerCase().includes(lowerKeyword)
      )
    }
    
    // 实际项目中应该调用 axios
    // return axios.get('/market/items', { params })
    return { data: filteredItems }
  },

  // 获取商品详情
  async getMarketItemDetail(id) {
    await delay(300)
    const item = mockItems.find(item => item.id == id)
    // return axios.get(`/market/items/${id}`)
    return { data: item }
  },

  // 发布商品
  async createMarketItem(data) {
    await delay(800)
    const newItem = {
      id: mockItems.length + 1,
      ...data,
      createTime: new Date().toISOString(),
      likes: 0,
      views: 0,
      seller: {
        id: 999, // 当前用户ID
        name: '我',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Me'
      }
    }
    mockItems.unshift(newItem)
    // return axios.post('/market/items', data)
    return { data: newItem }
  }
}
