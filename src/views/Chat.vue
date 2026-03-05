<template>
  <div class="h-screen flex flex-col bg-green-50 overflow-hidden">
    <AppHeader />
    <!-- Main Area -->
    <div class="flex-1 relative overflow-hidden flex justify-center p-5 pt-[92px]">
      <!-- Background Decorations -->
      <div class="absolute top-12 left-5 w-[200px] h-[100px] bg-white rounded-full blur-2xl opacity-60 pointer-events-none"></div>
      <div class="absolute bottom-12 right-[-50px] w-[300px] h-[150px] bg-white rounded-full blur-3xl opacity-60 pointer-events-none"></div>

      <div class="flex w-[1200px] max-w-[95%] h-full z-10">
        <!-- Sidebar -->
        <ChatSidebar />

        <!-- Chat Card -->
        <div class="flex-1 bg-white rounded-lg shadow-sm flex flex-col overflow-hidden">
          <!-- Header -->
          <div class="h-[50px] border-b border-gray-100 flex justify-between items-center px-5">
            <div class="flex items-center gap-4">
              <div 
                class="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 cursor-pointer transition-colors"
                @click="router.push('/')"
              >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                  <polyline points="9 22 9 12 15 12 15 22"></polyline>
                </svg>
                首页
              </div>
              <div class="w-[1px] h-3 bg-gray-200"></div>
              <div class="text-base font-medium text-gray-800">我的消息</div>
            </div>
            <div class="text-xs text-gray-400 cursor-pointer hover:text-blue-500 flex items-center gap-1">
              <span>应援团助手</span>
            </div>
          </div>

          <!-- Body -->
          <div class="flex-1 flex overflow-hidden">
            <ConversationList
              :conversations="conversations"
              :userProfiles="userProfiles"
              :activeId="activeTargetId"
              :currentUserId="currentUserId"
              @select="selectConversation"
              @start-chat="handleStartChat"
            />
            
            <ChatWindow
              :targetUserId="activeTargetId"
              :targetUserName="activeTargetName"
              :targetUserAvatar="activeTargetAvatar"
              :messages="currentMessages"
              :currentUserId="currentUserId"
              :loadingHistory="loadingHistory"
              :noMoreHistory="noMoreHistory"
              @sendMessage="sendMessage"
              @uploadFile="uploadFile"
              @loadHistory="loadMoreHistory"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useUserStore } from '@/stores/user';
import AppHeader from '@/components/layout/AppHeader.vue';
import ChatSidebar from '@/components/chat/ChatSidebar.vue';
import ConversationList from '@/components/chat/ConversationList.vue';
import ChatWindow from '@/components/chat/ChatWindow.vue';
import chatApi from '@/api/chat';
import { getUserProfile } from '@/api/user';
import { message } from '@/utils/message';

import { Commands, MsgTypes, createPacket } from '@/utils/websocket';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

// State
const ws = ref(null);
const wsUrl = "ws://localhost:9000/ws"; // Configurable?
const conversations = ref([]);
const activeTargetId = ref('');
const messageCache = ref({});
const userProfiles = ref({});
const userProfilesLoading = ref({});

const heartbeatInterval = ref(null);
const reconnectTimeout = ref(null);
const isReconnecting = ref(false);

const loadingHistory = ref(false);
const noMoreHistory = ref(false);
const oldestMessageTime = ref(null);

// Computed
// 使用 userId 替代 id
const currentUserId = computed(() => userStore.profile.userId ? String(userStore.profile.userId) : '');

const currentMessages = computed(() => {
  return activeTargetId.value && messageCache.value[activeTargetId.value] 
    ? messageCache.value[activeTargetId.value] 
    : [];
});

const activeTargetProfile = computed(() => {
  return activeTargetId.value ? userProfiles.value[activeTargetId.value] : null;
});

const activeTargetName = computed(() => {
  const p = activeTargetProfile.value;
  return p && (p.nickname || p.username || p.name) ? (p.nickname || p.username || p.name) : activeTargetId.value;
});

const activeTargetAvatar = computed(() => {
  const p = activeTargetProfile.value;
  return p && p.avatar ? p.avatar : '';
});

// Lifecycle
onMounted(() => {
  if (!currentUserId.value) {
    message.warning("请先登录");
    router.push('/');
    return;
  }

  if (route.query.targetUserId) {
    activeTargetId.value = String(route.query.targetUserId);
    if (!messageCache.value[activeTargetId.value]) {
      messageCache.value[activeTargetId.value] = [];
    }
  }

  connect();
  fetchConversations();
});

onUnmounted(() => {
  stopHeartbeat();
  if (ws.value) {
    ws.value.close();
  }
});

// Methods
const getOtherIdFromConversation = (conv) => {
  if (!conv || !conv.members) return "";
  const other = conv.members.find(id => String(id) !== currentUserId.value);
  return other ? String(other) : "";
};

