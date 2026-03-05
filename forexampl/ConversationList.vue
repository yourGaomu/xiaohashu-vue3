<template>
  <div class="conversation-list">
    <div class="list-header">
      <span>最近消息</span>
    </div>
    <div style="padding: 10px 16px;">
        <a-input-search
            v-model:value="targetUserId"
            placeholder="输入用户ID"
            enter-button="对话"
            size="small"
            @search="startChatWithUser"
        />
    </div>
    <div class="list-content">
      <div v-if="conversations.length === 0" class="empty-state">
        暂无消息
      </div>
      <div
        v-for="(conv, index) in conversations"
        :key="index"
        class="conversation-item"
        :class="{ active: activeId === getOtherId(conv) }"
        @click="selectConversation(conv)"
      >
        <div class="avatar-wrapper">
          <a-badge :count="getUnreadCount(conv)" :overflow-count="99" :number-style="{ backgroundColor: '#fb7299' }">
            <a-avatar :size="40" :src="getAvatar(conv)" style="background-color: #e7f8f2; color: #23ade5;">
              <template #icon><UserOutlined /></template>
            </a-avatar>
          </a-badge>
        </div>
        <div class="info-wrapper">
          <div class="top-row">
            <span class="nickname">{{ getNickname(conv) }}</span>
            <span class="time">{{ formatTime(conv.lastMessageTime) }}</span>
          </div>
          <div class="bottom-row">
            <span class="last-msg">{{ conv.lastMessageContent || '[暂无消息]' }}</span>
          </div>
        </div>
        <div class="close-btn" @click.stop="removeConversation(conv)">
          <CloseOutlined />
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import moment from 'moment';
import { CloseOutlined, UserOutlined } from '@ant-design/icons-vue';
import normalizeImageSrc from "@/utils/image";

export default {
  name: 'ConversationList',
  components: {
    CloseOutlined,
    UserOutlined
  },
  props: {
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
  },
  data() {
    return {
      targetUserId: ''
    };
  },
  methods: {
    startChatWithUser() {
      if (this.targetUserId) {
        this.$emit('start-chat', this.targetUserId);
        this.targetUserId = '';
      }
    },
    getOtherId(conv) {
      if (!conv || !conv.members) return 'Unknown';
      return conv.members.find(id => id !== this.currentUserId) || 'Unknown';
    },
    getUnreadCount(conv) {
      if (!conv.unreadCounts) return 0;
      return conv.unreadCounts[this.currentUserId] || 0;
    },
    getNickname(conv) {
      const otherId = this.getOtherId(conv);
      const profile = otherId ? this.userProfiles[otherId] : null;
      return (profile && (profile.name || profile.nickname || profile.username)) ? (profile.name || profile.nickname || profile.username) : otherId;
    },
    getAvatar(conv) {
        const otherId = this.getOtherId(conv);
        const profile = otherId ? this.userProfiles[otherId] : null;
        const src = profile && profile.picture ? normalizeImageSrc(profile.picture) : '';
        return src || require('@/assets/img/default_avatar.png');
    },
    formatTime(time) {
      if (!time) return '';
      const date = moment(time);
      if (date.isSame(moment(), 'day')) {
        return date.format('HH:mm');
      } else if (date.isSame(moment().subtract(1, 'day'), 'day')) {
        return '昨天';
      } else {
        return date.format('MM-DD');
      }
    },
    selectConversation(conv) {
      this.$emit('select', conv);
    },
    removeConversation(conv) {
      this.$emit('remove', conv);
    }
  }
};
</script>

<style lang="less" scoped>
.conversation-list {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #fff;
  /* border-right is handled by parent or here if needed */

  .list-header {
    padding: 14px 16px;
    font-size: 14px;
    color: #999;
    /* border-bottom: 1px solid #f0f0f0; */
    display: flex;
    align-items: center;
  }

  .list-content {
    flex: 1;
    overflow-y: auto;
    
    &::-webkit-scrollbar {
      width: 4px;
    }
    &::-webkit-scrollbar-thumb {
      background-color: #e0e0e0;
      border-radius: 2px;
    }
  }

  .empty-state {
    padding: 20px;
    text-align: center;
    color: #ccc;
    font-size: 12px;
  }

  .conversation-item {
    display: flex;
    padding: 12px 16px;
    cursor: pointer;
    position: relative;
    transition: background-color 0.2s;

    &:hover {
      background-color: #f1f2f3;
      
      .close-btn {
        display: flex;
      }
    }

    &.active {
      background-color: #e4e5e7;
    }

    .avatar-wrapper {
      margin-right: 12px;
      display: flex;
      align-items: center;
      flex-shrink: 0;
    }

    .info-wrapper {
      flex: 1;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .top-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;

      .nickname {
        font-size: 14px;
        color: #333;
        font-weight: 500;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 100px;
      }

      .time {
        font-size: 12px;
        color: #999;
        flex-shrink: 0;
      }
    }

    .bottom-row {
      .last-msg {
        font-size: 12px;
        color: #999;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        display: block;
      }
    }

    .close-btn {
      position: absolute;
      right: 5px;
      top: 50%;
      transform: translateY(-50%);
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background-color: rgba(0, 0, 0, 0.2);
      color: #fff;
      display: none;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      cursor: pointer;
      
      &:hover {
        background-color: rgba(0, 0, 0, 0.4);
      }
    }
  }
}
</style>
