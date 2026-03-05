<template>
  <div class="publish-page max-w-2xl mx-auto py-8 px-4">
    <div class="flex items-center justify-between mb-8">
      <h1 class="text-2xl font-bold text-gray-900">发布闲置</h1>
      <button @click="router.back()" class="text-gray-500 hover:text-gray-900">取消</button>
    </div>

    <form @submit.prevent="handleSubmit" class="space-y-6">
      <!-- 图片上传 -->
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">商品图片 (最多9张)</label>
        <div class="grid grid-cols-3 sm:grid-cols-4 gap-4">
          <div 
            v-for="(img, index) in form.images" 
            :key="index"
            class="relative aspect-square rounded-lg overflow-hidden group"
          >
            <img :src="img" class="w-full h-full object-cover" />
            <button 
              type="button"
              @click="removeImage(index)"
              class="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <line x1="18" y1="6" x2="6" y2="18" stroke-width="2" stroke-linecap="round"/>
                <line x1="6" y1="6" x2="18" y2="18" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
          </div>
          
          <button 
            type="button"
            v-if="form.images.length < 9"
            @click="handleUpload"
            class="aspect-square rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 hover:border-gray-400 hover:text-gray-500 transition-colors"
          >
            <svg class="w-8 h-8 mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M12 5v14M5 12h14" stroke-width="2" stroke-linecap="round"/>
            </svg>
            <span class="text-xs">添加图片</span>
          </button>
        </div>
        <p class="mt-1 text-xs text-gray-500">首张图片将作为封面</p>
      </div>

      <!-- 标题 -->
      <div>
        <label for="title" class="block text-sm font-medium text-gray-700 mb-1">标题</label>
        <input 
          id="title"
          v-model="form.title"
          type="text" 
          placeholder="品牌型号，如：iPhone 14 Pro Max"
          class="w-full rounded-lg border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500"
          required
        />
      </div>

      <!-- 描述 -->
      <div>
        <label for="description" class="block text-sm font-medium text-gray-700 mb-1">描述</label>
        <textarea 
          id="description"
          v-model="form.description"
          rows="4" 
          placeholder="描述宝贝的转手原因、入手渠道、新旧程度等..."
          class="w-full rounded-lg border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500"
          required
        ></textarea>
      </div>

      <!-- 价格 -->
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label for="price" class="block text-sm font-medium text-gray-700 mb-1">价格 (¥)</label>
          <div class="relative rounded-md shadow-sm">
            <input 
              id="price"
              v-model.number="form.price"
              type="number" 
              class="w-full rounded-lg border-gray-300 pl-7 focus:border-red-500 focus:ring-red-500"
              placeholder="0.00"
              required
            />
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <span class="text-gray-500 sm:text-sm">¥</span>
            </div>
          </div>
        </div>
        <div>
          <label for="originalPrice" class="block text-sm font-medium text-gray-700 mb-1">原价 (¥)</label>
          <div class="relative rounded-md shadow-sm">
            <input 
              id="originalPrice"
              v-model.number="form.originalPrice"
              type="number" 
              class="w-full rounded-lg border-gray-300 pl-7 focus:border-red-500 focus:ring-red-500"
              placeholder="0.00"
            />
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <span class="text-gray-500 sm:text-sm">¥</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 分类与位置 -->
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label for="category" class="block text-sm font-medium text-gray-700 mb-1">分类</label>
          <select 
            id="category"
            v-model="form.category"
            class="w-full rounded-lg border-gray-300 focus:border-red-500 focus:ring-red-500"
          >
            <option value="digital">数码</option>
            <option value="furniture">家居</option>
            <option value="clothing">服饰</option>
            <option value="game">游戏</option>
            <option value="camera">摄影</option>
            <option value="other">其他</option>
          </select>
        </div>
        <div>
          <label for="location" class="block text-sm font-medium text-gray-700 mb-1">发货地</label>
          <input 
            id="location"
            v-model="form.location"
            type="text" 
            placeholder="城市，如：北京"
            class="w-full rounded-lg border-gray-300 focus:border-red-500 focus:ring-red-500"
            required
          />
        </div>
      </div>

      <!-- 提交按钮 -->
      <div class="pt-4">
        <button 
          type="submit" 
          :disabled="submitting"
          class="w-full bg-[#ff2442] text-white font-bold py-3 rounded-full hover:bg-[#e61e3a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center"
        >
          <svg v-if="submitting" class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          {{ submitting ? '发布中...' : '确认发布' }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import marketApi from '@/api/market'

const router = useRouter()
const submitting = ref(false)

const form = reactive({
  title: '',
  description: '',
  price: '',
  originalPrice: '',
  category: 'digital',
  location: '',
  images: []
})

// 模拟图片上传
const handleUpload = () => {
  // 实际开发中应该调用文件选择器并上传到服务器
  // 这里直接模拟添加一张随机图片
  const randomId = Math.floor(Math.random() * 1000)
  form.images.push(`https://picsum.photos/seed/${randomId}/800/800`)
}

const removeImage = (index) => {
  form.images.splice(index, 1)
}

const handleSubmit = async () => {
  if (form.images.length === 0) {
    alert('请至少上传一张图片')
    return
  }

  submitting.value = true
  try {
    const res = await marketApi.createMarketItem(form)
    if (res.data) {
      // 发布成功，跳转到详情页或列表页
      router.push('/market')
    }
  } catch (error) {
    console.error('发布失败:', error)
    alert('发布失败，请重试')
  } finally {
    submitting.value = false
  }
}
</script>
