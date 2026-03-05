<template>
  <div class="chat-page-container">
    <IndexHeader class="header" />
    <div class="chat-main-area">
      <div class="background-decoration cloud-1"></div>
      <div class="background-decoration cloud-2"></div>
      
      <div class="chat-layout-wrapper">
        <!-- Left Sidebar -->
        <ChatSidebar />
        
        <!-- Main Card -->
        <div class="chat-card">
          <div class="chat-card-header">
            <div class="left-title">我的消息</div>
            <div class="right-actions">
              <span class="action-item">
                 <i class="iconfont icon-notification"></i> 应援团助手
              </span>
            </div>
          </div>
          
          <div class="chat-card-body">
            <!-- Middle: Conversation List -->
            <ConversationList
              class="conversation-list-container"
              :conversations="conversations"
              :userProfiles="userProfiles"
              :activeId="activeTargetId"
              :currentUserId="currentUserId"
              @select="selectConversation"
              @remove="removeConversation"
              @start-chat="handleStartChat"
            />
            
            <!-- Right: Chat Window -->
            <ChatWindow
              class="chat-window-container"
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

<script>
import IndexHeader from "@/components/index/head/IndexHeader";
import ChatSidebar from "./ChatSidebar";
import ConversationList from "./ConversationList";
import ChatWindow from "./ChatWindow";
import chatService from "@/service/chatService";
import userService from "@/service/userService";
import normalizeImageSrc from "@/utils/image";
import { mapState } from "vuex";