const ensureUserProfiles = (userIds) => {
  const uniq = Array.from(new Set((userIds || []).map(id => String(id)).filter(Boolean)));
  uniq.forEach(id => {
    if (!id || id === currentUserId.value) return;
    if (userProfiles.value[id] || userProfilesLoading.value[id]) return;
    
    userProfilesLoading.value[id] = true;
    getUserProfile(id)
      .then(res => {
        const profile = res.data || {};
        userProfiles.value = { ...userProfiles.value, [id]: profile };
      })
      .catch(() => {})
      .finally(() => {
        delete userProfilesLoading.value[id];
      });
  });
};

const connect = () => {
  if (ws.value) {
    ws.value.close();
  }

  ws.value = new WebSocket(wsUrl);

  ws.value.onopen = () => {
    console.log("WebSocket Connected");
    isReconnecting.value = false;
    if (reconnectTimeout.value) clearTimeout(reconnectTimeout.value);
    
    startHeartbeat();
    login();
  };

  ws.value.onmessage = (event) => {
    try {
      const packet = JSON.parse(event.data);
      handlePacket(packet);
    } catch (e) {
      console.error("Non-JSON message:", event.data);
    }
  };

  ws.value.onclose = () => {
    console.log("WebSocket Closed");
    stopHeartbeat();
    attemptReconnect();
  };

  ws.value.onerror = (err) => {
    console.error("WebSocket Error:", err);
  };
};

const startHeartbeat = () => {
  stopHeartbeat();
  heartbeatInterval.value = setInterval(() => {
    if (ws.value && ws.value.readyState === WebSocket.OPEN) {
    sendPacket(createPacket(Commands.HEARTBEAT, null, {}));
  }
  }, 30000);
};

const stopHeartbeat = () => {
  if (heartbeatInterval.value) {
    clearInterval(heartbeatInterval.value);
    heartbeatInterval.value = null;
  }
};

const attemptReconnect = () => {
  if (isReconnecting.value) return;
  isReconnecting.value = true;
  
  reconnectTimeout.value = setTimeout(() => {
    console.log("Reconnecting...");
    connect();
  }, 3000);
};

const login = () => {
  if (!currentUserId.value) return;
  sendPacket(createPacket(Commands.LOGIN, null, { userId: currentUserId.value }));
};

const handlePacket = (packet) => {
  if (packet.command === Commands.ACK) { // ACK
    if (packet.data && packet.data.type === 'login') {
       console.log("Login success");
       if (activeTargetId.value) {
           loadHistory(true);
       }
       fetchConversations();
    }
  } else if (packet.command === Commands.CHAT) { // CHAT
    handleIncomingMessage(packet);
  }
};

const handleIncomingMessage = (packet) => {
    const fromUserId = String(packet.data.fromUserId);
    const toUserId = String(packet.data.toUserId);
    
    const msg = {
        id: Date.now(), 
        fromUserId: fromUserId,
        content: packet.data.content,
        msgType: packet.msgType || packet.data.msgType || MsgTypes.TEXT,
        createTime: new Date().toISOString(),
        extra: packet.data 
    };
    
    let conversationId = fromUserId === currentUserId.value ? toUserId : fromUserId;
    
    if (!messageCache.value[conversationId]) {
        messageCache.value[conversationId] = [];
    }
    messageCache.value[conversationId].push(msg);
    
    fetchConversations();
    
    if (conversationId === activeTargetId.value) {
        markAsRead(conversationId);
    }
};

const sendPacket = (packet) => {
  if (ws.value && ws.value.readyState === WebSocket.OPEN) {
    ws.value.send(JSON.stringify(packet));
  } else {
    message.error("连接断开，请稍后");
  }
};

const sendMessage = (content, type) => {
    if (!activeTargetId.value) return;
    
    const packet = createPacket(Commands.CHAT, type || MsgTypes.TEXT, {
      toUserId: activeTargetId.value,
      content: content
    });
    
    sendPacket(packet);
    
    const msg = {
        id: Date.now(),
        fromUserId: currentUserId.value,
        content: content,
        msgType: type || MsgTypes.TEXT,
        createTime: new Date().toISOString()
    };
    
    if (!messageCache.value[activeTargetId.value]) {
        messageCache.value[activeTargetId.value] = [];
    }
    messageCache.value[activeTargetId.value].push(msg);
    
    fetchConversations();
};

