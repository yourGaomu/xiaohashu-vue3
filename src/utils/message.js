import { createVNode, render } from 'vue'
import Message from '@/components/common/Message.vue'

const messageInstance = createVNode(Message)
const container = document.createElement('div')
document.body.appendChild(container)
render(messageInstance, container)

export const message = {
  show(msg, duration) {
    if (messageInstance.component.exposed) {
      messageInstance.component.exposed.show(msg, duration)
    }
  },
  warning(msg, duration) {
    this.show(msg, duration)
  },
  error(msg, duration) {
    this.show(msg, duration)
  },
  success(msg, duration) {
    this.show(msg, duration)
  },
  loading(msg, duration) {
    this.show(msg, duration)
    return () => {} // Return dummy hide function
  }
} 
