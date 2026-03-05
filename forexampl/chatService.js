import axios from 'axios';

const chatAxios = axios.create({
    timeout: 15000
});

// Add auth token interceptor
chatAxios.interceptors.request.use(
    config => {
        const token = window.localStorage.getItem('auth_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    error => Promise.reject(error)
);

export default {
    // Get conversation list
    getConversations(userId, size = 20) {
        return chatAxios.get('/chat-proxy/api/chat/conversations', {
            params: { userId, size }
        });
    },

    // Get chat history
    getHistory(userId1, userId2, size = 20, lastCreateTime = null) {
        const params = { userId1, userId2, size };
        if (lastCreateTime) {
            params.lastCreateTime = lastCreateTime;
        }
        return chatAxios.get('/chat-proxy/api/chat/history', { params });
    },

    // Mark messages as read
    markRead(userId, targetUserId) {
        return chatAxios.post('/chat-proxy/api/chat/read', null, {
            params: { userId, targetUserId }
        });
    },

    // Upload file (video/image)
    uploadFile(file) {
        const formData = new FormData();
        formData.append('file', file);
        return chatAxios.post('/chat-proxy/api/chat/file/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
    }
};