const cleanUrl = (url) => {
    if (!url) return '';
    return String(url).replace(/`/g, '').trim();
};

const uploadFile = (file) => {
    if (!activeTargetId.value) return;
    
    message.show('上传中...');
    
    const isVideo = file.type.startsWith('video/');
    const uploadPromise = isVideo ? chatApi.uploadVideo(file) : chatApi.uploadImage(file);

    uploadPromise.then(res => {
        console.log('Upload response:', res);
        
        const responseData = res;
        // Check success based on various possible fields
        const isSuccess = responseData && (
            responseData.code === "200" || 
            responseData.code === 200 || 
            responseData.success === true
        );

        if (isSuccess) {
            const data = responseData.data;
            let content = '';
            let extra = {};

            if (isVideo) {
                // VideoResultDto: { videoUrl, coverUrl, width, height }
                if (data) {
                    content = cleanUrl(data.videoUrl);
                    extra = {
                        coverUrl: cleanUrl(data.coverUrl),
                        width: data.width,
                        height: data.height
                    };
                }
            } else {
                // String: imageUrl
                // Handle case where data is the URL string
                if (typeof data === 'string') {
                    content = cleanUrl(data);
                } 
                // Handle case where data is an object wrapping the URL
                else if (data && typeof data === 'object') {
                    content = cleanUrl(data.url || data.imageUrl || data.link || data.fileUrl);
                }
            }

            // Fallback: if content is still empty, verify if responseData itself contains the url (rare but possible)
            if (!content && !isVideo) {
                 // Check if data is null but desc/msg/message contains the URL (based on your screenshot)
                 if (responseData.data === null && responseData.desc && responseData.desc.startsWith('http')) {
                     content = cleanUrl(responseData.desc);
                 }
                 else if (typeof responseData.data === 'string') {
                     content = cleanUrl(responseData.data);
                 }
            }

            if (!content) {
                console.error("Upload successful but content is empty. Response:", res);
                message.error('文件上传失败：无法获取文件地址');
                return;
            }

            const msgType = isVideo ? MsgTypes.VIDEO : MsgTypes.IMAGE;
            
            const packet = createPacket(Commands.CHAT, msgType, {
                toUserId: activeTargetId.value,
                content: content,
                ...extra
            });
            
            console.log("Sending packet:", packet); // Debug log
            sendPacket(packet);
            
            const msg = {
                id: Date.now(),
                fromUserId: currentUserId.value,
                content: content,
                msgType: msgType,
                createTime: new Date().toISOString(),
                extra: extra
            };
            
            if (!messageCache.value[activeTargetId.value]) {
                messageCache.value[activeTargetId.value] = [];
            }
            messageCache.value[activeTargetId.value].push(msg);
            
        } else {
            message.error(responseData?.msg || responseData?.message || '上传失败');
        }
    }).catch(err => {
        message.error('上传出错');
        console.error(err);
    });
};

const fetchConversations = () => {
  if (!currentUserId.value) return;
  chatApi.getConversations(currentUserId.value).then(res => {
    // axios returns data directly
    if (res && (res.code === 200 || res.code === "200")) {
       conversations.value = res.data.content || [];
    } else {
       console.warn("Fetch conversations failed:", res);
    }
  }).catch(err => {
    console.error("Fetch conversations error:", err);
  });
};

const selectConversation = (conv) => {
    const otherId = getOtherIdFromConversation(conv);
    if (otherId && otherId !== activeTargetId.value) {
        activeTargetId.value = otherId;
        loadHistory(true);
        markAsRead(otherId);
    }
};

const handleStartChat = (targetUserId) => {
    if (targetUserId && String(targetUserId) !== currentUserId.value) {
        activeTargetId.value = String(targetUserId);
        loadHistory(true);
    } else if (String(targetUserId) === currentUserId.value) {
        message.warning("不能和自己对话");
    }
};

const loadHistory = (reload = false) => {
    if (!activeTargetId.value || !currentUserId.value) return;
    
    if (reload) {
        oldestMessageTime.value = null;
        noMoreHistory.value = false;
        messageCache.value[activeTargetId.value] = [];
    }
    
    if (loadingHistory.value || noMoreHistory.value) return;
    
    loadingHistory.value = true;
    
    chatApi.getHistory(
        currentUserId.value, 
        activeTargetId.value, 
        20, 
        oldestMessageTime.value
    ).then(res => { 
         let list = [];
         if (Array.isArray(res)) {
             list = res;
         } else if (res && Array.isArray(res.data)) {
             list = res.data;
         }
         
         if (list.length > 0) {
             const lastMsg = list[list.length - 1];
             if (lastMsg.createTime) {
                 oldestMessageTime.value = lastMsg.createTime;
             }
             
             const formattedList = [...list].reverse();
             
             if (reload) {
                 messageCache.value[activeTargetId.value] = formattedList;
             } else {
                 messageCache.value[activeTargetId.value] = [...formattedList, ...messageCache.value[activeTargetId.value]];
             }
             
             if (list.length < 20) {
                 noMoreHistory.value = true;
             }
         } else {
             noMoreHistory.value = true;
         }
    }).finally(() => {
        loadingHistory.value = false;
    });
};

const loadMoreHistory = () => {
    loadHistory(false);
};

const markAsRead = (targetId) => {
    chatApi.markRead(currentUserId.value, targetId).then(() => {
        fetchConversations();
    });
};

// Watchers
watch(conversations, (list) => {
  const ids = (list || [])
    .map(conv => getOtherIdFromConversation(conv))
    .filter(Boolean);
  ensureUserProfiles(ids);
}, { deep: true, immediate: true });

watch(activeTargetId, (id) => {
  if (id) ensureUserProfiles([id]);
}, { immediate: true });
</script>