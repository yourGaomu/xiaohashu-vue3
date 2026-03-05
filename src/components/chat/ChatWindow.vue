<template>
  <div class="flex-1 flex flex-col h-full bg-gray-50 relative">
    <!-- 头部 -->
    <div v-if="targetUserId" class="h-12 border-b border-gray-200 flex items-center justify-between px-4 bg-white shadow-sm">
      <div class="flex items-center">
        <div class="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-500 mr-2 overflow-hidden">
           <img v-if="targetUserAvatar" :src="targetUserAvatar" class="w-full h-full object-cover" />
           <span v-else>{{ (targetUserName || targetUserId).charAt(0).toUpperCase() }}</span>
        </div>
        <span class="font-bold text-gray-700 truncate">{{ targetUserName || targetUserId }}</span>
      </div>
      <div class="text-gray-400 cursor-pointer hover:text-gray-600">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
        </svg>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="flex-1 flex flex-col items-center justify-center text-gray-400">
      <div class="w-24 h-24 bg-gray-200 rounded-full mb-4 flex items-center justify-center">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      </div>
      <p>快找小伙伴聊天吧 ( ˘ ˘ )っ</p>
    </div>

    <!-- 消息列表 -->
    <div v-if="targetUserId" ref="messageListRef" class="flex-1 overflow-y-auto p-4 space-y-4" @scroll="onScroll">
      <div v-if="loadingHistory" class="text-center text-xs text-gray-400 py-2">
        加载中...
      </div>
      <div v-if="noMoreHistory" class="text-center text-xs text-gray-400 py-2">
        没有更多消息了
      </div>

      <div
        v-for="(msg, index) in messages"
        :key="msg.id || index"
        class="flex flex-col w-full"
      >
        <!-- 时间 -->
        <div v-if="showTime(msg, index)" class="text-center text-xs text-gray-300 mb-2">
          {{ formatTime(msg.createTime) }}
        </div>

        <!-- 消息项 -->
        <div 
          class="flex w-full"
          :class="msg.fromUserId === currentUserId ? 'justify-end' : 'justify-start'"
        >
          <!-- 头像（对方） -->
          <div v-if="msg.fromUserId !== currentUserId" class="w-8 h-8 rounded-full bg-gray-200 mr-2 flex-shrink-0 overflow-hidden">
             <img v-if="targetUserAvatar" :src="targetUserAvatar" class="w-full h-full object-cover" />
          </div>

          <!-- 气泡 -->
          <div 
            class="max-w-[70%] rounded-lg text-sm relative break-words"
            :class="[
              (isImage(msg) || isVideo(msg)) ? 'p-1 bg-transparent' : 'px-4 py-2',
              (isImage(msg) || isVideo(msg)) 
                ? '' 
                : (msg.fromUserId === currentUserId ? 'bg-green-500 text-white rounded-tr-none' : 'bg-white text-gray-800 border border-gray-200 rounded-tl-none')
            ]"
          >
            <!-- 文本 -->
            <div v-if="isText(msg)" class="whitespace-pre-wrap">{{ msg.content }}</div>
            
            <!-- 图片 -->
            <div v-else-if="isImage(msg)">
              <img :src="cleanUrl(msg.content)" class="max-w-[200px] max-h-[200px] rounded block" />
            </div>

            <!-- 视频 -->
             <div v-else-if="isVideo(msg)">
                 <video :src="cleanUrl(msg.content)" controls class="max-w-[240px] max-h-[180px] rounded block"></video>
             </div>

             <div v-else class="text-xs opacity-70">
                 [不支持的消息类型]
             </div>
          </div>

          <!-- 头像（我） -->
          <div v-if="msg.fromUserId === currentUserId" class="w-8 h-8 rounded-full bg-blue-500 ml-2 flex-shrink-0 overflow-hidden text-white flex items-center justify-center">
             <span>我</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 输入区域 -->
    <div v-if="targetUserId" class="h-40 border-t border-gray-200 bg-white p-4 flex flex-col">
      <!-- 工具栏 -->
      <div class="flex gap-4 mb-2">
        <!-- 图片上传 -->
        <label class="cursor-pointer text-gray-500 hover:text-blue-500">
          <input type="file" accept="image/*" class="hidden" @change="handleImageUpload" />
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </label>
        
        <!-- 视频上传 -->
        <label class="cursor-pointer text-gray-500 hover:text-blue-500">
          <input type="file" accept="video/*" class="hidden" @change="handleVideoUpload" />
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </label>

        <!-- 表情选择器 -->
        <div class="relative">
          <button 
            class="cursor-pointer text-gray-500 hover:text-blue-500 focus:outline-none"
            @click.stop="toggleEmojiPicker"
            ref="emojiButtonRef"
            title="表情"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>
          
          <div 
            v-if="showEmojiPicker" 
            class="absolute bottom-full left-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg p-2 z-50 w-64"
            ref="emojiPickerRef"
          >
            <div class="grid grid-cols-8 gap-1 max-h-48 overflow-y-auto custom-scrollbar">
              <button 
                v-for="emoji in emojiList" 
                :key="emoji"
                class="text-xl hover:bg-gray-100 p-1 rounded cursor-pointer flex items-center justify-center h-8 w-8 transition-colors"
                @click="insertEmoji(emoji)"
              >
                {{ emoji }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 输入框 -->
      <textarea
        v-model="inputText"
        class="flex-1 w-full resize-none border-none outline-none text-sm text-gray-800 placeholder-gray-300"
        placeholder="按 Enter 发送，Ctrl + Enter 换行"
        @keydown.enter.exact.prevent="sendMessage"
        @keydown.ctrl.enter="insertNewline"
      ></textarea>

      <!-- 发送按钮 -->
      <div class="flex justify-end mt-2">
        <button 
          class="bg-blue-500 text-white px-6 py-1.5 rounded text-sm hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          :disabled="!inputText.trim()"
          @click="sendMessage"
        >
          发送
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({
  targetUserId: String,
  targetUserName: String,
  targetUserAvatar: String,
  messages: {
    type: Array,
    default: () => []
  },
  currentUserId: {
    type: String,
    required: true
  },
  loadingHistory: Boolean,
  noMoreHistory: Boolean
});

const emit = defineEmits(['sendMessage', 'uploadFile', 'loadHistory']);

const inputText = ref('');
const messageListRef = ref(null);

watch(() => props.messages, () => {
  nextTick(() => {
    scrollToBottom();
  });
}, { deep: true });

watch(() => props.targetUserId, () => {
  inputText.value = '';
});

const scrollToBottom = () => {
  if (messageListRef.value) {
    messageListRef.value.scrollTop = messageListRef.value.scrollHeight;
  }
};

const onScroll = (e) => {
  if (e.target.scrollTop === 0 && !props.loadingHistory && !props.noMoreHistory) {
    emit('loadHistory');
  }
};

const sendMessage = () => {
  if (!inputText.value.trim()) return;
  emit('sendMessage', inputText.value, 1);
  inputText.value = '';
};

const insertNewline = (e) => {
  inputText.value += '\n';
};

const handleImageUpload = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    alert('只能选择图片');
    return;
  }
  emit('uploadFile', file);
  e.target.value = ''; // Reset input
};

