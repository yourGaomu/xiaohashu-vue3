<template>
  <div v-if="visible" class="fixed inset-0 flex items-center justify-center" style="z-index: 9999;">
    <!-- 遮罩层 -->
    <div class="absolute inset-0 bg-gray-800/25" style="z-index: 9998;" @click="onClose"></div>
    
    <!-- 登录框 -->
    <Transition 
      name="zoom"
      appear
      @before-enter="onBeforeEnter"
      @enter="onEnter"
      @leave="onLeave"
    >
      <div class="relative bg-white rounded-lg w-[480px]" style="z-index: 9999;" ref="modalRef">
        <!-- 关闭按钮 -->
        <button 
          class="absolute right-6 top-6 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full p-2" 
          @click="onClose"
        >
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M6 18L18 6M6 6l12 12" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </button>

        <!-- 登录内容 -->
        <div class="text-center px-[72px] py-10">
          <h2 class="text-[18px] font-bold mb-12">QQ邮箱登录</h2>
          
          <!-- 邮箱输入 -->
          <div class="relative mb-4">
            <div class="flex items-center bg-[#f4f4f4] rounded-3xl h-[48px] px-4">
              <div class="flex items-center text-[15px] text-gray-800">
                <span>@qq.com</span>
                <div class="mx-2 w-[1px] h-[14px] bg-[#ddd]"></div>
              </div>
              <input 
                type="text" 
                placeholder="输入QQ号" 
                class="flex-1 outline-none text-[15px] ml-1 bg-transparent caret-[#ff2442]"
                v-model="qqNumber"
                maxlength="15"
                @input="formatQQNumber"
              >
            </div>
          </div>

          <!-- 验证码输入 -->
          <div class="relative mb-8">
            <div class="flex items-center bg-[#f4f4f4] rounded-3xl h-[48px] px-4">
              <input 
                type="text" 
                placeholder="输入验证码" 
                class="flex-1 outline-none text-[15px] bg-transparent caret-[#ff2442]"
                v-model="code"
                maxlength="6"
                @input="formatCode"
              >
              <button 
                class="text-[15px] font-medium ml-4 cursor-pointer transition-colors"
                :class="buttonClass"
                @click="getCode"
                :disabled="!isQQValid || countdown > 0"
              >
                {{ countdown > 0 ? `重新发送(${countdown}s)` : '获取验证码' }}
              </button>
            </div>
          </div>

          <!-- 登录按钮 -->
          <button 
            class="w-full bg-[#ff2442] text-white rounded-full h-[48px] text-[16px] cursor-pointer
            font-bold hover:bg-opacity-90 mt-5"
            @click="handleLogin"
          >
            登录
          </button>

          <!-- 协议勾选 -->
          <div class="mt-5 text-xs text-gray-700">
            <div class="flex justify-center gap-1">
              <input type="checkbox" class="w-4 h-4" v-model="agreeTerms">
              <div>
                <span>我已阅读并同意</span>
                <a href="#" class="text-[#13386c] cursor-pointer">《用户协议》</a>
                <a href="#" class="text-[#13386c] cursor-pointer">《隐私政策》</a>
                <a href="#" class="text-[#13386c] cursor-pointer">《儿童/青少年个人信息保护规则》</a>
              </div>
            </div>
          </div>

          <!-- 新用户提示 -->
          <div class="mt-8 text-[14px] text-gray-500">
            新用户可直接登录
          </div>
        </div>
      </div>
    </Transition>

    <!-- 添加协议确认模态框 -->
    <TermsConfirmModal
      v-model:visible="showTermsConfirm"
      @confirm="handleConfirmTerms"
    />
  </div>
</template>

<script setup>
import { ref, computed, onUnmounted } from 'vue'
import gsap from 'gsap'
import { message } from '@/utils/message'
import TermsConfirmModal from './TermsConfirmModal.vue'
import { login, getVerificationCode } from '@/api/auth'
import { getUserProfile } from '@/api/user'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:visible'])

