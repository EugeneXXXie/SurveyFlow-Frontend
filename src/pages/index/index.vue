<template>
  <view class="psychological-test">
    <!-- 消息通知组件，用于显示错误或成功提示 -->
    <nut-notify
        @click="onNotifyClick"
        @closed="onNotifyClosed"
        v-model:visible="baseState.state.show"
        :msg="baseState.state.desc"
    />
    <!-- 问卷选择菜单 -->
    <view class="test-title">
      <nut-menu>
        <nut-menu-item v-model="titleVal" :options="options1"/>
      </nut-menu>
    </view>
    <form @submit.prevent="debouncedSubmitTest">
      <view v-for="(group, groupIndex) in groupedQuestions" :key="groupIndex" class="category-group">
        <view class="category-title">{{ group.category }}</view>
        <view
            v-for="(question, qIndex) in group.questions"
            :key="qIndex"
            class="question-item"
            :id="`question-${question.globalIndex}`"
        >
          <view class="question-title">{{ question.question_id }}. {{ question.question_text }}</view>
          <view class="options">
            <nut-radio-group v-model="answers[question.globalIndex]">
              <nut-radio v-for="(option, optIndex) in question.options" :key="optIndex" :label="option.value">
                {{ option.label }}
              </nut-radio>
            </nut-radio-group>
          </view>
        </view>
      </view>
      <nut-button
          type="primary"
          class="submit-btn"
          id="submit-btn"
          :disabled="isSubmitting"
          @click="debouncedSubmitTest"
      >
        {{ isSubmitting ? '提交中...' : '提交测试' }}
      </nut-button>
      <view class="disclaimerText">
        免责声明：此问卷基于公开研究推导，非官方诊断工具。请咨询专业医师获取准确评估。
      </view>
    </form>
  </view>
</template>

<script setup>
import { ref, onMounted, watch, computed, reactive } from 'vue';
import Taro from '@tarojs/taro';
import axios from 'axios';
import axiosRetry from 'axios-retry';
import _ from 'lodash';

// 常量定义
// 修改为你后端的地址和端口
const BASE_URL_PROD = 'http://Backend';
const BASE_URL_LOCAL = 'http://Backend-Local';
const BASE_URL = process.env.NODE_ENV === 'development' ? BASE_URL_LOCAL : BASE_URL_PROD; // 动态选择环境
const SCORE_MAP = ['从未', '很少', '有时', '经常', '总是'];
const EXPECTED_QUESTION_COUNT = 30;

// 配置 Axios 重试
axiosRetry(axios, {
  retries: 3,
  retryDelay: (retryCount) => retryCount * 1000,
  retryCondition: (error) => error.response?.status >= 500 || error.code === 'ECONNABORTED',
});

// 生成随机 child_id
const generateChildId = () => Math.floor(10000 + Math.random() * 9000);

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

// 获取新 token
const getToken = async () => {
  try {
    const child_id = generateChildId();
    console.log('生成 child_id:', child_id);
    const response = await axios.post(`${BASE_URL}/api/newToken`, { child_id }, {
      timeout: 5000, // 5s 超时
    });
    if (!response.data.token) {
      throw new Error('Token 返回为空');
    }
    const token = response.data.token;
    Taro.setStorageSync('token', token);
    Taro.setStorageSync('child_id', child_id);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    console.log('新 token 获取成功:', token);
    return token;
  } catch (err) {
    console.error('获取 token 失败:', err.response?.data || err.message);
    baseState.state.desc = err.response?.data?.error || '获取身份验证失败，请检查网络';
    baseState.state.show = true;
    throw err;
  }
};

