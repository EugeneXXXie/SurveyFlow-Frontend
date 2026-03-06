// babel-preset-taro 更多选项和默认值：
// https://github.com/NervJS/taro/blob/next/packages/babel-preset-taro/README.md

module.exports = function (api) {
    api && api.cache && api.cache(true);

    const isProd = process.env.NODE_ENV === 'production';

    return {
        presets: [
            ['taro', {
                framework: 'vue3',
                ts: false
            }]
        ],
        plugins: isProd ? ['transform-remove-console'] : []
    };
};
