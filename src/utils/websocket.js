// WsMessagePacket structure and constants
// Matches Java class: com.zhangzc.sharethingchatimpl.netty.WsMessagePacket

export const Commands = {
  LOGIN: 1,      // 登录/认证
  CHAT: 2,       // 单聊消息
  GROUP_CHAT: 3, // 群聊消息
  HEARTBEAT: 4,  // 心跳
  ACK: 100       // 消息确认
};

export const MsgTypes = {
  TEXT: 1,  // 文本
  IMAGE: 2, // 图片
  VOICE: 3, // 语音
  VIDEO: 4  // 视频
};

/**
 * 创建 WsMessagePacket 对象
 * @param {number} command - 命令类型 (来自 Commands)
 * @param {number|null} msgType - 消息类型 (来自 MsgTypes, 仅在 CHAT/GROUP_CHAT 时有效)
 * @param {Object} data - 业务数据载荷
 * @returns {Object} 要发送的数据包
 */
export const createPacket = (command, msgType, data) => {
  return {
    command,
    msgType, // Can be null/undefined for non-chat commands
    data: data || {}
  };
};
