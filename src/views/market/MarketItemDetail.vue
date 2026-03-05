<template>
  <div v-if="loading" class="flex justify-center items-center h-[calc(100vh-100px)]">
    <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
  </div>

  <div v-else-if="item" class="market-detail-page max-w-5xl mx-auto py-8">
    <!-- 返回按钮 -->
    <button @click="router.back()" class="flex items-center text-gray-500 hover:text-gray-900 mb-6 transition-colors">
      <svg class="w-5 h-5 mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <path d="M19 12H5M12 19l-7-7 7-7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      返回市集
    </button>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
      <!-- 左侧：图片展示 -->
      <div class="space-y-4">
        <div class="aspect-square rounded-2xl overflow-hidden bg-gray-100 border border-gray-100">
          <img :src="activeImage" class="w-full h-full object-cover" />
        </div>
        <div class="flex space-x-2 overflow-x-auto pb-2 scrollbar-hide">
          <div 
            v-for="(img, index) in item.images" 
            :key="index"
            class="w-20 h-20 rounded-lg overflow-hidden cursor-pointer border-2 transition-all flex-shrink-0"
            :class="activeImage === img ? 'border-gray-900' : 'border-transparent hover:border-gray-300'"
            @click="activeImage = img"
          >
            <img :src="img" class="w-full h-full object-cover" />
          </div>
        </div>
      </div>

      <!-- 右侧：商品信息 -->
      <div class="flex flex-col">
        <!-- 用户信息 -->
        <div class="flex items-center justify-between mb-6 pb-6 border-b border-gray-100">
          <div class="flex items-center space-x-3 cursor-pointer hover:opacity-80 transition-opacity" @click="navigateToUser(item.seller.id)">
            <img :src="item.seller.avatar" class="w-12 h-12 rounded-full border border-gray-100" />
            <div>
              <div class="font-bold text-gray-900">{{ item.seller.name }}</div>
              <div class="text-xs text-gray-500 flex items-center mt-0.5">
                <span class="bg-green-100 text-green-700 px-1.5 py-0.5 rounded text-[10px] mr-2">信用极好</span>
                <span>发布于 {{ formatDate(item.createTime) }}</span>
              </div>
            </div>
          </div>
          <button class="text-gray-900 border border-gray-200 px-4 py-1.5 rounded-full text-sm font-medium hover:bg-gray-50 transition-colors">
            关注
          </button>
        </div>

        <!-- 价格与标题 -->
        <div class="mb-6">
          <div class="flex items-baseline mb-2">
            <span class="text-3xl font-bold text-[#ff2442] mr-2">¥{{ item.price }}</span>
            <span class="text-gray-400 line-through text-sm">¥{{ item.originalPrice }}</span>
          </div>
          <h1 class="text-2xl font-bold text-gray-900 leading-tight mb-4">{{ item.title }}</h1>
          
          <div class="flex flex-wrap gap-2 mb-4">
            <span class="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs">
              {{ getLocationName(item.location) }}
            </span>
            <span class="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs">
              {{ getCategoryName(item.category) }}
            </span>
          </div>
        </div>

        <!-- 描述 -->
        <div class="text-gray-700 leading-relaxed mb-8 whitespace-pre-line">
          {{ item.description }}
        </div>

        <!-- 底部操作栏 -->
        <div class="mt-auto flex items-center space-x-4">
          <div class="flex items-center space-x-6 mr-4">
            <button class="flex flex-col items-center text-gray-500 hover:text-gray-900 transition-colors group">
              <div class="p-2 rounded-full group-hover:bg-gray-100 mb-1 transition-colors">
                <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" stroke-width="2"/>
                </svg>
              </div>
              <span class="text-xs">想要 {{ item.likes }}</span>
            </button>
            <button class="flex flex-col items-center text-gray-500 hover:text-gray-900 transition-colors group">
              <div class="p-2 rounded-full group-hover:bg-gray-100 mb-1 transition-colors">
                <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" stroke-width="2"/>
                </svg>
              </div>
              <span class="text-xs">留言</span>
            </button>
            <button class="flex flex-col items-center text-gray-500 hover:text-gray-900 transition-colors group">
              <div class="p-2 rounded-full group-hover:bg-gray-100 mb-1 transition-colors">
                <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                  <polyline points="16 6 12 2 8 6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                  <line x1="12" y1="2" x2="12" y2="15" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </div>
              <span class="text-xs">分享</span>
            </button>
          </div>

          <button class="flex-1 bg-[#ff2442] text-white font-bold py-3 px-6 rounded-full hover:bg-[#e61e3a] transition-colors shadow-lg shadow-red-100 active:scale-95 transform transition-transform">
            我想要
          </button>
          <button class="flex-1 bg-gray-900 text-white font-bold py-3 px-6 rounded-full hover:bg-gray-800 transition-colors active:scale-95 transform transition-transform">
            立即购买
          </button>
        </div>
      </div>
    </div>
  </div>

  <div v-else class="flex flex-col justify-center items-center h-[calc(100vh-100px)] text-gray-500">
    <svg class="w-16 h-16 mb-4 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <circle cx="12" cy="12" r="10" stroke-width="2"/>
      <line x1="12" y1="8" x2="12" y2="12" stroke-width="2"/>
      <line x1="12" y1="16" x2="12.01" y2="16" stroke-width="2"/>
    </svg>
    <p>商品不存在或已被删除</p>
    <button @click="router.push('/market')" class="mt-4 text-[#ff2442] font-medium hover:underline">
      返回市集首页
    </button>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import marketApi from '@/api/market'

const route = useRoute()
const router = useRouter()
const item = ref(null)
const loading = ref(true)
const activeImage = ref('')

const categories = {
  digital: '数码',
  furniture: '家居',
  clothing: '服饰',
  game: '游戏',
  camera: '摄影',
  other: '其他'
}

const getCategoryName = (key) => categories[key] || '其他'
const getLocationName = (loc) => loc || '未知'

const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

const navigateToUser = (userId) => {
  router.push(`/user/profile/${userId}`)
}

onMounted(async () => {
  const id = route.params.id
  if (id) {
    try {
      loading.value = true
      const res = await marketApi.getMarketItemDetail(id)
      if (res.data) {
        item.value = res.data
        if (item.value.images && item.value.images.length > 0) {
          activeImage.value = item.value.images[0]
        }
      }
    } catch (error) {
      console.error('Failed to load item detail:', error)
    } finally {
      loading.value = false
    }
  }
})
</script>

<style scoped>
.scrollbar-hide::-webkit-scrollbar {
  display: none;
}
.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
