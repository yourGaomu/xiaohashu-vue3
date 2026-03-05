import axios from '@/axios';

export default {
    // 获取会话列表
    getConversations(userId, size = 20) {
        return axios.get('/chat/conversations', {
            params: { userId, size }
        });
    },

    // 获取聊天记录
    getHistory(userId1, userId2, size = 20, lastCreateTime = null) {
        const params = { userId1, userId2, size };
        if (lastCreateTime) {
            params.lastCreateTime = lastCreateTime;
        }
        return axios.get('/chat/history', { params });
    },

    // 标记消息为已读
    markRead(userId, targetUserId) {
        return axios.post('/chat/read', null, {
            params: { userId, targetUserId }
        });
    },

    // 上传视频
    uploadVideo(file) {
        const formData = new FormData();
        formData.append('file', file);
        return axios.post('/chat/file/video/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
    },

    // 上传图片
    uploadImage(file) {
        const formData = new FormData();
        formData.append('file', file);
        return axios.post('/chat/file/image/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
    }
};