export default {
  name: "ChatIndex",
  components: {
    IndexHeader,
    ChatSidebar,
    ConversationList,
    ChatWindow
  },
  data() {
    return {
      ws: null,
      wsUrl: "ws://localhost:9000/ws",
      conversations: [],
      activeTargetId: "",
      messageCache: {}, 
      
      heartbeatInterval: null,
      reconnectTimeout: null,
      isReconnecting: false,
      
      loadingHistory: false,
      noMoreHistory: false,
      
      oldestMessageTime: null,
      userProfiles: {},
      userProfilesLoading: {}
    };
  },
  computed: {
    ...mapState(["userId"]),
    currentUserId() {
      return this.userId ? String(this.userId) : "";
    },
    currentMessages() {
        return this.activeTargetId && this.messageCache[this.activeTargetId] 
            ? this.messageCache[this.activeTargetId] 
            : [];
    },
    activeTargetProfile() {
      return this.activeTargetId ? this.userProfiles[this.activeTargetId] : null;
    },
    activeTargetName() {
      const p = this.activeTargetProfile;
      return p && (p.name || p.nickname || p.username) ? (p.name || p.nickname || p.username) : "";
    },
    activeTargetAvatar() {
      const p = this.activeTargetProfile;
      return p && p.picture ? normalizeImageSrc(p.picture) : "";
    }
  },
  watch: {
    conversations: {
      handler(list) {
        const ids = (list || [])
          .map(conv => this.getOtherIdFromConversation(conv))
          .filter(Boolean);
        this.ensureUserProfiles(ids);
      },
      deep: true,
      immediate: true
    },
    activeTargetId: {
      handler(id) {
        if (id) this.ensureUserProfiles([id]);
      },
      immediate: true
    }
  },
  mounted() {
    if (!this.userId) {
      this.$message.warning("请先登录");
      this.$router.push("/");
      return;
    }
    
    if (this.$route.query.targetUserId) {
        this.activeTargetId = String(this.$route.query.targetUserId);
        if (!this.messageCache[this.activeTargetId]) {
            this.messageCache[this.activeTargetId] = [];
        }
    }

    this.connect();
    this.fetchConversations();
  },
  beforeUnmount() {
    this.stopHeartbeat();
    if (this.ws) {
      this.ws.close();
    }
  },
  methods: {
    getOtherIdFromConversation(conv) {
      if (!conv || !conv.members) return "";
      const other = conv.members.find(id => String(id) !== this.currentUserId);
      return other ? String(other) : "";
    },
    ensureUserProfiles(userIds) {
      const uniq = Array.from(new Set((userIds || []).map(id => String(id)).filter(Boolean)));
      uniq.forEach(id => {
        if (!id || id === this.currentUserId) return;
        if (this.userProfiles[id] || this.userProfilesLoading[id]) return;
        this.userProfilesLoading = { ...this.userProfilesLoading, [id]: true };
        const userIdParam = /^\d+$/.test(id) ? Number(id) : id;
        userService
          .getUserInfo({ userId: userIdParam })
          .then(res => {
            const profile = res.data || {};
            this.userProfiles = { ...this.userProfiles, [id]: profile };
          })
          .catch(() => {})
          .finally(() => {
            const next = { ...this.userProfilesLoading };
            delete next[id];
            this.userProfilesLoading = next;
          });
      });
    },
    connect() {
      if (this.ws) {
        this.ws.close();
      }
      
      this.ws = new WebSocket(this.wsUrl);
      
      this.ws.onopen = () => {
        console.log("WebSocket Connected");
        this.isReconnecting = false;
        if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);
        
        this.startHeartbeat();
        this.login();
      };
      
      this.ws.onmessage = (event) => {
        try {
          const packet = JSON.parse(event.data);
          this.handlePacket(packet);
        } catch (e) {
          console.error("Non-JSON message:", event.data);
        }
      };
      
      this.ws.onclose = () => {
        console.log("WebSocket Closed");
        this.stopHeartbeat();
        this.attemptReconnect();
      };
      
      this.ws.onerror = (err) => {
        console.error("WebSocket Error:", err);
      };
    },
    
    startHeartbeat() {
      this.stopHeartbeat();
      this.heartbeatInterval = setInterval(() => {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.sendPacket({ command: 4, data: {} });
        }
      }, 30000);
    },
    
    stopHeartbeat() {
      if (this.heartbeatInterval) {
        clearInterval(this.heartbeatInterval);
        this.heartbeatInterval = null;
      }
    },
    
    attemptReconnect() {
      if (this.isReconnecting) return;
      this.isReconnecting = true;
      
      this.reconnectTimeout = setTimeout(() => {
        console.log("Reconnecting...");
        this.connect();
      }, 3000);
    },
    
    login() {
      if (!this.currentUserId) return;
      this.sendPacket({
        command: 1,
        data: { userId: this.currentUserId }
      });
    },
    
    handlePacket(packet) {
      if (packet.command === 100) { // ACK
        if (packet.data && packet.data.type === 'login') {
           console.log("Login success");
           if (this.activeTargetId) {
               this.loadHistory(true);
           }
           this.fetchConversations();
        }
      } else if (packet.command === 2) { // CHAT
        this.handleIncomingMessage(packet);
      }
    },
    
    handleIncomingMessage(packet) {
        const fromUserId = packet.data.fromUserId;
        const toUserId = packet.data.toUserId; 
        
        const msg = {
            id: Date.now(), 
            fromUserId: fromUserId,
            content: packet.data.content,
            msgType: packet.msgType || packet.data.msgType || 1,
            createTime: new Date().toISOString(),
            extra: packet.data 
        };
        
        let conversationId = fromUserId === this.currentUserId ? toUserId : fromUserId;
        
        if (!this.messageCache[conversationId]) {
            this.messageCache[conversationId] = [];
        }
        this.messageCache[conversationId].push(msg);
        
        this.fetchConversations();
        
        if (conversationId === this.activeTargetId) {
            this.markAsRead(conversationId);
        }
    },
    
    sendPacket(packet) {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify(packet));
      } else {
        this.$message.error("连接断开，请稍后");
      }
    },
    
    sendMessage(content, type) {
        if (!this.activeTargetId) return;
        
        const packet = {
            command: 2,
            msgType: type,
            data: {
                toUserId: this.activeTargetId,
                content: content
            }
        };
        
        this.sendPacket(packet);
        
        const msg = {
            id: Date.now(),
            fromUserId: this.currentUserId,
            content: content,
            msgType: type,
            createTime: new Date().toISOString()
        };
        
        if (!this.messageCache[this.activeTargetId]) {
            this.messageCache[this.activeTargetId] = [];
        }
        this.messageCache[this.activeTargetId].push(msg);
        
        this.fetchConversations();
    },
    
    uploadFile(file) {
        if (!this.activeTargetId) return;
        
        const hide = this.$message.loading('上传中...', 0);
        
        chatService.uploadFile(file).then(res => {
            hide();
            const responseData = res.data;
            if (responseData && (responseData.code === "200" || responseData.code === 200)) {
                const videoDto = responseData.data;
                const isVideo = file.type.startsWith('video/');
                
                const packet = {
                    command: 2,
                    msgType: isVideo ? 4 : 2, 
                    data: {
                        toUserId: this.activeTargetId,
                        content: videoDto.videoUrl || videoDto.url,
                        coverUrl: videoDto.coverUrl,
                        width: videoDto.width,
                        height: videoDto.height
                    }
                };
                
                this.sendPacket(packet);
                
                const msg = {
                    id: Date.now(),
                    fromUserId: this.currentUserId,
                    content: packet.data.content,
                    msgType: packet.msgType,
                    createTime: new Date().toISOString(),
                    extra: packet.data
                };
                 if (!this.messageCache[this.activeTargetId]) {
                    this.messageCache[this.activeTargetId] = [];
                }
                this.messageCache[this.activeTargetId].push(msg);
                
            } else {
                this.$message.error(res.msg || '上传失败');
            }
        }).catch(err => {
            hide();
            this.$message.error('上传出错');
            console.error(err);
        });
    },
    
    fetchConversations() {
      if (!this.currentUserId) return;
      chatService.getConversations(this.currentUserId).then(res => {
        const responseData = res.data;
        if (responseData && (responseData.code === 200 || responseData.code === "200")) {
           this.conversations = responseData.data.content || [];
        } else {
           console.warn("Fetch conversations failed:", responseData);
        }
      }).catch(err => {
        console.error("Fetch conversations error:", err);
      });
    },
    
    selectConversation(conv) {
        const otherId = conv.members.find(id => id !== this.currentUserId);
        if (otherId && otherId !== this.activeTargetId) {
            this.activeTargetId = otherId;
            this.loadHistory(true);
            this.markAsRead(otherId);
        }
    },
    
    handleStartChat(targetUserId) {
        if (targetUserId && targetUserId !== this.currentUserId) {
            this.activeTargetId = targetUserId;
            this.loadHistory(true);
            // Optionally fetch user info if needed for header, but ChatWindow or ChatSidebar doesn't seem to heavily rely on it yet or handles it internally
        } else if (targetUserId === this.currentUserId) {
            this.$message.warning("不能和自己对话");
        }
    },
    
    removeConversation(conv) {
        // TODO
    },
    
    loadHistory(reload = false) {
        if (!this.activeTargetId || !this.currentUserId) return;
        
        if (reload) {
            this.oldestMessageTime = null;
            this.noMoreHistory = false;
            this.messageCache[this.activeTargetId] = [];
        }
        
        if (this.loadingHistory || this.noMoreHistory) return;
        
        this.loadingHistory = true;
        
        chatService.getHistory(
            this.currentUserId, 
            this.activeTargetId, 
            20, 
            this.oldestMessageTime
        ).then(res => { 
             const list = res.data || [];
             if (list.length > 0) {
                 const lastMsg = list[list.length - 1];
                 if (lastMsg.createTime) {
                     this.oldestMessageTime = lastMsg.createTime;
                 }
                 
                 const formattedList = [...list].reverse();
                 
                 if (reload) {
                     this.messageCache[this.activeTargetId] = formattedList;
                 } else {
                     this.messageCache[this.activeTargetId] = [...formattedList, ...this.messageCache[this.activeTargetId]];
                 }
                 
                 if (list.length < 20) {
                     this.noMoreHistory = true;
                 }
             } else {
                 this.noMoreHistory = true;
             }
        }).finally(() => {
            this.loadingHistory = false;
        });
    },
    
    loadMoreHistory() {
        this.loadHistory(false);
    },
    
    markAsRead(targetId) {
        chatService.markRead(this.currentUserId, targetId).then(() => {
            this.fetchConversations();
        });
    }
  }
};
</script>

