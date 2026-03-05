<template>
  <div class="ai-chat-container">
    <!-- Sidebar -->
    <div class="sidebar" :class="{ open: sidebarOpen }">
      <div class="sidebar-header">
        <div class="brand">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM12 6C13.66 6 15 7.34 15 9C15 10.66 13.66 12 12 12C10.34 12 9 10.66 9 9C9 7.34 10.34 6 12 6ZM12 18C9.33 18 7 16.67 7 15C7 14.4 7.2 13.9 7.5 13.5C8.8 14.5 10.4 15 12 15C13.6 15 15.2 14.5 16.5 13.5C16.8 13.9 17 14.4 17 15C17 16.67 14.67 18 12 18Z" fill="#3b82f6"/>
          </svg>
          AI Assistant
        </div>
        <div class="home-btn" @click="goHome" :title="$t('common.backHome') || '回到首页'">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
        </div>
        <div class="action-buttons">
          <button class="btn btn-primary btn-block" @click="startNewChat">
            <span>{{ $t('chat.newChat') }}</span>
          </button>
          <button class="btn btn-icon" @click="fetchSessionList" :title="$t('chat.refreshList')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M23 4v6h-6M1 20v-6h6"></path>
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
            </svg>
          </button>
        </div>
      </div>
      
      <div class="session-list">
        <div v-if="sessions.length === 0" class="empty-state">{{ $t('chat.noHistory') }}</div>
        <div 
          v-for="session in sessions" 
          :key="session.sessionId" 
          class="session-item" 
          :class="{ active: currentSessionId === session.sessionId }"
          @click="switchSession(session.sessionId)"
        >
          <div class="session-title" :title="session.title">{{ session.title || $t('chat.untitledSession') }}</div>
          <div class="session-time">{{ formatTime(session.updatedAt) }}</div>
        </div>
      </div>

      <div class="sidebar-footer">
        <div class="form-group">
          <label>{{ $t('chat.identity') }}</label>
          <input class="form-input" :value="userQQ" disabled :title="$t('chat.useCurrentUser')" />
        </div>
      </div>
    </div>

    <!-- Main Content -->
    <div class="main-content">
      <!-- Top Bar -->
      <div class="top-bar">
        <div class="top-left">
          <div class="sidebar-toggle" @click="sidebarOpen = !sidebarOpen">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </div>
          <div style="display: flex; flex-direction: column;">
            <div style="display:flex; gap: 8px; align-items: center;">
              <select v-model="selectedModel" class="form-input" style="padding: 4px 8px; height: 32px; min-width: 160px; font-size: 0.8rem;">
                <option value="">{{ $t('chat.autoModel') }}</option>
                <option value="custom">{{ $t('chat.custom') }}</option>
                <optgroup v-for="(group, name) in modelOptions" :key="name" :label="name">
                  <option v-for="model in group" :key="model.id" :value="model.id">
                    {{ model.modelName }} ({{ model.modelCode }})
                  </option>
                </optgroup>
              </select>
              <input v-if="selectedModel === 'custom'" v-model="customModelId" class="form-input" :placeholder="$t('chat.modelId')" style="padding: 4px 8px; height: 32px; width: 120px; font-size: 0.8rem;" />
            </div>
            
            <!-- Vision Model Selector -->
            <div v-if="imageUrl" style="display:flex; gap: 8px; align-items: center; margin-top: 4px;">
              <select v-model="selectedVisionModel" class="form-input" style="padding: 4px 8px; height: 32px; min-width: 160px; font-size: 0.8rem;">
                <option value="">{{ $t('chat.autoVision') }}</option>
                <option value="custom">{{ $t('chat.custom') }}</option>
                <optgroup v-for="(group, name) in visionModelOptions" :key="name" :label="name">
                  <option v-for="model in group" :key="model.id" :value="model.id">
                    {{ model.modelName }} ({{ model.modelCode }})
                  </option>
                </optgroup>
              </select>
              <input v-if="selectedVisionModel === 'custom'" v-model="customVisionModelId" class="form-input" :placeholder="$t('chat.visionId')" style="padding: 4px 8px; height: 32px; width: 120px; font-size: 0.8rem;" />
            </div>
          </div>
          <div class="status-badge" :style="{ color: statusColor }">{{ statusText }}</div>
        </div>
        
        <button class="settings-toggle" :class="{ active: settingsOpen }" @click.stop="settingsOpen = !settingsOpen" :title="$t('chat.settings')">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
        </button>
      </div>

      <!-- Settings Panel -->
      <div class="settings-panel" :class="{ open: settingsOpen }" @click.stop>
        <h3 class="settings-title">{{ $t('chat.configuration') }}</h3>
        
        <div class="form-group hidden">
            <label>{{ $t('chat.serviceUrl') }}</label>
            <input v-model="baseUrl" class="form-input" />
        </div>

        <div class="form-group">
            <label>{{ $t('chat.webSearch') }}</label>
            <select v-model="searchMode" class="form-input">
                <option value="">{{ $t('chat.autoDefault') }}</option>
                <option value="true">{{ $t('chat.forceEnable') }}</option>
                <option value="false">{{ $t('chat.forceDisable') }}</option>
            </select>
        </div>
      </div>

      <!-- Chat Area -->
      <div class="chat-container" ref="chatBox">
        <div v-for="(msg, index) in messages" :key="index" class="bubble" :class="msg.type">
           <div class="markdown-body" v-html="renderMarkdown(msg.content)"></div>
           <div class="bubble-time" v-if="msg.time">{{ msg.time }}</div>
        </div>
        <div v-if="streaming" class="bubble ai">
           <div class="markdown-body" v-html="renderMarkdown(currentStreamContent || '...')"></div>
        </div>
      </div>

      <!-- Input Area -->
      <div class="input-area">
        <div class="input-container" 
             :class="{ 'drag-over': isDragging }"
             @dragover.prevent="isDragging = true"
             @dragleave.prevent="isDragging = false"
             @drop.prevent="handleDrop">
             
          <div class="input-header">
            <button class="upload-btn" :title="$t('chat.uploadImage')" @click="$refs.fileInput.click()">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                    <circle cx="8.5" cy="8.5" r="1.5"></circle>
                    <polyline points="21 15 16 10 5 21"></polyline>
                </svg>
            </button>
            <input type="file" ref="fileInput" accept="image/*" class="hidden" @change="handleFileSelect" />
            
            <div class="image-preview-container" v-if="imageUrl">
                <div class="image-preview-item" :style="{ backgroundImage: `url(${imageUrl})` }">
                    <div class="image-preview-remove" @click="clearImage">&times;</div>
                </div>
            </div>
          </div>
          
          <textarea 
            v-model="inputMessage" 
            ref="textarea"
            :placeholder="$t('chat.inputPlaceholder')"
            @keydown.ctrl.enter="sendMessage"
            @input="adjustHeight"
            :disabled="streaming"
          ></textarea>
          
          <div class="input-footer">
            <div class="helper-text">{{ $t('chat.markdownSupported') }}</div>
            <div class="action-buttons">
              <button class="btn" @click="clearChat" :title="$t('chat.clearChat')">{{ $t('chat.clear') }}</button>
              <button v-if="streaming" class="btn btn-primary" style="background: #ef4444; border-color: #ef4444;" @click="stopStream">{{ $t('chat.stop') }}</button>
              <button v-else class="btn btn-primary" @click="sendMessage">{{ $t('chat.send') }}</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Image Modal -->
    <div v-if="showImageModal" class="image-modal" @click="showImageModal = false">
        <span class="image-modal-close">&times;</span>
        <img :src="modalImageUrl" :alt="$t('chat.fullSize')" @click.stop>
    </div>
  </div>
