<template>
  <div class="chat-window">
    <div v-if="!targetUserId" class="empty-state">
      <div class="empty-illustration">
        <div class="character-1">
            <div class="head"></div>
            <div class="body"></div>
        </div>
        <div class="character-2">
            <div class="head"></div>
            <div class="body"></div>
        </div>
      </div>
      <p class="empty-text">快找小伙伴聊天吧 ( ˘ ˘ )っ</p>
    </div>
    <template v-else>
      <div class="chat-header-simple">
        <div class="left">
          <a-avatar class="header-avatar" :size="28" :src="targetUserAvatar" style="background-color: #e7f8f2; color: #23ade5;" v-if="targetUserId">
            <template #icon><UserOutlined /></template>
          </a-avatar>
          <span class="title">{{ targetUserName || targetUserId }}</span>
        </div>
        <div class="actions">
           <span class="action-icon"><i class="iconfont icon-more"></i></span>
        </div>
      </div>
      
      <div class="message-list" ref="messageList" @scroll="onScroll">
        <div v-if="loadingHistory" class="loading-history">
          <a-spin size="small" />
        </div>
        <div v-if="noMoreHistory" class="no-more-history">
          没有更多消息了
        </div>
        
        <div
          v-for="(msg, index) in messages"
          :key="msg.id || index"
          class="message-item"
          :class="{ 'message-me': msg.fromUserId === currentUserId, 'message-other': msg.fromUserId !== currentUserId }"
        >
          <div class="message-time" v-if="showTime(msg, index)">
            {{ formatTime(msg.createTime) }}
          </div>
          
          <div class="message-content-wrapper">
            <a-avatar class="avatar" :size="36" style="background-color: #e7f8f2; color: #23ade5;" v-if="msg.fromUserId !== currentUserId">
                <template #icon><UserOutlined /></template>
            </a-avatar>
            
            <div class="message-bubble">
              <!-- Text -->
              <div v-if="isText(msg)" class="text-content">{{ msg.content }}</div>
              
              <!-- Image -->
              <div v-else-if="isImage(msg)" class="image-content">
                <a-image :src="msg.content" :preview="true" style="max-width: 200px; max-height: 200px; border-radius: 4px;" />
              </div>
              
              <!-- Video -->
              <div v-else-if="isVideo(msg)" class="video-content">
                 <video :src="msg.content" :poster="msg.extra && msg.extra.coverUrl ? msg.extra.coverUrl : ''" controls preload="metadata" style="max-width: 240px; max-height: 180px; border-radius: 4px;"></video>
              </div>
              
              <!-- Unknown -->
              <div v-else class="unknown-content">
                [不支持的消息类型]
              </div>
            </div>
            
             <a-avatar class="avatar" :size="36" :src="myAvatar" style="background-color: #fb7299; color: #fff;" v-if="msg.fromUserId === currentUserId">
                <template #icon><UserOutlined /></template>
             </a-avatar>
          </div>
        </div>
      </div>

      <div class="chat-input-area">
        <div class="toolbar">
           <a-upload
              name="file"
              :showUploadList="false"
              :beforeUpload="handleImageUpload"
              accept="image/*"
            >
              <span class="tool-btn" title="发送图片">
                 <PictureOutlined />
              </span>
            </a-upload>
           <a-upload
              name="file"
              :showUploadList="false"
              :beforeUpload="handleVideoUpload"
              accept="video/*"
            >
              <span class="tool-btn" title="发送视频">
                 <VideoCameraOutlined />
              </span>
            </a-upload>
            <a-popover
              v-model:visible="emojiVisible"
              trigger="click"
              placement="topLeft"
              overlayClassName="emoji-popover"
            >
              <template #content>
                <div class="emoji-panel">
                  <div class="emoji-tabs">
                    <button
                      type="button"
                      class="emoji-tab"
                      :class="{ active: emojiTab === 'emoji' }"
                      @click="emojiTab = 'emoji'"
                    >
                      表情
                    </button>
                    <button
                      type="button"
                      class="emoji-tab"
                      :class="{ active: emojiTab === 'sticker' }"
                      @click="emojiTab = 'sticker'"
                    >
                      表情包
                    </button>
                  </div>

                  <div v-if="emojiTab === 'emoji'" class="emoji-grid">
                    <button
                      v-for="e in emojis"
                      :key="e"
                      type="button"
                      class="emoji-item"
                      @click="insertEmoji(e)"
                    >
                      {{ e }}
                    </button>
                  </div>

                  <div v-else class="sticker-grid">
                    <button
                      v-for="s in stickers"
                      :key="s.id"
                      type="button"
                      class="sticker-item"
                      @click="sendSticker(s.url)"
                      :title="s.name"
                    >
                      <img :src="s.url" :alt="s.name" />
                    </button>
                  </div>
                </div>
              </template>
              <span class="tool-btn" title="表情">
                <SmileOutlined />
              </span>
            </a-popover>
        </div>
        <textarea
          v-model="inputText"
          ref="inputBox"
          class="input-box"
          placeholder="按 Enter 发送，Ctrl + Enter 换行"
          @keydown.enter.exact.prevent="sendMessage"
          @keydown.ctrl.enter="insertNewline"
        ></textarea>
        <div class="send-btn-wrapper">
          <span class="tip">Enter 发送</span>
          <button class="send-btn" @click="sendMessage" :disabled="!inputText.trim()">发送</button>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import moment from 'moment';