<style lang="less" scoped>
.chat-page-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #e7f8f2; /* Mint green */
  background-image: linear-gradient(180deg, #e7f8f2 0%, #ffffff 100%);
  padding-top: 64px; /* Space for fixed header */
  overflow: hidden;
}

.chat-main-area {
  flex: 1;
  position: relative;
  overflow: hidden;
  display: flex;
  justify-content: center;
  padding: 20px;
}

.background-decoration {
  position: absolute;
  background-repeat: no-repeat;
  background-position: center;
  opacity: 0.6;
  z-index: 0;
  
  &.cloud-1 {
    width: 200px;
    height: 100px;
    top: 50px;
    left: 20px;
    background-image: radial-gradient(circle, #fff 50%, transparent 60%);
    border-radius: 50%;
    filter: blur(20px);
  }
  
  &.cloud-2 {
    width: 300px;
    height: 150px;
    bottom: 50px;
    right: -50px;
    background-image: radial-gradient(circle, #fff 50%, transparent 60%);
    border-radius: 50%;
    filter: blur(30px);
  }
}

.chat-layout-wrapper {
  display: flex;
  width: 1200px;
  max-width: 95%;
  height: 100%;
  z-index: 1;
}

.chat-card {
  flex: 1;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  
  .chat-card-header {
    height: 50px;
    border-bottom: 1px solid #f0f0f0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 20px;
    
    .left-title {
      font-size: 16px;
      font-weight: 500;
      color: #333;
    }
    
    .right-actions {
      color: #999;
      font-size: 12px;
      cursor: pointer;
      
      .action-item {
        display: flex;
        align-items: center;
        gap: 5px;
        
        &:hover {
          color: #23ade5;
        }
      }
    }
  }
  
  .chat-card-body {
    flex: 1;
    display: flex;
    overflow: hidden;
  }
}

.conversation-list-container {
  width: 240px;
  border-right: 1px solid #f0f0f0;
}

.chat-window-container {
  flex: 1;
}
</style>
