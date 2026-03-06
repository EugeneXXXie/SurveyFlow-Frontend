export default defineAppConfig({
    pages: [
        'pages/index/index',
        'pages/result/result',
        'pages/done/done'
    ],
    routes: [
        { path: 'index', page: 'pages/index/index' },
        { path: 'result', page: 'pages/result/result' },
        { path: 'done', page: 'pages/done/done' }
    ],
    window: {
        backgroundTextStyle: 'light',
        navigationBarBackgroundColor: '#fff',
        navigationBarTitleText: '测试表页面',
        navigationBarTextStyle: 'black'
    }
})