const handleVideoUpload = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (!file.type.startsWith('video/')) {
    alert('只能选择视频');
    return;
  }
  emit('uploadFile', file);
  e.target.value = ''; // Reset input
};

const formatTime = (time) => {
  if (!time) return '';
  const date = new Date(time);
  return date.getMonth() + 1 + '-' + date.getDate() + ' ' + date.getHours() + ':' + date.getMinutes();
};

const showTime = (msg, index) => {
  if (index === 0) return true;
  const prev = props.messages[index - 1];
  const timeDiff = new Date(msg.createTime) - new Date(prev.createTime);
  return timeDiff > 5 * 60 * 1000; // 5 minutes
};

const isText = (msg) => !msg.msgType || msg.msgType === 1;
const isImage = (msg) => msg.msgType === 2;
const isVideo = (msg) => msg.msgType === 4;

const cleanUrl = (url) => {
    if (!url) return '';
    return String(url).replace(/`/g, '').trim();
};

const showEmojiPicker = ref(false);
const emojiButtonRef = ref(null);
const emojiPickerRef = ref(null);

const emojiList = [
  '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇',
  '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚',
  '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🤩',
  '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣',
  '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬',
  '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗',
  '🤔', '🤭', '🤫', '🤥', '😶', '😐', '😑', '😬', '🙄', '😯',
  '😦', '😧', '😮', '😲', '🥱', '😴', '🤤', '😪', '😵', '🤐',
  '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕', '🤑', '🤠', '😈',
  '👿', '👹', '👺', '🤡', '💩', '👻', '💀', '☠️', '👽', '👾'
];

const toggleEmojiPicker = () => {
  showEmojiPicker.value = !showEmojiPicker.value;
};

const insertEmoji = (emoji) => {
  inputText.value += emoji;
  showEmojiPicker.value = false;
};

const handleClickOutside = (event) => {
  if (
    showEmojiPicker.value && 
    emojiPickerRef.value && 
    !emojiPickerRef.value.contains(event.target) &&
    !emojiButtonRef.value.contains(event.target)
  ) {
    showEmojiPicker.value = false;
  }
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside);
});

</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #e5e7eb;
  border-radius: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background-color: #d1d5db;
}
</style>