import { PictureOutlined, UserOutlined, SmileOutlined, VideoCameraOutlined } from '@ant-design/icons-vue';
import { mapState } from 'vuex';

export default {
  name: 'ChatWindow',
  components: {
      PictureOutlined,
      UserOutlined,
      SmileOutlined,
      VideoCameraOutlined
  },
  props: {
    targetUserId: {
      type: String,
      default: ''
    },
    targetUserName: {
      type: String,
      default: ''
    },
    targetUserAvatar: {
      type: String,
      default: ''
    },
    messages: {
      type: Array,
      default: () => []
    },
    currentUserId: {
      type: String,
      required: true
    },
    loadingHistory: {
        type: Boolean,
        default: false
    },
    noMoreHistory: {
        type: Boolean,
        default: false
    }
  },
  data() {
    return {
      inputText: '',
      emojiVisible: false,
      emojiTab: 'emoji',
      emojis: ['😀', '😁', '😂', '🤣', '😊', '😍', '😘', '😎', '🥳', '😭', '😡', '👍', '🙏', '🎉', '❤️', '🔥'],
      stickers: [
        { id: 'joy', name: 'joy', url: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f602.png' },
        { id: 'heart_eyes', name: 'heart_eyes', url: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f60d.png' },
        { id: 'sunglasses', name: 'sunglasses', url: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f60e.png' },
        { id: 'sob', name: 'sob', url: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f62d.png' },
        { id: 'rage', name: 'rage', url: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f621.png' },
        { id: 'party', name: 'party', url: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f973.png' }
      ]
    };
  },
  computed: {
      ...mapState(['picture']),
      myAvatar() {
          return this.picture || null;
      }
  },
  watch: {
    messages: {
      handler() {
        this.$nextTick(() => {
          this.scrollToBottom();
        });
      },
      deep: true
    },
    targetUserId() {
        this.inputText = '';
    }
  },
  methods: {
    formatTime(time) {
      return moment(time).format('MM-DD HH:mm');
    },
    showTime(msg, index) {
      if (index === 0) return true;
      const prev = this.messages[index - 1];
      return moment(msg.createTime).diff(moment(prev.createTime), 'minutes') > 5;
    },
    isText(msg) {
      return !msg.msgType || msg.msgType === 1;
    },
    isImage(msg) {
      return msg.msgType === 2;
    },
    isVideo(msg) {
      return msg.msgType === 4;
    },
    sendMessage() {
      if (!this.inputText.trim()) return;
      this.$emit('sendMessage', this.inputText, 1);
      this.inputText = '';
    },
    insertNewline(e) {
      this.inputText += '\n';
    },
    insertEmoji(emoji) {
      const el = this.$refs.inputBox;
      const current = this.inputText || '';
      if (!el || typeof el.selectionStart !== 'number') {
        this.inputText = current + emoji;
        return;
      }

      const start = el.selectionStart;
      const end = el.selectionEnd;
      this.inputText = current.slice(0, start) + emoji + current.slice(end);
      this.$nextTick(() => {
        el.focus();
        const pos = start + emoji.length;
        el.setSelectionRange(pos, pos);
      });
    },
    sendSticker(url) {
      this.$emit('sendMessage', url, 2);
      this.emojiVisible = false;
    },
    handleImageUpload(file) {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        this.$message.error('只能选择图片');
        return false;
      }
      const maxSize = 10 * 1024 * 1024;
      if (file.size > maxSize) {
        this.$message.error('图片不能超过 10MB');
        return false;
      }
      this.$emit('uploadFile', file);
      return false;
    },
    handleVideoUpload(file) {
      if (!file || !file.type || !file.type.startsWith('video/')) {
        this.$message.error('只能选择视频');
        return false;
      }
      const maxSize = 100 * 1024 * 1024;
      if (file.size > maxSize) {
        this.$message.error('视频不能超过 100MB');
        return false;
      }
      this.$emit('uploadFile', file);
      return false;
    },
    scrollToBottom() {
      const el = this.$refs.messageList;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    },
    onScroll(e) {
        if (e.target.scrollTop === 0 && !this.loadingHistory && !this.noMoreHistory) {
            this.$emit('loadHistory');
        }
    }
  }
};
</script>

<style lang="less" scoped>
.chat-window {
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: #f9f9f9;
  height: 100%;
  position: relative;

  .empty-state {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    color: #999;
    background-color: #fff;
    
    .empty-illustration {
        width: 200px;
        height: 150px;
        position: relative;
        margin-bottom: 20px;
        
        /* CSS Art Placeholder for 2 Characters */
        .character-1 {
            position: absolute;
            left: 20px;
            bottom: 20px;
            width: 60px;
            height: 80px;
            background: #e0e0e0;
            border-radius: 30px 30px 0 0;
            opacity: 0.5;
            
            .head {
                width: 50px;
                height: 50px;
                background: #d0d0d0;
                border-radius: 50%;
                position: absolute;
                top: -25px;
                left: 5px;
            }
        }
        
        .character-2 {
            position: absolute;
            right: 30px;
            bottom: 20px;
            width: 50px;
            height: 60px;
            background: #d0d0d0;
            border-radius: 25px 25px 0 0;
            opacity: 0.5;
             .head {
                width: 40px;
                height: 40px;
                background: #c0c0c0;
                border-radius: 50%;
                position: absolute;
                top: -20px;
                left: 5px;
            }
        }
    }
    
    .empty-text {
        font-size: 14px;
        color: #999;
    }
  }

  .chat-header-simple {
    height: 50px;
    border-bottom: 1px solid #e9eaec;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 20px;
    background-color: #fff;
    
    .left {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .title {
      font-size: 15px;
      font-weight: bold;
      color: #333;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    
    .actions {
        color: #999;
        cursor: pointer;
        &:hover { color: #666; }
    }
  }

  .message-list {
    flex: 1;
    padding: 20px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 15px;
    background-color: #f9f9f9;

    &::-webkit-scrollbar {
      width: 6px;
    }
    &::-webkit-scrollbar-thumb {
      background-color: #e0e0e0;
      border-radius: 3px;
    }
    
    .loading-history, .no-more-history {
        text-align: center;
        color: #ccc;
        font-size: 12px;
        padding: 5px;
    }

    .message-item {
      display: flex;
      flex-direction: column;
      width: 100%;
      
      .message-time {
        text-align: center;
        color: #ccc;
        font-size: 12px;
        margin-bottom: 15px;
      }
      
      .message-content-wrapper {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        max-width: 100%;
        width: 100%;
        justify-content: flex-start;
        
        .avatar {
            flex-shrink: 0;
        }
      }
      
      .message-bubble {
        padding: 10px 14px;
        border-radius: 12px;
        font-size: 14px;
        line-height: 1.6;
        word-break: normal;
        overflow-wrap: break-word;
        position: relative;
        box-shadow: 0 1px 2px rgba(0,0,0,0.05);
        width: fit-content;
        min-width: 44px;
        max-width: 70%;
        
        .text-content {
            white-space: pre-wrap;
            word-break: break-word;
            overflow-wrap: anywhere;
        }

        /* Reset padding for media content to look better */
        &:has(.image-content), &:has(.video-content) {
            padding: 5px;
            background: transparent !important; /* Remove background for media */
            box-shadow: none; /* Remove shadow for media */
        }
      }

      &.message-other {
        align-self: stretch;
        
        .message-content-wrapper {
            justify-content: flex-start;
        }
        
        .message-bubble {
          background-color: #fff;
          color: #333;
          border-top-left-radius: 2px;
          border: 1px solid #e9eaec;
        }
      }

      &.message-me {
        align-self: stretch;
        
        .message-content-wrapper {
            justify-content: flex-end;
        }
        
        .message-bubble {
          background-color: #95ec69;
          color: #000;
          border-top-right-radius: 2px;
          margin-right: 0;
        }
      }
    }
  }

  .chat-input-area {
    height: 180px;
    border-top: 1px solid #e9eaec;
    background-color: #fff;
    padding: 10px 20px;
    display: flex;
    flex-direction: column;

    :deep(.emoji-popover) {
      .ant-popover-inner-content {
        padding: 0;
      }
    }

    .toolbar {
      display: flex;
      gap: 15px;
      margin-bottom: 8px;
      
      .tool-btn {
        font-size: 20px;
        color: #666;
        cursor: pointer;
        transition: color 0.2s;
        
        &:hover {
          color: #23ade5;
        }
      }
    }

    .emoji-panel {
      width: 260px;
      max-width: 70vw;
    }

    .emoji-tabs {
      display: flex;
      gap: 8px;
      padding: 10px 10px 0;

      .emoji-tab {
        border: none;
        background: #f5f5f5;
        color: #333;
        border-radius: 6px;
        padding: 6px 10px;
        cursor: pointer;
        font-size: 12px;
        line-height: 1;

        &.active {
          background: #23ade5;
          color: #fff;
        }
      }
    }

    .emoji-grid {
      display: grid;
      grid-template-columns: repeat(8, 1fr);
      gap: 6px;
      padding: 10px;

      .emoji-item {
        width: 100%;
        height: 30px;
        border: none;
        background: transparent;
        cursor: pointer;
        font-size: 18px;
        line-height: 30px;
        border-radius: 6px;

        &:hover {
          background: #f5f5f5;
        }
      }
    }

    .sticker-grid {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 8px;
      padding: 10px;

      .sticker-item {
        border: none;
        background: transparent;
        cursor: pointer;
        padding: 0;
        border-radius: 8px;
        width: 100%;
        height: 40px;
        display: flex;
        align-items: center;
        justify-content: center;

        &:hover {
          background: #f5f5f5;
        }

        img {
          width: 28px;
          height: 28px;
          display: block;
        }
      }
    }

    .input-box {
      flex: 1;
      border: none;
      resize: none;
      outline: none;
      font-size: 14px;
      color: #333;
      background: transparent;
      
      &::placeholder {
        color: #ccc;
      }
    }

    .send-btn-wrapper {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 10px;
      margin-top: 5px;
      
      .tip {
        font-size: 12px;
        color: #999;
      }
      
      .send-btn {
        padding: 6px 24px;
        background-color: #23ade5;
        color: #fff;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        transition: all 0.2s;
        font-size: 14px;
        
        &:disabled {
          background-color: #e5e9ef;
          color: #b8c0cc;
          cursor: not-allowed;
        }
        
        &:hover:not(:disabled) {
          background-color: #1aa0d6;
        }
      }
    }
  }
}
</style>