</template>

<script>
import { marked } from 'marked';
import hljs from 'highlight.js';
import 'highlight.js/styles/github.min.css';

// Configure marked
const renderer = new marked.Renderer();
renderer.table = function(header, body) {
    if (body) body = body.trim();
    return `<div style="overflow-x: auto;"><table class="chat-table"><thead>${header}</thead><tbody>${body}</tbody></table></div>`;
};
renderer.list = function(body, ordered, start) {
    const type = ordered ? 'ol' : 'ul';
    const startAttr = (ordered && start !== 1) ? ` start="${start}"` : '';
    return `<${type}${startAttr} style="margin: 4px 0; padding-left: 20px;">${body}</${type}>`;
};

marked.use({ renderer });

marked.setOptions({
    highlight: function(code, lang) {
        if (lang && hljs.getLanguage(lang)) {
            return hljs.highlight(code, { language: lang }).value;
        }
        return hljs.highlightAuto(code).value;
    },
    breaks: true,
    gfm: true
});

export default {
  name: 'AIChat',
  data() {
    return {
      baseUrl: 'http://localhost:9211',
      sidebarOpen: true,
      settingsOpen: false,
      statusText: 'Ready',
      statusColor: 'var(--text-secondary)',
      
      // Models
      modelOptions: {},
      visionModelOptions: {},
      selectedModel: '',
      customModelId: '',
      selectedVisionModel: '',
      customVisionModelId: '',
      searchMode: '',
      
      // Chat
      messages: [],
      currentStreamContent: '',
      streaming: false,
      inputMessage: '',
      imageUrl: '',
      isDragging: false,
      
      // Session
      sessions: [],
      currentSessionId: '',
      
      // Image Modal
      showImageModal: false,
      modalImageUrl: '',
      
      controller: null
    };
  },
  computed: {
    userQQ() {
      // Get user ID from store
      return this.$store.state.userId || '';
    }
  },
  created() {
    // Check if user is logged in
    if (!this.userQQ) {
        this.$message.warning(this.$t('chat.pleaseLogin'));
        this.$router.push('/');
        return;
    }
    
    this.statusText = this.$t('chat.ready');
    this.loadModels();
    this.fetchSessionList();
    
    // Add event listener for clicking outside settings
    document.addEventListener('click', this.handleOutsideClick);
  },
  beforeUnmount() {
    document.removeEventListener('click', this.handleOutsideClick);
    if (this.controller) {
        this.controller.abort();
    }
  },
  methods: {
    goHome() {
        this.$router.push('/');
    },
    
    handleOutsideClick(e) {
        const panel = this.$el.querySelector('.settings-panel');
        const toggle = this.$el.querySelector('.settings-toggle');
        if (panel && !panel.contains(e.target) && toggle && !toggle.contains(e.target)) {
            this.settingsOpen = false;
        }
    },
    
    preprocessMarkdown(text) {
        if (!text) return text;
        
        // 1. Ensure tables have empty lines before them to trigger markdown parsing
        // Replace "text\n|header|" with "text\n\n|header|"
        text = text.replace(/([^\n])\n(\|.*\|)\n(\|[-:| ]+\|)/g, '$1\n\n$2\n$3');
        // Handle case where newline might be missing completely
        text = text.replace(/([^\n])(\|.*\|)\n(\|[-:| ]+\|)/g, '$1\n\n$2\n$3');

        // Only apply auto-closing logic if we are strictly in streaming mode or if the text seems incomplete
        // (For this simple implementation, we apply it generally as it's non-destructive for display)
        
        // 2. Auto-close code blocks
        // Count number of triple backticks to see if we have an open block
        const codeBlockCount = (text.match(/```/g) || []).length;
        if (codeBlockCount % 2 !== 0) {
            text += '\n```';
        }

        // 3. Auto-complete incomplete table rows
        const lines = text.split('\n');
        if (lines.length > 0) {
            const lastLine = lines[lines.length - 1].trim();
            // Basic detection of a pipe-separated line
            if (lastLine.startsWith('|')) {
                 // If it doesn't end with a pipe, close it
                 if (!lastLine.endsWith('|')) {
                     text += ' |';
                 }
            }
        }
        
        // 4. Auto-complete bold/italic
        // Count asterisks and underscores to see if we have unclosed formatting
        const boldCount = (text.match(/\*\*/g) || []).length;
        if (boldCount % 2 !== 0) {
            text += '**';
        }
        
        return text;
    },
    
    renderMarkdown(text) {
        try {
            return marked.parse(this.preprocessMarkdown(text));
        } catch (e) {
            return text;
        }
    },
    
    formatTime(time) {
        if (!time) return '';
        if (Array.isArray(time)) {
            const [y, m, d, h, min] = time;
            return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')} ${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
        }
        return new Date(time).toLocaleString();
    },
    
    setStatus(text, type = 'normal') {
        this.statusText = text;
        if (type === 'error') this.statusColor = '#ef4444';
        else if (type === 'active') this.statusColor = '#3b82f6';
        else this.statusColor = 'var(--text-secondary)';
    },
    
    async loadModels() {
        try {
            this.setStatus(this.$t('chat.loadingModels'), 'active');
            const response = await fetch(`${this.baseUrl}/api/model/getModelSelect`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
            
            if (response.ok) {
                const data = await response.json();
                const grouped = data && data.data && data.data.modelResult ? data.data.modelResult : {};
                
                // Helper functions
                const isVision = (m) => {
                    const type = (m.modelType || "").toLowerCase();
                    const code = (m.modelCode || "").toLowerCase();
                    const keywords = ["vision", "multimodal", "text2image", "text2video", "image", "video", "vl"];
                    return keywords.some((key) => type.includes(key) || code.includes(key));
                };
                const isEmbedding = (m) => (m.modelType || "").toLowerCase().includes("embedding") || (m.modelCode || "").toLowerCase().includes("embedding");
                const isRerank = (m) => (m.modelType || "").toLowerCase().includes("rerank") || (m.modelCode || "").toLowerCase().includes("rerank");
                
                // Process Text Models
                const textModels = {};
                Object.values(grouped).flat().forEach(m => {
                    if (!isVision(m) && !isEmbedding(m) && !isRerank(m)) {
                        if (!textModels["Text Models"]) textModels["Text Models"] = [];
                        textModels["Text Models"].push(m);
                    }
                });
                this.modelOptions = textModels;
                
                // Process Vision Models
                const visionModels = {};
                Object.values(grouped).flat().forEach(m => {
                    if (isVision(m)) {
                        if (!visionModels["Vision Models"]) visionModels["Vision Models"] = [];
                        visionModels["Vision Models"].push(m);
                    }
                });
                this.visionModelOptions = visionModels;
                
                this.setStatus(this.$t('chat.ready'));
            } else {
                this.setStatus(this.$t('chat.loadModelsFailed'), 'error');
            }
        } catch (e) {
            this.setStatus(this.$t('chat.errorLoadingModels'), 'error');
            console.error(e);
        }
    },
    
    async fetchSessionList() {
        if (!this.userQQ) return;
        
        try {
            const response = await fetch(`${this.baseUrl}/getSessionList`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ qq: this.userQQ })
            });
            
            if (response.ok) {
                this.sessions = await response.json();
            }
        } catch (e) {
            console.error("Failed to fetch sessions", e);
        }
    },
    
    async switchSession(id) {
        if (this.currentSessionId === id) return;
        this.currentSessionId = id;
        this.messages = [];
        this.setStatus(this.$t('chat.loadingHistory'), 'active');
        
        try {
            const response = await fetch(`${this.baseUrl}/getHistory`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ sessionId: id })
            });
            
            if (response.ok) {
                const history = await response.json();
                if (history && history.length > 0) {
                    this.messages = history.map(msg => ({
                        type: msg.role === 'user' ? 'user' : (msg.role === 'system' ? 'system' : 'ai'),
                        content: (msg.content || "").replace(/<vision_context>[\s\S]*?<\/vision_context>/g, "").trim(),
                        time: msg.createTime
                    }));
                } else {
                    this.messages = [];
                }
                this.setStatus(this.$t('chat.historyLoaded'));
                this.scrollToBottom();
            } else {
                this.setStatus(this.$t('chat.failedToLoadHistory'), 'error');
            }
        } catch (e) {
            this.setStatus(this.$t('chat.errorLoadingHistory'), 'error');
        }
    },
    
    startNewChat() {
        this.currentSessionId = '';
        this.messages = [];
        this.currentStreamContent = '';
        this.setStatus(this.$t('chat.newChatStarted'));
    },
    
    async sendMessage() {
        if (this.streaming) return;
        if (!this.inputMessage.trim() && !this.imageUrl) {
            this.$message.warning(this.$t('chat.enterMessageOrImage'));
            return;
        }
        
        const message = this.inputMessage;
        const imageUrl = this.imageUrl;
        
        // Add user message
        let displayMsg = message;
        if (imageUrl) {
            displayMsg += `\n\n![uploaded_image](${imageUrl})`;
        }
        
        this.messages.push({
            type: 'user',
            content: displayMsg,
            time: new Date().toLocaleString()
        });
        
        // Clear input
        this.inputMessage = '';
        this.imageUrl = '';
        this.adjustHeight();
        this.scrollToBottom();
        
        // Prepare API call
        const modelId = this.selectedModel === 'custom' ? parseInt(this.customModelId) : (this.selectedModel ? parseInt(this.selectedModel) : null);
        const visionModelId = this.selectedVisionModel === 'custom' ? parseInt(this.customVisionModelId) : (this.selectedVisionModel ? parseInt(this.selectedVisionModel) : null);
        
        const payload = {
            message: message,
            qq: this.userQQ,
            modelId: modelId,
            visionModelId: visionModelId,
            imageUrl: imageUrl,
            sessionId: this.currentSessionId || null,
            enableWebSearch: this.searchMode === 'true' ? true : (this.searchMode === 'false' ? false : null)
        };
        
        this.streaming = true;
        this.currentStreamContent = '';
        this.setStatus(this.$t('chat.connecting'), 'active');
        
        this.controller = new AbortController();
        
        try {
            const response = await fetch(`${this.baseUrl}/chat/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
                signal: this.controller.signal
            });
            
            if (!response.ok) {
                const text = await response.text();
                this.messages.push({
                    type: 'ai',
                    content: `Request Failed: ${text || response.status}`
                });
                this.streaming = false;
                this.setStatus(this.$t('chat.error'), 'error');
                return;
            }
            
            const reader = response.body.getReader();
            const decoder = new TextDecoder("utf-8");
            let buffer = "";
            let currentEvent = "";
            
            this.setStatus(this.$t('chat.streaming'), 'active');
            
            while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split(/\r?\n/);
                buffer = lines.pop();
                
                for (const line of lines) {
                    const trimmed = line.trim();
                    if (!trimmed) continue;
                    
                    let dataText = null;
                    
                    if (/^data:\s*event:\s*session$/.test(trimmed)) {
                        currentEvent = "session";
                        continue;
                    }
                    
                    const combined = trimmed.match(/^event:\s*([^\s]+)\s*data:\s*(.+)$/);
                    if (combined) {
                        currentEvent = combined[1].trim();
                        dataText = combined[2];
                    } else if (trimmed.startsWith("event:")) {
                        currentEvent = trimmed.replace(/^event:\s*/, "").trim();
                        continue;
                    } else if (trimmed.startsWith("data:")) {
                        dataText = trimmed.replace(/^data:\s*/, "");
                    } else {
                        const eventIndex = trimmed.indexOf("event:");
                        const dataIndex = trimmed.indexOf("data:");
                        if (eventIndex > -1 && dataIndex > -1 && eventIndex < dataIndex) {
                            const eventPart = trimmed.slice(eventIndex, dataIndex);
                            currentEvent = eventPart.replace(/^event:\s*/, "").trim();
                            dataText = trimmed.slice(dataIndex).replace(/^data:\s*/, "");
                        } else {
                            continue;
                        }
                    }
                    
                    if (!dataText) continue;
                    
                    if (currentEvent === "session" || this.tryHandleSessionMeta(dataText)) {
                         // Session info handled in helper
                         currentEvent = "";
                         continue;
                    }
                    
                    this.currentStreamContent += dataText;
                    this.scrollToBottom();
                }
            }
            
            // Push final message
            this.messages.push({
                type: 'ai',
                content: this.currentStreamContent,
                time: new Date().toLocaleString()
            });
            this.currentStreamContent = '';
            this.setStatus(this.$t('chat.done'));
            
        } catch (e) {
            if (e.name === 'AbortError') {
                this.setStatus(this.$t('chat.stopped'));
                // Push partial content
                if (this.currentStreamContent) {
                     this.messages.push({
                        type: 'ai',
                        content: this.currentStreamContent + " [" + this.$t('chat.stopped') + "]",
                        time: new Date().toLocaleString()
                    });
                    this.currentStreamContent = '';
                }
            } else {
                this.setStatus(this.$t('chat.error'), 'error');
                this.messages.push({
                    type: 'ai',
                    content: `Error: ${e.message}`
                });
            }
        } finally {
            this.streaming = false;
            this.controller = null;
        }
    },
    
    tryHandleSessionMeta(text) {
        if (!text.trim().startsWith("{") || !text.includes("sessionId")) return false;
        try {
            const meta = JSON.parse(text);
            if (meta && meta.sessionId) {
                this.currentSessionId = meta.sessionId;
                if (meta.title) {
                    this.fetchSessionList();
                }
                return true;
            }
        } catch (e) {
            return false;
        }
        return false;
    },
    
    stopStream() {
        if (this.controller) {
            this.controller.abort();
        }
    },
    
    async clearChat() {
        if (!confirm(this.$t('chat.confirmClear'))) return;
        
        this.messages = [];
        const payload = {
            qq: this.userQQ,
            sessionId: this.currentSessionId
        };
        
        if (this.currentSessionId) {
            try {
                await fetch(`${this.baseUrl}/chat/delete`, {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });
                this.currentSessionId = '';
                this.setStatus(this.$t('chat.cleared'));
                this.fetchSessionList();
            } catch (e) {
                this.setStatus(this.$t('chat.errorClearing'), 'error');
            }
        } else {
             this.setStatus(this.$t('chat.cleared'));
        }
    },
    
    // File Handling
    handleFileSelect(e) {
        if (e.target.files && e.target.files[0]) {
            this.uploadFile(e.target.files[0]);
        }
    },
    
    handleDrop(e) {
        this.isDragging = false;
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            const file = e.dataTransfer.files[0];
            if (file.type.startsWith("image/")) {
                this.uploadFile(file);
            } else {
                this.$message.error(this.$t('chat.onlyImages'));
            }
        }
    },
    
    async uploadFile(file) {
        const formData = new FormData();
        formData.append("file", file);
        
        this.setStatus(this.$t('chat.uploadingImage'), 'active');
        try {
            const response = await fetch(`${this.baseUrl}/api/chat/upload/image`, {
                method: "POST",
                body: formData
            });
            
            if (response.ok) {
                const result = await response.json();
                if (result.code === 200) {
                    this.imageUrl = result.data;
                    this.setStatus(this.$t('chat.imageUploaded'));
                } else {
                    this.setStatus(`${this.$t('chat.uploadFailed')}${result.msg}`, 'error');
                }
            } else {
                this.setStatus(`${this.$t('chat.uploadFailed')}${response.status}`, 'error');
            }
        } catch (e) {
            this.setStatus(`${this.$t('chat.uploadError')}${e.message}`, 'error');
        }
        this.$refs.fileInput.value = '';
    },
    
    clearImage() {
        this.imageUrl = '';
    },
    
    adjustHeight() {
        const el = this.$refs.textarea;
        el.style.height = 'auto';
        el.style.height = (el.scrollHeight) + 'px';
    },
    
    scrollToBottom() {
        this.$nextTick(() => {
            const box = this.$refs.chatBox;
            if (box) {
                box.scrollTop = box.scrollHeight;
            }
        });
    }
  }
};
</script>

<style scoped>
:root {
    --bg-color: #f8fafc;
    --sidebar-bg: #ffffff;
    --panel-bg: #ffffff;
    --border-color: #e2e8f0;
    --primary-color: #10b981;
    --primary-hover: #059669;
    --text-color: #334155;
    --text-secondary: #64748b;
    --bubble-user: #10b981;
    --bubble-ai: #ffffff;
    --input-bg: #ffffff;
}

.ai-chat-container {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    margin: 0;
    background-color: #f8fafc;
    color: #334155;
    height: 100vh;
    display: flex;
    overflow: hidden;
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    z-index: 1000;
}

/* Sidebar */
.sidebar {
    width: 280px;
    background-color: #ffffff;
    border-right: 1px solid #e2e8f0;
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    transition: transform 0.3s ease;
    box-shadow: 4px 0 24px rgba(0,0,0,0.02);
    z-index: 20;
}

.sidebar-header {
    padding: 20px;
    border-bottom: 1px solid #e2e8f0;
    position: relative;
}

.brand {
    font-size: 1.2rem;
    font-weight: 700;
    margin-bottom: 16px;
    display: flex;
    align-items: center;
    gap: 8px;
    color: #334155;
}

.home-btn {
    position: absolute;
    top: 20px;
    right: 20px;
    cursor: pointer;
    padding: 6px;
    border-radius: 6px;
    color: #64748b;
    display: flex;
    align-items: center;
    transition: all 0.2s;
}

.home-btn:hover {
    background-color: #f1f5f9;
    color: #3b82f6;
}

.action-buttons {
    display: flex;
    gap: 8px;
}

.btn {
    padding: 8px 12px;
    border-radius: 8px;
    border: 1px solid #e2e8f0;
    background: #ffffff;
    color: #334155;
    cursor: pointer;
    font-size: 0.85rem;
    transition: all 0.2s;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-weight: 500;
    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
}
.btn:hover {
    background: #f1f5f9;
    border-color: #cbd5e1;
    transform: translateY(-1px);
}
.btn-primary {
    background: #10b981;
    border-color: #10b981;
    color: white;
}
.btn-primary:hover {
    background: #059669;
}
.btn-block {
    width: 100%;
    flex: 1;
}
.btn-icon {
    padding: 8px;
    width: 36px;
}

.session-list {
    flex: 1;
    overflow-y: auto;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.session-item {
    padding: 12px;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.2s;
    border: 1px solid transparent;
    background: transparent;
    color: #334155;
}
.session-item:hover {
    background: #f1f5f9;
}
.session-item.active {
    background: #ecfdf5;
    border-color: #10b981;
    color: #059669;
}
.session-title {
    font-size: 0.9rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-bottom: 4px;
    font-weight: 500;
}
.session-time {
    font-size: 0.75rem;
    color: #64748b;
}

.empty-state {
    padding: 20px;
    text-align: center;
    color: #94a3b8;
    font-style: italic;
    font-size: 0.9rem;
}

.sidebar-footer {
    padding: 16px;
    border-top: 1px solid #e2e8f0;
    background: #f8fafc;
}

/* Forms */
.form-group {
    margin-bottom: 12px;
}
.form-group label {
    display: block;
    font-size: 0.75rem;
    color: #64748b;
    margin-bottom: 6px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
}
.form-input {
    width: 100%;
    padding: 8px 12px;
    border-radius: 8px;
    border: 1px solid #e2e8f0;
    background: #f8fafc;
    color: #334155;
    font-size: 0.875rem;
    box-sizing: border-box;
    transition: all 0.2s;
}
.form-input:focus {
    outline: none;
    border-color: #10b981;
    box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.1);
}
.hidden { display: none !important; }

/* Main Chat Area */
.main-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    position: relative;
    min-width: 0;
    background: #f8fafc;
}

.top-bar {
    height: 60px;
    padding: 0 24px;
    border-bottom: 1px solid #e2e8f0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: rgba(255, 255, 255, 0.8);
    backdrop-filter: blur(10px);
    z-index: 10;
}

.top-left {
    display: flex;
    align-items: center;
    gap: 16px;
}

.status-badge {
    font-size: 0.75rem;
    padding: 4px 10px;
    border-radius: 20px;
    background: #f1f5f9;
    color: #64748b;
    display: flex;
    align-items: center;
    gap: 6px;
    border: 1px solid #e2e8f0;
}

.settings-toggle {
    background: transparent;
    border: 1px solid #e2e8f0;
    color: #64748b;
    width: 36px;
    height: 36px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s;
}
.settings-toggle:hover, .settings-toggle.active {
    background: #ffffff;
    color: #10b981;
    border-color: #10b981;
    box-shadow: 0 2px 5px rgba(0,0,0,0.05);
}

/* Settings Panel */
.settings-panel {
    position: absolute;
    top: 70px;
    right: 24px;
    width: 320px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 20px;
    z-index: 100;
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
    display: none;
    opacity: 0;
    transform: translateY(-10px);
    transition: all 0.2s ease;
}
.settings-panel.open {
    display: block;
    opacity: 1;
    transform: translateY(0);
}
.settings-title {
    margin-top: 0; 
    font-size: 1rem; 
    margin-bottom: 16px; 
    border-bottom: 1px solid #e2e8f0; 
    padding-bottom: 8px;
}

.chat-container {
    flex: 1;
    overflow-y: auto;
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 24px;
    scroll-behavior: smooth;
}

.bubble {
    max-width: 800px;
    width: fit-content;
    padding: 16px 20px;
    border-radius: 12px;
    line-height: 1.6;
    position: relative;
    box-shadow: 0 2px 5px rgba(0,0,0,0.03);
}

.bubble.user {
    background-color: #10b981;
    align-self: flex-end;
    border-bottom-right-radius: 2px;
    color: white;
    box-shadow: 0 4px 15px rgba(16, 185, 129, 0.2);
}

.bubble.ai {
    background-color: #ffffff;
    align-self: flex-start;
    border-bottom-left-radius: 2px;
    border: 1px solid #e2e8f0;
}

.bubble.system {
    background: #f8fafc;
    border: 1px dashed #e2e8f0;
    align-self: center;
    color: #64748b;
    font-size: 0.85rem;
    padding: 8px 16px;
    max-width: 90%;
    text-align: center;
    box-shadow: none;
}

/* Markdown Overrides */
::v-deep .markdown-body {
    background-color: transparent !important;
    font-family: inherit !important;
    font-size: 1rem !important;
    color: inherit !important;
}
.bubble.user ::v-deep .markdown-body {
    color: white !important;
}
.bubble.user ::v-deep .markdown-body a {
    color: #e0f2fe !important;
}
.bubble.user ::v-deep .markdown-body code {
    background-color: rgba(255,255,255,0.2) !important;
    color: white !important;
}
.bubble.user ::v-deep .markdown-body pre {
    background-color: rgba(0,0,0,0.2) !important;
}
.bubble ::v-deep pre {
    background: #f6f8fa;
    padding: 16px;
    border-radius: 8px;
    overflow-x: auto;
    margin: 12px 0;
    border: 1px solid #d0d7de;
}

.bubble-time {
    font-size: 0.7rem;
    opacity: 0.7;
    margin-top: 6px;
    text-align: right;
    user-select: none;
}

/* Table Styles */
::v-deep .chat-table {
    border-collapse: collapse;
    margin: 12px 0;
    width: 100%;
    font-size: 0.9em;
}
::v-deep .chat-table th, ::v-deep .chat-table td {
    border: 1px solid #e2e8f0;
    padding: 8px 12px;
    text-align: left;
}
::v-deep .chat-table th {
    background-color: #f1f5f9;
    font-weight: 600;
}
::v-deep .chat-table tr:nth-child(even) {
    background-color: #f8fafc;
}

/* Input Area */
.input-area {
    padding: 24px;
    background: linear-gradient(to top, #f8fafc 80%, transparent);
}

.input-container {
    max-width: 900px;
    margin: 0 auto;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 16px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    box-shadow: 0 10px 30px -5px rgba(0, 0, 0, 0.05);
    transition: border-color 0.2s, box-shadow 0.2s;
}
.input-container:focus-within {
    border-color: #10b981;
    box-shadow: 0 10px 30px -5px rgba(16, 185, 129, 0.15);
}
.input-container.drag-over {
    border-color: #10b981;
    background: #ecfdf5;
}

.input-header {
    display: flex;
    gap: 12px;
    align-items: center;
    padding-bottom: 8px;
    border-bottom: 1px solid #e2e8f0;
}

.upload-btn {
    background: transparent;
    border: none;
    color: #64748b;
    cursor: pointer;
    padding: 4px;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
}
.upload-btn:hover {
    background: #f1f5f9;
    color: #10b981;
}

.image-preview-container {
    padding: 8px 0;
    display: flex;
    gap: 8px;
    overflow-x: auto;
}
.image-preview-item {
    position: relative;
    width: 60px;
    height: 60px;
    border-radius: 6px;
    border: 1px solid #e2e8f0;
    background-size: cover;
    background-position: center;
    flex-shrink: 0;
}
.image-preview-remove {
    position: absolute;
    top: -6px;
    right: -6px;
    width: 18px;
    height: 18px;
    background: #ef4444;
    color: white;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 12px;
    border: 2px solid white;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

textarea {
    width: 100%;
    background: transparent;
    border: none;
    color: #334155;
    resize: none;
    min-height: 50px;
    max-height: 200px;
    font-family: inherit;
    font-size: 1rem;
    line-height: 1.5;
    padding: 0;
}
textarea:focus {
    outline: none;
}

.input-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 4px;
}

.helper-text {
    font-size: 0.75rem;
    color: #64748b;
}

/* Image Modal */
.image-modal {
    position: fixed;
    z-index: 1000;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0,0,0,0.9);
    display: flex;
    justify-content: center;
    align-items: center;
}
.image-modal img {
    max-width: 95%;
    max-height: 95%;
    object-fit: contain;
    border-radius: 4px;
}
.image-modal-close {
    position: absolute;
    top: 20px;
    right: 30px;
    color: white;
    font-size: 30px;
    cursor: pointer;
}

@media (max-width: 768px) {
    .sidebar {
        position: absolute;
        left: -280px;
        height: 100%;
        z-index: 50;
        box-shadow: 10px 0 25px rgba(0,0,0,0.1);
    }
    .sidebar.open {
        left: 0;
    }
    .top-bar {
        padding: 0 16px;
    }
    .input-area {
        padding: 12px;
    }
    .bubble {
        max-width: 90%;
    }
}
</style>
