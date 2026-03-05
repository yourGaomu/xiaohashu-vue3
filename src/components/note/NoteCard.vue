<template>
  <div class="note-card">
    <div 
      class="relative rounded-lg overflow-hidden aspect-[3/4]"
      @click="$emit('click', note)"
    >
      <!-- 优化逻辑：如果有封面(cover)，直接显示图片，这样能保证样式最统一且性能最好 -->
      <!-- 如果没有封面且是视频，则使用 video 标签尝试截取第一帧 -->
      <img v-if="note.cover"
        :src="note.cover" 
        class="w-full h-full object-cover border border-gray-200 rounded-2xl hover:brightness-80 cursor-pointer"
      />
      
      <video v-else-if="note.type === 1"
          ref="videoRef"
          :src="`${note.videoUri || note.videoUrl}#t=0.1`" 
          class="w-full h-full object-cover border border-gray-200 rounded-2xl hover:brightness-80 cursor-pointer bg-black"
          preload="metadata"
          muted
          @loadedmetadata="handleVideoLoaded"
        ></video>
      
      <!-- 兼容旧逻辑：如果是图文笔记且没有cover(极少情况)，尝试显示图片占位 -->
      <div v-else-if="note.type === 0"
        class="w-full h-full bg-gray-100 border border-gray-200 rounded-2xl flex items-center justify-center text-gray-400"
      >
        暂无封面
      </div>

      <div v-if="note.type === 1" class="absolute right-2 top-2 play-icon">
        <svg class="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
          <path d="M8 5v14l11-7z"/>
        </svg>
      </div>
    </div>

    <div class="p-[12px]">
      <h3 class="note-title" v-html="note.title"></h3>
      <div class="flex items-center">
        <!-- 有 ID 时渲染链接 -->
        <router-link 
          v-if="targetUserId"
          :to="`/user/profile/${targetUserId}`"
        >
          <img
            v-if="note.avatar"
            :src="note.avatar" 
            class="w-[20px] h-[20px] mr-[6px] rounded-full border border-gray-200"
          />
          <div 
            v-else 
            class="w-[20px] h-[20px] mr-[6px] rounded-full border border-gray-200
             flex items-center justify-center bg-gray-100 text-gray-400"
          >
            <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" stroke-width="2" stroke-linecap="round"/>
              <circle cx="12" cy="7" r="4" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </div>
        </router-link>
        
        <!-- 无 ID 时仅展示头像 -->
        <div v-else>
          <img
            v-if="note.avatar"
            :src="note.avatar" 
            class="w-[20px] h-[20px] mr-[6px] rounded-full border border-gray-200"
          />
          <div 
            v-else 
            class="w-[20px] h-[20px] mr-[6px] rounded-full border border-gray-200
             flex items-center justify-center bg-gray-100 text-gray-400"
          >
            <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" stroke-width="2" stroke-linecap="round"/>
              <circle cx="12" cy="7" r="4" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </div>
        </div>

        <span class="text-[12px] text-gray-600 hover:text-gray-800 flex-1 truncate">
          <router-link 
            v-if="targetUserId"
            :to="`/user/profile/${targetUserId}`"
          >
            {{ note.nickname }}
          </router-link>
          <span v-else>
            {{ note.nickname }}
          </span>
        </span>
        <button 
          class="flex items-center transition-colors group"
          @click.stop="toggleLike"
        >
          <svg 
            class="w-[16px] h-[16px] transition-all duration-300" 
            :class="{'scale-animation': isLiked}"
            viewBox="0 0 24 24" 
            :style="{
              fill: isLiked ? '#fe2c55' : 'none',
              stroke: isLiked ? '#fe2c55' : 'currentColor'
            }"
            stroke-width="2"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
          <span 
            class="ml-1 text-[12px] text-gray-600 transition-all duration-300"
            :class="{'scale-animation': isLiked}"
          >
            {{ likeCount || 0 }}
          </span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { likeNote, unlikeNote } from '@/api/note'
import { message } from '@/utils/message'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()

const props = defineProps({
  note: {
    type: Object,
    required: true
  }
})

defineEmits(['click'])

// 计算目标用户ID，优先使用 userId，其次是 creatorId
const targetUserId = computed(() => {
  return props.note.userId || props.note.creatorId
})

// 点赞状态
const isLiked = ref(props.note.isLiked)
const likeCount = ref(props.note.likeTotal)


// 登录状态控制
const isLoggedIn = computed(() => !!userStore.token)
const showLoginModal = inject('showLoginModal')

// 切换点赞状态
const toggleLike = () => {
  if (!isLoggedIn.value) {
    showLoginModal.value = true
    return
  }


  // 更新点赞数
  if (!isLiked.value) {
    likeNote(props.note.id).then(res => {
      console.log('点赞了, ' + props.note.id)
      if (res.success) {
        // 如果是数字，就加1
        if (!isNaN(likeCount.value)) {
          likeCount.value = parseInt(likeCount.value) + 1
        }
      } else {
        message.show(res.message)
      }
    })
    
  } else {
    unlikeNote(props.note.id).then(res => {
      console.log('取消点赞了, ' + props.note.id)
      if (res.success) {
        // 如果是数字，就减1
        if (!isNaN(likeCount.value)) {
          likeCount.value = Math.max(0, parseInt(likeCount.value) - 1)
        }
      } else {
        message.show(res.message)
      }
    })
  }
  isLiked.value = !isLiked.value
}

// 视频元数据加载完成后，设置中间帧作为封面
const handleVideoLoaded = (e) => {
  const video = e.target
  if (video.duration) {
    // 设置为视频中间的时间点，避免第一帧是黑屏的情况
    video.currentTime = video.duration / 2
  } else {
    // 兜底：如果获取不到时长，还是尝试设置到 0.1 秒
    video.currentTime = 0.1
  }
}
</script>

<style scoped>
.note-title {
    margin-bottom: 8px;
    word-break: break-all;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
    text-overflow: ellipsis;
    height: 40px;
    font-weight: 500;
    font-size: 14px;
    line-height: 140%;
    color: #333;
}

:deep(em) {
  font-style: normal;
  color: #ff2442;
  font-weight: bold;
}

/* 点赞动画 */
@keyframes scale {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.2);
  }
  100% {
    transform: scale(1);
  }
}

.scale-animation {
  animation: scale 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* 悬浮效果 */
button:hover svg {
  transform: scale(1.1);
}

.play-icon {
  display: flex
;
    align-items: center;
    justify-content: center;
    position: absolute;
    right: 14px;
    top: 14px;
    width: 20px;
    height: 20px;
    color: #fff;
    background: rgba(64,64,64,0.25);
    backdrop-filter: saturate(150%) blur(10px);
    border-radius: 20px;
}
</style>