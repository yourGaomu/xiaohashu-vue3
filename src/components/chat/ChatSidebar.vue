<template>
  <div class="w-[150px] flex-shrink-0 flex flex-col pt-5 mr-5 text-gray-500 bg-white h-full border-r border-gray-100">
    <div class="flex items-center pl-5 mb-5 text-base font-bold text-gray-800">
      <span class="mr-2">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
        </svg>
      </span>
      <span>消息中心</span>
    </div>
    <ul class="list-none p-0 m-0">
      <li class="relative py-3 px-5 cursor-pointer text-sm transition-colors flex items-center hover:text-blue-500 text-blue-500 bg-blue-50">
        <span class="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-pink-500 rounded-full"></span>
        <span>我的消息</span>
      </li>
      <li class="relative py-3 px-5 cursor-pointer text-sm transition-colors flex items-center hover:text-blue-500">
        <span>回复我的</span>
      </li>
      <li class="relative py-3 px-5 cursor-pointer text-sm transition-colors flex items-center hover:text-blue-500">
        <span>@ 我的</span>
      </li>
      <li class="relative py-3 px-5 cursor-pointer text-sm transition-colors flex items-center hover:text-blue-500">
        <span>收到的赞</span>
      </li>
      <li class="relative py-3 px-5 cursor-pointer text-sm transition-colors flex items-center hover:text-blue-500">
        <span>系统通知</span>
      </li>
    </ul>
    <div class="mt-auto pb-5">
      <div class="py-3 px-5 cursor-pointer text-sm flex items-center hover:text-blue-500">
        <span class="mr-1">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </span>
        <span>消息设置</span>
      </div>
    </div>
  </div>
</template>

<script setup>
</script>
