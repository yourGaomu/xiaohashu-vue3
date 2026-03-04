import { createRouter, createWebHistory } from 'vue-router'
import BasicLayout from '@/layouts/BasicLayout.vue'

const router = createRouter({
  // 使用构建时的 BASE_URL，确保在子路径（如 /fakebook/）部署时路由正常
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: BasicLayout,
      redirect: '/discover',
      children: [
        {
          path: '/discover',
          name: 'Discover',
          component: () => import('@/views/Discover.vue')
        },
        {
          path: '/notifications',
          name: 'Notifications',
          component: () => import('@/views/Notifications.vue')
        },
        {
          path: '/user/profile/:userId',
          name: 'Profile',
          component: () => import('@/views/Profile.vue')
        },
        {
          path: '/search',
          name: 'Search',
          component: () => import('@/views/SearchResult.vue')
        },
        {
          path: '/user/:userId/relation',
          name: 'RelationList',
          component: () => import('@/views/RelationList.vue')
        }
      ]
    }
  ]
})

export default router
