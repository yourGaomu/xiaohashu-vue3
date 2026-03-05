<template>
  <div class="h-full flex flex-col bg-white border-r border-gray-100 w-[240px]">
    <div class="p-4 text-sm text-gray-500 flex items-center justify-between">
      <span>最近消息</span>
    </div>
    <div class="px-4 pb-2">
      <div class="relative flex items-center">
        <input
          v-model="searchKeyword"
          type="text"
          placeholder="搜索用户/ID"
          class="w-full h-8 pl-3 pr-10 border border-gray-200 rounded-full text-xs focus:outline-none focus:border-blue-400 transition-colors"
          @keyup.enter="startChatWithInput"
        />
        <button 
          class="absolute right-0 top-0 h-8 px-3 text-gray-400 hover:text-blue-500 transition-colors text-xs"
          @click="startChatWithInput"
        >
          对话
        </button>
      </div>
    </div>
    <div class="flex-1 overflow-y-auto">
      <!-- 搜索结果列表 -->
      <div v-if="searchKeyword" class="search-results">
        <div v-if="isSearching" class="p-5 text-center text-gray-400 text-xs">
          搜索中...
        </div>
        <div v-else-if="searchResults.length === 0" class="p-5 text-center text-gray-400 text-xs">
          未找到用户
        </div>
        <div 
          v-else
          v-for="user in searchResults" 
          :key="user.userId"
          class="flex items-center px-4 py-3 cursor-pointer relative transition-colors hover:bg-gray-50"
          @click="startChatWithUser(user.userId)"
        >
           <div class="relative mr-3 flex-shrink-0">
              <div class="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-400 overflow-hidden">
                 <img v-if="formatAvatar(user.avatar)" :src="formatAvatar(user.avatar)" class="w-full h-full object-cover" />
                 <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd" />
                 </svg>
              </div>
           </div>
           <span class="text-sm font-medium text-gray-800">{{ user.nickname || user.username }}</span>
           <span v-if="String(user.userId) === String(currentUserId)" class="ml-2 text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">我自己</span>
        </div>
      </div>

      <!-- 对话列表 -->
      <div v-else>
        <div v-if="conversations.length === 0" class="p-5 text-center text-gray-400 text-xs">
          暂无消息
        </div>
        <div
          v-for="(conv, index) in conversations"
          :key="index"
          class="flex items-center px-4 py-3 cursor-pointer relative transition-colors hover:bg-gray-50"
          :class="{ 'bg-gray-100': activeId === getOtherId(conv) }"
          @click="selectConversation(conv)"
        >
          <div class="relative mr-3 flex-shrink-0">
            <div class="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-400 overflow-hidden">
               <img v-if="getAvatar(conv)" :src="getAvatar(conv)" :alt="getNickname(conv)" class="w-full h-full object-cover" />
               <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd" />
               </svg>
            </div>
            <span 
              v-if="getUnreadCount(conv) > 0" 
              class="absolute -top-1 -right-1 bg-pink-500 text-white text-[10px] min-w-[16px] h-4 rounded-full flex items-center justify-center px-1"
            >
              {{ getUnreadCount(conv) > 99 ? '99+' : getUnreadCount(conv) }}
            </span>
          </div>
          <div class="flex-1 overflow-hidden flex flex-col justify-center">
            <div class="flex justify-between items-center mb-1">
              <span class="text-sm font-medium text-gray-800 truncate max-w-[100px]">{{ getNickname(conv) }}</span>
              <span class="text-xs text-gray-400 flex-shrink-0">{{ formatTime(conv.lastMessageTime) }}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-xs text-gray-500 truncate block w-full">{{ conv.lastMessageContent || '[暂无消息]' }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { debounce } from 'lodash-es';
import { searchUser } from '@/api/user';

const props = defineProps({
  conversations: {
    type: Array,
    default: () => []
  },
  userProfiles: {
    type: Object,
    default: () => ({})
  },
  activeId: {
    type: String,
    default: ''
  },
  currentUserId: {
    type: String,
    required: true
  }
});

const emit = defineEmits(['select', 'remove', 'start-chat']);

const searchKeyword = ref('');
const searchResults = ref([]);
const isSearching = ref(false);

const startChatWithInput = () => {
  if (searchKeyword.value.trim()) {
    // If it's a direct ID or just trying to start chat with keyword as ID (legacy behavior support)
    emit('start-chat', searchKeyword.value.trim());
    searchKeyword.value = '';
    searchResults.value = [];
  }
};

const startChatWithUser = (userId) => {
  if (userId) {
    emit('start-chat', String(userId));
    searchKeyword.value = '';
    searchResults.value = [];
  }
};

const handleSearch = debounce(() => {
  const keyword = searchKeyword.value.trim();
  if (!keyword) {
    searchResults.value = [];
    isSearching.value = false;
    return;
  }
  
  isSearching.value = true;
  searchUser(keyword)
    .then(res => {
      if (res && res.success) {
        // searchResults.value = (res.data || []).filter(u => String(u.userId) !== String(props.currentUserId));
        searchResults.value = res.data || [];
      } else {
        searchResults.value = [];
      }
    })
    .catch(err => {
      console.error('Search user error:', err);
      searchResults.value = [];
    })
    .finally(() => {
      isSearching.value = false;
    });
}, 300);

const formatAvatar = (url) => {
  if (!url) return '';
  // Clean backticks and whitespace
  let cleanUrl = url.replace(/`/g, '').trim();
  // Basic validation
  if (!cleanUrl.startsWith('http')) return '';
  return cleanUrl;
};

watch(searchKeyword, () => {
    handleSearch();
});


const getOtherId = (conv) => {
  if (!conv || !conv.members) return 'Unknown';
  // Convert both to strings to ensure comparison works
  const current = String(props.currentUserId);
  const found = conv.members.find(id => String(id) !== current);
  return found ? String(found) : 'Unknown';
};

const getUnreadCount = (conv) => {
  if (!conv.unreadCounts) return 0;
  return conv.unreadCounts[props.currentUserId] || 0;
};

const getNickname = (conv) => {
  const otherId = getOtherId(conv);
  const profile = otherId ? props.userProfiles[otherId] : null;
  return (profile && (profile.name || profile.nickname || profile.username)) ? (profile.name || profile.nickname || profile.username) : otherId;
};

const getAvatar = (conv) => {
  const otherId = getOtherId(conv);
  const profile = otherId ? props.userProfiles[otherId] : null;
  const avatarUrl = profile && (profile.picture || profile.avatar) ? (profile.picture || profile.avatar) : '';
  return formatAvatar(avatarUrl);
};

const formatTime = (time) => {
  if (!time) return '';
  const date = new Date(time);
  const now = new Date();
  
  const isToday = date.getDate() === now.getDate() && 
                  date.getMonth() === now.getMonth() && 
                  date.getFullYear() === now.getFullYear();
                  
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = date.getDate() === yesterday.getDate() && 
                      date.getMonth() === yesterday.getMonth() && 
                      date.getFullYear() === yesterday.getFullYear();

  if (isToday) {
    return date.getHours().toString().padStart(2, '0') + ':' + date.getMinutes().toString().padStart(2, '0');
  } else if (isYesterday) {
    return '昨天';
  } else {
    return (date.getMonth() + 1).toString().padStart(2, '0') + '-' + date.getDate().toString().padStart(2, '0');
  }
};

const selectConversation = (conv) => {
  emit('select', conv);
};

// Removed removeConversation for now as simpler UI
</script>
