<template>
  <div class="chat-sidebar">
    <div class="sidebar-header">
      <span class="icon"><i class="iconfont icon-message"></i></span>
      <span class="text">消息中心</span>
    </div>
    <ul class="nav-menu">
      <li class="nav-item active">
        <span class="dot"></span>
        <span class="label">我的消息</span>
      </li>
      <li class="nav-item">
        <span class="label">回复我的</span>
      </li>
      <li class="nav-item">
        <span class="label">@ 我的</span>
      </li>
      <li class="nav-item">
        <span class="label">收到的赞</span>
      </li>
      <li class="nav-item">
        <span class="label">系统通知</span>
      </li>
    </ul>
    <div class="sidebar-footer">
      <div class="nav-item settings">
        <span class="icon"><i class="iconfont icon-setting"></i></span>
        <span class="label">消息设置</span>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: "ChatSidebar"
};
</script>

<style lang="less" scoped>
.chat-sidebar {
  width: 150px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  padding-top: 20px;
  margin-right: 20px;
  color: #666;

  .sidebar-header {
    display: flex;
    align-items: center;
    padding-left: 20px;
    margin-bottom: 20px;
    font-size: 16px;
    font-weight: bold;
    color: #333;

    .icon {
      margin-right: 8px;
    }
  }

  .nav-menu {
    list-style: none;
    padding: 0;
    margin: 0;

    .nav-item {
      position: relative;
      padding: 12px 20px;
      cursor: pointer;
      font-size: 14px;
      transition: all 0.3s;
      display: flex;
      align-items: center;

      &:hover {
        color: #23ade5;
      }

      &.active {
        color: #23ade5;
        
        .dot {
          display: block;
        }
      }

      .dot {
        display: none;
        position: absolute;
        left: 8px;
        top: 50%;
        transform: translateY(-50%);
        width: 6px;
        height: 6px;
        background-color: #fb7299;
        border-radius: 50%;
      }
    }
  }

  .sidebar-footer {
    margin-top: auto;
    padding-bottom: 20px;

    .nav-item {
      padding: 12px 20px;
      cursor: pointer;
      font-size: 14px;
      display: flex;
      align-items: center;
      
      &:hover {
        color: #23ade5;
      }

      .icon {
        margin-right: 5px;
      }
    }
  }
}
</style>
