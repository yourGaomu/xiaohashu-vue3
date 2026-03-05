<template>
  <div class="market-page">
    <!-- 顶部 Banner / 搜索栏 (可选) -->
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-2xl font-bold text-gray-800">二手市集</h1>
      <div class="flex-1 mx-4 max-w-md">
        <div class="relative">
          <input 
            v-model="searchKeyword"
            type="text" 
            placeholder="搜索想要的宝贝..." 
            class="w-full pl-10 pr-4 py-2 rounded-full border border-gray-200 focus:border-gray-400 focus:outline-none bg-gray-50"
            @keyup.enter="handleSearch"
          >
          <div class="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <circle cx="11" cy="11" r="8" stroke-width="2"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65" stroke-width="2"></line>
            </svg>
          </div>
        </div>
      </div>
      <button 
        @click="router.push('/market/publish')"
        class="bg-[#ff2442] text-white px-4 py-2 rounded-full text-sm font-bold hover:bg-[#e61e3a] transition-colors flex-shrink-0"
      >
        发布闲置
      </button>
    </div>

    <!-- 分类标签 -->
    <div class="flex space-x-4 mb-6 overflow-x-auto pb-2 scrollbar-hide">
      <button 
        v-for="cat in categories" 
        :key="cat.value"
        class="px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors"
        :class="activeCategory === cat.value ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'"
        @click="activeCategory = cat.value"
      >
        {{ cat.label }}
      </button>
    </div>

    <!-- 商品列表 -->
    <div v-if="loading" class="flex justify-center py-20">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
    </div>

    <div v-else-if="items.length > 0" class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      <div 
        v-for="item in items" 
        :key="item.id" 
        class="bg-white rounded-xl overflow-hidden border border-gray-100 hover:shadow-md transition-shadow cursor-pointer group"
        @click="handleItemClick(item)"
      >
        <!-- 商品图片 -->
        <div class="relative aspect-square overflow-hidden bg-gray-100">
          <img 
            :src="item.images[0]" 
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            alt="Product Image"
          />
          <div class="absolute bottom-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded backdrop-blur-sm">
            {{ item.location }}
          </div>
        </div>
        
        <!-- 商品信息 -->
        <div class="p-3">
          <h3 class="text-sm font-medium text-gray-900 line-clamp-2 mb-2 h-10">{{ item.title }}</h3>
          
          <div class="flex items-end justify-between mb-2">
            <div class="text-[#ff2442] font-bold">
              <span class="text-xs">¥</span>
              <span class="text-lg">{{ item.price }}</span>
            </div>
            <div class="text-xs text-gray-400 line-through">¥{{ item.originalPrice }}</div>
          </div>
          
          <div class="flex items-center justify-between">
            <div class="flex items-center space-x-1">
              <img :src="item.seller.avatar" class="w-4 h-4 rounded-full bg-gray-200" />
              <span class="text-xs text-gray-500 truncate max-w-[80px]">{{ item.seller.name }}</span>
            </div>
            <div class="text-xs text-gray-400 flex items-center">
              <svg class="w-3 h-3 mr-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" stroke-width="2"/>
              </svg>
              {{ item.likes }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="flex flex-col items-center justify-center py-20 text-gray-400">
      <svg class="w-16 h-16 mb-4 text-gray-200" viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" stroke-width="2" stroke-linejoin="round"/>
        <polyline points="3.27 6.96 12 12.01 20.73 6.96" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <line x1="12" y1="22.08" x2="12" y2="12" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <p>暂无商品</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import marketApi from '@/api/market'

const router = useRouter()

const categories = [
  { label: '全部', value: 'all' },
  { label: '数码', value: 'digital' },
  { label: '家居', value: 'furniture' },
  { label: '服饰', value: 'clothing' },
  { label: '游戏', value: 'game' },
  { label: '摄影', value: 'camera' },
  { label: '其他', value: 'other' }
]

const activeCategory = ref('all')
const items = ref([])
const loading = ref(false)
const searchKeyword = ref('')

const loadItems = async () => {
  loading.value = true
  try {
    const params = { 
      category: activeCategory.value,
      keyword: searchKeyword.value
    }
    const res = await marketApi.getMarketItems(params)
    if (res.data) {
      items.value = res.data
    }
  } catch (error) {
    console.error('Failed to load market items:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  loadItems()
}

const handleItemClick = (item) => {
  console.log('Clicked item:', item)
  router.push(`/market/${item.id}`)
}

watch(activeCategory, () => {
  loadItems()
})

onMounted(() => {
  loadItems()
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