// 初始化 token
const initToken = async () => {
  console.log('初始化 token');
  let token = Taro.getStorageSync('token');
  if (!token || isTokenExpired(token)) {
    console.log('token 无效或过期，重新获取');
    await getToken();
  } else {
    console.log('使用现有 token:', token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }
};

// 状态变量
const titleVal = ref(0);
const options1 = ref([{ text: '请选择问卷表', value: 0 }]);
const questionnairesList = ref([]);
const questions = ref([]);
const answers = ref([]);
const isChildQuestionnaire = ref(true);
const isSubmitting = ref(false);
const baseState = {
  state: reactive({
    show: false,
    desc: 'No message'
  })
};

// 通知事件
const onNotifyClick = () => {
  console.log('点击了通知');
};
const onNotifyClosed = () => {
  console.log('通知已关闭');
};

// 问卷选项
const parentOptions = [
  { label: '从未', value: '从未' },
  { label: '很少', value: '很少' },
  { label: '有时', value: '有时' },
  { label: '经常', value: '经常' },
  { label: '总是', value: '总是' }
];
const childOptions = [
  { label: '是', value: true },
  { label: '否', value: false }
];

// 分组问题
const groupedQuestions = computed(() => {
  console.log('计算 groupedQuestions，问题数:', questions.value.length);
  const groups = [];
  const categoryMap = new Map();

  questions.value.forEach((q, index) => {
    q.globalIndex = index;
    if (!categoryMap.has(q.category)) {
      categoryMap.set(q.category, []);
    }
    categoryMap.get(q.category).push(q);
  });

  categoryMap.forEach((qs, cat) => {
    groups.push({ category: cat, questions: qs });
  });

  return groups;
});

// 获取问卷列表
const fetchQuestionnaires = async () => {
  try {
    console.log('开始获取问卷列表');
    const response = await axios.get(`${BASE_URL}/api/questionnaires`, { timeout: 5000 });
    if (!response.data.questionnaires || !Array.isArray(response.data.questionnaires)) {
      throw new Error('问卷列表数据格式错误');
    }
    questionnairesList.value = response.data.questionnaires;
    options1.value = [
      { text: '请选择问卷表', value: 0 },
      ...questionnairesList.value.map(q => ({
        text: q.display_name,
        value: q.id
      }))
    ];
    console.log('问卷列表获取成功:', questionnairesList.value);

    const nextId = Taro.getStorageSync('nextQuestionnaireId');
    console.log('Storage nextId:', nextId);
    if (nextId && questionnairesList.value.some(q => q.id === parseInt(nextId))) {
      console.log('设置 titleVal 为 nextId:', nextId);
      titleVal.value = parseInt(nextId);
      Taro.removeStorageSync('nextQuestionnaireId');
    } else {
      console.log('无有效 nextId 或问卷列表不包含该 ID');
    }
  } catch (err) {
    console.error('获取问卷列表失败:', err.response?.data || err.message);
    baseState.state.desc = err.response?.data?.error || '无法加载问卷列表，请检查网络';
    baseState.state.show = true;
  }
};

// 验证答案格式
const validateAnswers = () => {
  if (questions.value.length !== EXPECTED_QUESTION_COUNT) {
    return `问题数量错误，预期 ${EXPECTED_QUESTION_COUNT} 题，实际 ${questions.value.length} 题`;
  }
  const questionIds = new Set(questions.value.map(q => q.question_id));
  if (questionIds.size !== EXPECTED_QUESTION_COUNT) {
    return '问题 ID 重复或缺失';
  }

  for (let i = 0; i < answers.value.length; i++) {
    const answer = answers.value[i];
    if (answer === null) {
      return `第 ${i + 1} 题未回答`;
    }
    if (isChildQuestionnaire.value && typeof answer !== 'boolean') {
      return `第 ${i + 1} 题答案必须为布尔值`;
    }
    if (!isChildQuestionnaire.value && !SCORE_MAP.includes(answer)) {
      return `第 ${i + 1} 题答案必须为 ${SCORE_MAP.join(', ')} 之一`;
    }
  }
  return null;
};

// 提交测试
const submitTest = async () => {
  if (isSubmitting.value) {
    console.log('正在提交，阻止重复点击');
    return;
  }
  isSubmitting.value = true;
  console.log('开始提交测试');

  try {
    const validationError = validateAnswers();
    if (validationError) {
      baseState.state.desc = validationError;
      baseState.state.show = true;
      console.log('答案验证失败:', validationError);
      return;
    }

    const child_id = Taro.getStorageSync('child_id');
    if (!child_id || isNaN(parseInt(child_id))) {
      baseState.state.desc = '身份验证失败，请重新加载页面';
      baseState.state.show = true;
      console.error('无效 child_id:', child_id);
      return;
    }

    const endpoint = isChildQuestionnaire.value ? '/api/submit/child' : '/api/submit/parent';
    const formattedAnswers = questions.value.map((q, index) => ({
      question_id: q.question_id,
      [isChildQuestionnaire.value ? 'answer' : 'score']: answers.value[index]
    }));

    console.log('提交 child_id:', child_id, '答案:', formattedAnswers);
    const response = await axios.post(`${BASE_URL}${endpoint}`, {
      child_id: parseInt(child_id),
      answers: formattedAnswers
    }, { timeout: 5000 });

    baseState.state.desc = `提交成功！结果：${response.data.result_text}`;
    baseState.state.show = true;

    const combinedResponse = await axios.get(`${BASE_URL}/api/submit/combined`, { timeout: 5000 });
    baseState.state.desc = `综合结果：${combinedResponse.data.result_text}`;
    baseState.state.show = true;

    console.log('跳转到 result 页面');
    Taro.navigateTo({
      url: '/pages/result/result',
      success: () => console.log('跳转成功'),
      fail: (err) => {
        console.error('跳转失败:', err);
        baseState.state.desc = '跳转结果页面失败，请稍后重试';
        baseState.state.show = true;
      }
    });
  } catch (err) {
    console.error('提交失败:', err.response?.data || err.message);
    baseState.state.desc = err.response?.data?.error || '提交失败，请检查网络';
    baseState.state.show = true;
  } finally {
    isSubmitting.value = false;
  }
};

// 防抖包装 submitTest
const debouncedSubmitTest = _.debounce(submitTest, 300, { leading: true, trailing: false });

// 监听 titleVal 变化
watch(titleVal, async (newVal) => {
  console.log('titleVal 变化:', newVal);
  if (newVal === 0) {
    questions.value = [];
    answers.value = [];
    console.log('清空问题和答案');
    return;
  }

  const selectedQuestionnaire = questionnairesList.value.find(q => q.id === newVal);
  if (!selectedQuestionnaire) {
    console.log('未找到对应问卷:', newVal);
    baseState.state.desc = '无效的问卷选择，请重新选择';
    baseState.state.show = true;
    return;
  }

  const tableName = selectedQuestionnaire.table_name;
  isChildQuestionnaire.value = tableName.includes('child');
  console.log('加载问题表:', tableName);

  try {
    const response = await axios.get(`${BASE_URL}/api/questions/${tableName}`, { timeout: 5000 });
    if (!Array.isArray(response.data) || response.data.length !== EXPECTED_QUESTION_COUNT) {
      throw new Error('问题数据格式错误或数量不足');
    }
    questions.value = response.data.map(q => ({
      id: q.id,
      question_id: q.question_id,
      question_text: q.question_text,
      category: q.category || '未知',
      subcategory: q.subcategory || null,
      options: isChildQuestionnaire.value ? childOptions : parentOptions
    }));
    answers.value = new Array(questions.value.length).fill(null);
    console.log('问题加载成功，数量:', questions.value.length);
  } catch (err) {
    console.error('获取问题失败:', err.response?.data || err.message);
    baseState.state.desc = err.response?.data?.error || '加载问题失败，请检查网络';
    baseState.state.show = true;
  }
});

// 页面加载时初始化
onMounted(async () => {
  console.log('页面加载，初始化开始');
  try {
    await initToken();
    await fetchQuestionnaires();
  } catch (err) {
    console.error('初始化失败:', err.response?.data || err.message);
    baseState.state.desc = err.response?.data?.error || '页面加载失败，请刷新重试';
    baseState.state.show = true;
  }
});
</script>

<style lang="scss">
@import "index";
</style>