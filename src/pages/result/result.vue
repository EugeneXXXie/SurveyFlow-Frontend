<template>
  <view class="result-page">
    <!-- 消息通知组件 -->
    <nut-notify
        @click="onNotifyClick"
        @closed="onNotifyClosed"
        v-model:visible="notifyVisible"
        :msg="notifyMessage"
    />

    <!-- 显示分数和评价 -->
    <view class="score-section">
      <view v-if="childScore !== null" class="score-item">
        儿童问卷分数: {{ childScore.toFixed(2) }}
      </view>
      <view v-if="parentScore !== null" class="score-item">
        家长问卷分数: {{ parentScore.toFixed(2) }}
      </view>
      <view class="result-text">{{ resultText }}</view>
    </view>

    <!-- 如果未完成两套问卷，显示继续按钮 -->
    <view v-if="!isCompleted">
      <nut-button
          type="primary"
          class="continue-btn"
          :disabled="isSubmitting"
          @click="debouncedContinueTest"
      >
        {{ isSubmitting ? '处理中...' : '继续答题' }}
      </nut-button>
    </view>

    <!-- 如果完成两套问卷，显示填表人信息表单 -->
    <view v-else class="form-section">
      <nut-form>
        <nut-form-item label="填表人姓名">
          <nut-input v-model="fillerName" placeholder="请输入姓名"/>
        </nut-form-item>
        <nut-form-item label="填表人性别">
          <nut-radio-group v-model="fillerGender" direction="horizontal">
            <nut-radio label="male">男</nut-radio>
            <nut-radio label="female">女</nut-radio>
          </nut-radio-group>
        </nut-form-item>
        <nut-form-item label="孩子年龄">
          <nut-input v-model="childAge" type="number" placeholder="请输入年龄"/>
        </nut-form-item>
        <nut-form-item label="孩子性别">
          <nut-radio-group v-model="childGender" direction="horizontal">
            <nut-radio label="male">男</nut-radio>
            <nut-radio label="female">女</nut-radio>
          </nut-radio-group>
        </nut-form-item>
        <nut-form-item label="电话号码">
          <nut-input v-model="phoneNumber" placeholder="请输入电话号码"/>
        </nut-form-item>
        <nut-button
            type="primary"
            class="submit-btn"
            :disabled="isSubmitting"
            @click="debouncedSubmitFillerInfo"
        >
          {{ isSubmitting ? '提交中...' : '提交信息' }}
        </nut-button>
      </nut-form>
    </view>
  </view>
</template>

<script setup>
import {ref, onMounted} from 'vue';
import Taro from '@tarojs/taro';
import axios from 'axios';
import axiosRetry from 'axios-retry';
import _ from 'lodash';

// 常量定义
// 修改为你后端的地址和端口
const BASE_URL_PROD = 'http://Backend';
const BASE_URL_LOCAL = 'http://Backend-Local';
const BASE_URL = process.env.NODE_ENV === 'development' ? BASE_URL_LOCAL : BASE_URL_PROD;

// 配置 Axios 重试
axiosRetry(axios, {
  retries: 3,
  retryDelay: (retryCount) => retryCount * 1000,
  retryCondition: (error) => error.response?.status >= 500 || error.code === 'ECONNABORTED',
});

// 检查 token 是否过期
const isTokenExpired = (token) => {
  try {
    if (!token) {
      console.log('无 token');
      return true;
    }
    const payload = JSON.parse(atob(token.split('.')[1]));
    const now = Math.floor(Date.now() / 1000);
    console.log('Token 有效期检查:', payload.exp, '当前时间:', now);
    return payload.exp < now;
  } catch (err) {
    console.error('解析 token 失败:', err);
    return true;
  }
};

