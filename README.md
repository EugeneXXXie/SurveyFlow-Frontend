# SurveyFlow-Frontend

A cross-platform psychological questionnaire frontend project built with **Taro + Vue 3 + NutUI 4**, supporting dynamic questionnaire loading, answer validation, result submission, and assessment display. It can be built for **H5 and multiple mini-program platforms**.

一个基于 **Taro + Vue 3 + NutUI 4** 的多端心理问卷测试前端项目，支持动态问卷加载、答题校验、结果提交与评估展示，可同时构建 **H5 与各类小程序平台**。

---

## ✨ Project Overview / 项目简介

`SurveyFlow-Frontend` is a mobile-oriented psychological assessment questionnaire application. Questionnaire content is dynamically driven by backend APIs, supporting both **child** and **parent** questionnaire models, with a complete workflow covering answering, validation, submission, and result display.

`SurveyFlow-Frontend` 是一个面向移动端的心理测评问卷前端项目，通过后端 API 动态驱动问卷内容，支持 **儿童 / 家长两类问卷模型**，具备完整的答题、校验、提交与结果展示流程。

With Taro’s cross-platform architecture, the project can be built from a single codebase to platforms such as **WeChat Mini Program, H5, Alipay Mini Program, and Douyin Mini Program**.

项目采用 Taro 多端方案，一套代码可构建至 **微信小程序、H5、支付宝小程序、抖音小程序** 等平台。

---

## 🧱 Tech Stack / 技术栈

- **Taro** 3.6.6  
- **Vue 3**  
- **Webpack 5**  
- **NutUI 4 (`nutui-taro`)**  
- **Sass**  
- **Axios + axios-retry**  
- **lodash**

---

## 📦 Features / 功能特性

- Cross-platform build support (**H5 / WeChat Mini Program / Douyin / Alipay**, etc.)  
  支持多端构建（**H5 / 微信小程序 / 抖音 / 支付宝** 等）

- Dynamically load questionnaire lists  
  动态获取问卷列表

- Render questions by grouped categories  
  按分类分组渲染题目

- Support multiple questionnaire types (**boolean / scale rating**)  
  支持不同问卷类型（**布尔 / 量表评分**）

- Strict answer validation (**question count / question ID / answer type**)  
  严格答题校验（**题目数量 / ID / 答案类型**）

- Automatic JWT token acquisition and refresh  
  JWT Token 自动获取与过期刷新

- Debounced submission to prevent duplicate requests  
  防抖提交，防止重复请求

- Result page navigation and integrated assessment display  
  结果页跳转与综合评估展示

- Automatic on-demand import for NutUI components  
  NutUI 组件自动按需引入

---

## 📁 Project Structure / 项目结构

```text
src/
├─ app.js
├─ app.config.js
├─ pages/
│  ├─ index/     # Questionnaire page / 问卷填写页（核心）
│  ├─ result/    # Result page / 测试结果页
│  └─ done/      # Completion page / 完成页
```

---

## 🚀 Getting Started / 使用方式

Install dependencies:

安装依赖：

```bash
npm install
```

Run in H5 development mode:

启动 H5 开发环境：

```bash
npm run dev:h5
```

---

## 📄 License / 许可证

This project is licensed under the [MIT License](./LICENSE).

本项目开源基于 [MIT License](./LICENSE)。

- 后端仓库 / Backend Repository: [SurveyFlow-Backend](https://github.com/EugeneXXXie/SurveyFlow-Backend)