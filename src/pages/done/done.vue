<template>
  <view class="page-wrapper">
    <view class="thank-you-page">
      <nut-animate type="slide-top" :show="true">
        <view class="title">感谢参与！</view>
      </nut-animate>

      <nut-animate type="slide-bottom" :show="true" :duration="800">
        <view class="message">我们非常感激您的支持和参与！</view>
      </nut-animate>

      <nut-animate type="slide-bottom" :show="true" :duration="1200">
        <view class="sub-message">您的问卷对我们非常重要，期待未来与您再次相会！</view>
      </nut-animate>

      <nut-animate type="ripple" loop>
        <view class="icon">🎉</view>
      </nut-animate>
    </view>
  </view>
</template>

<script setup>
// 入口已注册 animate，无需额外引入
</script>

<style scoped>
/* 全屏渐变背景容器 */
.page-wrapper {
  width: 100vw;
  height: 100vh;
  background: linear-gradient(0deg, #f5f7fa 0%, #c3cfe2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 内容卡片样式 */
.thank-you-page {
  background-color: #ffffffcc;
  border: 2rpx solid #e0e0e0;
  border-radius: 20rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
  padding: 60rpx 30rpx;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  /* 屏幕高度的 40% 位置 */
  margin-top: -30vh;
}
/* 字体与间距 */
.title {
  font-size: 48rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 30rpx;
}

.message {
  font-size: 32rpx;
  color: #666;
  margin-bottom: 20rpx;
}

.sub-message {
  font-size: 28rpx;
  color: #999;
  margin-bottom: 40rpx;
}

.icon {
  font-size: 80rpx;
}
</style>