const qqNumber = ref('')
const code = ref('')
const agreeTerms = ref(false)

const modalRef = ref(null)

const showTermsConfirm = ref(false)

// 倒计时
const countdown = ref(0)
let timer = null

const onClose = () => {
  emit('update:visible', false)
}

// 验证QQ号格式
const isQQValid = computed(() => {
  return qqNumber.value.length >= 5 && qqNumber.value.length <= 15 && /^\d+$/.test(qqNumber.value)
})

// 按钮样式计算属性
const buttonClass = computed(() => {
  if (countdown.value > 0) {
    return 'text-[#fe2c55]/40 cursor-not-allowed'
  }
  return isQQValid.value 
    ? 'text-[#fe2c55] hover:text-[#f4294f]' 
    : 'text-[#fe2c55]/60 cursor-not-allowed'
})

// 获取验证码
const getCode = () => {
  if (!isQQValid.value || countdown.value > 0) return
  
  // 构建完整邮箱地址
  const email = `${qqNumber.value}@qq.com`
  
  // 调用获取验证码接口
  getVerificationCode(email).then(res => {
    if (!res.success) {
      message.show(res.message)
      return
    }
    
    message.show('验证码已发送')
    
    // 开始倒计时
    countdown.value = 180 // 3分钟
    timer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        clearInterval(timer)
      }
    }, 1000)
  })
}

// 组件卸载时清除定时器
onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
  }
})

// 处理登录
const handleLogin = () => {
  if (!agreeTerms.value) {
    showTermsConfirm.value = true
    return
  }
  
  doLogin()
}

// 确认同意协议
const handleConfirmTerms = () => {
  agreeTerms.value = true
  doLogin()
}

// 执行登录
const doLogin = () => {
  if (!isQQValid.value) {
    message.show('请输入正确的QQ号')
    return
  }
  
  if (!code.value || code.value.length !== 6) {
    message.show('请输入正确的验证码')
    return
  }
  
  // 构建完整邮箱地址
  const email = `${qqNumber.value}@qq.com`
  
  // 调用登录接口
  login({email: email, code: code.value, type: 1}).then(res => {
    console.log(res)
    if (!res.success) {
      message.show('验证码错误')
      return
    }

    // 存储 token
    userStore.setToken(res.data)

    // 获取用户基本信息
    getUserProfile().then(res => {
      if (res.success) {
        userStore.setProfile(res.data)
      }
    })
    
    message.show('登录成功')
    onClose() // 关闭登录框
  })
}

const onBeforeEnter = (el) => {
  gsap.set(el, {
    opacity: 0,
    scale: 0.5,
    y: 40
  })
}

const onEnter = (el) => {
  gsap.to(el, {
    opacity: 1,
    scale: 1,
    y: 0,
    duration: 0.3,
    ease: 'back.out(1.7)'
  })
}

const onLeave = (el) => {
  gsap.to(el, {
    opacity: 0,
    scale: 0.5,
    duration: 0.2,
    ease: 'power2.in'
  })
}

// 格式化QQ号 - 只允许输入数字
const formatQQNumber = (event) => {
  // 移除所有非数字字符
  let value = event.target.value.replace(/\D/g, '')
  
  // 限制长度为5-15位数字
  if (value.length > 15) {
    value = value.slice(0, 15)
  }
  
  qqNumber.value = value
}

// 格式化验证码 - 只允许输入数字
const formatCode = (event) => {
  // 移除所有非数字字符
  let value = event.target.value.replace(/\D/g, '')
  
  // 限制长度为6位数字
  if (value.length > 6) {
    value = value.slice(0, 6)
  }
  
  code.value = value
}
</script>

<style scoped>
.zoom-move {
  transition: transform 0.3s ease-out;
}

/* 可选：禁用 Chrome 浏览器的自动填充背景色 */
input:-webkit-autofill,
input:-webkit-autofill:hover,
input:-webkit-autofill:focus {
  -webkit-box-shadow: 0 0 0 30px white inset !important;
}
</style>