// 初始化 token
const initToken = async () => {
  console.log('初始化 token');
  let token = Taro.getStorageSync('token');
  if (!token || isTokenExpired(token)) {
    console.log('token 无效或过期，重新获取');
    const child_id = Taro.getStorageSync('child_id');
    if (!child_id || isNaN(parseInt(child_id))) {
      console.error('无效 child_id:', child_id);
      notifyMessage.value = '身份验证失败，请重新加载页面';
      notifyVisible.value = true;
      return;
    }
    const response = await axios.post(`${BASE_URL}/api/newToken`, {child_id}, {timeout: 5000});
    token = response.data.token;
    if (!token) {
      throw new Error('Token 返回为空');
    }
    Taro.setStorageSync('token', token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    console.log('使用现有 token:', token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }
  return token;
};

// 状态变量
const notifyVisible = ref(false);
const notifyMessage = ref('');
const childScore = ref(null);
const parentScore = ref(null);
const resultText = ref('');
const isCompleted = ref(false);
const fillerName = ref('');
const fillerGender = ref('male');
const childAge = ref('');
const childGender = ref('male');
const phoneNumber = ref('');
const isSubmitting = ref(false);

// 通知事件
const onNotifyClick = () => {
  console.log('点击了通知');
};
const onNotifyClosed = () => {
  console.log('通知已关闭');
};

// 获取综合结果
const fetchCombinedResult = async () => {
  try {
    console.log('获取综合结果');
    const response = await axios.get(`${BASE_URL}/api/submit/combined`, {timeout: 5000});
    const {final_scores, result_text} = response.data;
    childScore.value = final_scores.child || null;
    parentScore.value = final_scores.parent || null;
    resultText.value = result_text || '未完成所有问卷';
    isCompleted.value = childScore.value !== null && parentScore.value !== null;
    console.log('综合结果:', {
      childScore: childScore.value,
      parentScore: parentScore.value,
      resultText: resultText.value
    });
  } catch (err) {
    console.error('获取综合结果失败:', err.response?.data || err.message);
    notifyMessage.value = err.response?.data?.error || '获取结果失败，请检查网络';
    notifyVisible.value = true;
  }
};

// 验证填表人信息
const validateFillerInfo = () => {
  if (!fillerName.value.trim()) {
    return '请填写姓名';
  }
  if (!['male', 'female'].includes(fillerGender.value)) {
    return '请选择有效性别';
  }
  if (!childAge.value || isNaN(parseInt(childAge.value)) || parseInt(childAge.value) < 0 || parseInt(childAge.value) > 18) {
    return '孩子年龄必须为 0-18 岁';
  }
  if (!['male', 'female'].includes(childGender.value)) {
    return '请选择孩子性别';
  }
  if (!phoneNumber.value || !/^\d{10,15}$/.test(phoneNumber.value)) {
    return '电话号码必须为 10-15 位数字';
  }
  return null;
};

// 继续答题
const continueTest = () => {
  if (isSubmitting.value) {
    console.log('正在处理，阻止重复点击');
    return;
  }
  isSubmitting.value = true;
  console.log('继续答题');
  const nextId = childScore.value !== null ? 2 : 1;
  console.log('设置下一问卷 ID:', nextId);
  Taro.setStorageSync('nextQuestionnaireId', nextId);
  console.log('尝试返回 index 页面');
  Taro.navigateTo({
    delta: 1,
    url: `/pages/index/index?nextId=${nextId}`,
    success: () => console.log('返回成功'),
    fail: (err) => console.error('返回失败:', err)
  });
};

// 提交填表人信息
const submitFillerInfo = async () => {
  if (isSubmitting.value) {
    console.log('正在提交，阻止重复点击');
    return;
  }
  isSubmitting.value = true;
  console.log('提交填表人信息');

  try {
    const validationError = validateFillerInfo();
    if (validationError) {
      notifyMessage.value = validationError;
      notifyVisible.value = true;
      console.log('信息验证失败:', validationError);
      return;
    }

    const token = Taro.getStorageSync('token');
    if (!token || isTokenExpired(token)) {
      notifyMessage.value = '身份验证失效，请重新加载页面';
      notifyVisible.value = true;
      console.error('无效 token:', token);
      return;
    }

    const payload = JSON.parse(atob(token.split('.')[1]));
    const submission_id = payload.session_id;
    console.log('提交 submission_id:', submission_id);

    await axios.post(`${BASE_URL}/api/submit/filler`, {
      submission_id,
      filler_name: fillerName.value.trim(),
      filler_gender: fillerGender.value,
      child_age: parseInt(childAge.value),
      child_gender: childGender.value,
      phone_number: phoneNumber.value
    }, {timeout: 5000});

    notifyMessage.value = '信息提交成功';
    notifyVisible.value = true;
    console.log('信息提交成功');

    setTimeout(() => {
      Taro.clearStorageSync();
      Taro.navigateTo({
        url: '/pages/done/done',
        success: () =>
            console.log('跳转到 done 页面'),
        fail: (err) => {
          console.error('跳转失败:', err);
          notifyMessage.value = '跳转完成页面失败，请稍后重试';
          notifyVisible.value = true;
        }
      });
    }, 1000);
  } catch (err) {
    console.error('提交信息失败:', err.response?.data || err.message);
    notifyMessage.value = err.response?.data?.error || '提交信息失败，请检查网络';
    notifyVisible.value = true;
  } finally {
    isSubmitting.value = false;
  }
};

// 防抖包装
const debouncedContinueTest = _.debounce(continueTest, 300, {leading: true, trailing: false});
const debouncedSubmitFillerInfo = _.debounce(submitFillerInfo, 300, {leading: true, trailing: false});

// 页面加载时初始化
onMounted(async () => {
  console.log('result 页面加载，初始化开始');
  try {
    await initToken();
    await fetchCombinedResult();
  } catch (err) {
    console.error('result 初始化失败:', err.response?.data || err.message);
    notifyMessage.value = err.response?.data?.error || '页面加载失败，请刷新重试';
    notifyVisible.value = true;
  }
});
</script>

<style scoped lang="scss">
@import "result";
</style>