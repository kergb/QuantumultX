let body = $response.body;

if (!body) {
    $done({});
    return;
}

// =====================================
// 注入网页脚本
// =====================================

const injectedScript = `
<script>
(function () {
    'use strict';

    if (window.__qxMissavInstalled) return;
    window.__qxMissavInstalled = true;

    // ================================
    // 一、广告选择器
    // ================================

    const adSelectors = [
        "script[src*='tsyndicate.com']",

        "a[href*='theporndude.com']",
        "a[href*='mycomic']",
        "a[href*='myavlive']",
        "a[href*='bit.ly']",

        "div[style*='z-index: 1001']",

        "ul.space-y-2.mb-4.ml-4.list-disc.text-nord14",

        "div.space-y-5.mb-5",

        "div.under_player",

        "div[style*='width: 300px'][style*='height: 250px']",

        'div:has(a[href*="go.myavlive.com"])',

        '.relative > div[x-init*="campaignId=under_player"]',

        'div[x-show^="recommendItems"]~div[class]:has(a[rel^="sponsored"])'
    ];

    // ================================
    // 二、清理广告
    // ================================

    function cleanAds() {
        adSelectors.forEach(function (selector) {
            try {
                document.querySelectorAll(selector).forEach(function (el) {
                    el.remove();
                });
            } catch (e) {}
        });
    }

    // ================================
    // 三、监听动态广告
    // ================================

    let cleanTimer = null;

    function startObserver() {
        if (!document.documentElement) return;

        cleanAds();

        const observer = new MutationObserver(function () {
            if (cleanTimer) return;

            cleanTimer = setTimeout(function () {
                cleanTimer = null;
                cleanAds();
            }, 500);
        });

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true
        });
    }

    // ================================
    // 四、获取视频
    // ================================

    function getVideo() {
        const videos = Array.from(document.querySelectorAll('video'));

        return videos.find(function (video) {
            return !video.paused && !video.ended;
        }) || videos.find(function (video) {
            return video.readyState >= 2;
        }) || null;
    }

    // ================================
    // 五、画中画
    // ================================

    async function enterPiP() {
        const video = getVideo();

        if (!video) return;

        try {
            if (
                document.pictureInPictureEnabled &&
                video.requestPictureInPicture
            ) {
                if (document.pictureInPictureElement === video) return;

                await video.requestPictureInPicture();
                return;
            }

            if (video.webkitSetPresentationMode) {
                video.webkitSetPresentationMode('picture-in-picture');
            }

        } catch (e) {
            // 系统拒绝时不影响正常播放
        }
    }

    // ================================
    // 六、页面失焦处理
    // ================================

    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState !== 'hidden') return;

        const video = getVideo();

        if (!video || video.paused || video.ended) return;

        // 尝试进入画中画
        enterPiP();
    });

    // 不拦截 pause，不干扰用户手动暂停
    // 不修改播放器原有播放逻辑

    // ================================
    // 七、画中画按钮
    // ================================

    function createPiPButton() {
        if (!document.body) return;

        if (document.getElementById('qx-missav-pip')) return;

        const button = document.createElement('button');

        button.id = 'qx-missav-pip';
        button.textContent = '画中画';

        Object.assign(button.style, {
            position: 'fixed',
            right: '15px',
            bottom: '100px',
            zIndex: '2147483647',
            padding: '10px 15px',
            background: '#222',
            color: '#fff',
            border: '1px solid #777',
            borderRadius: '8px',
            fontSize: '14px',
            opacity: '0.85'
        });

        button.addEventListener('click', enterPiP);

        document.body.appendChild(button);
    }

    // ================================
    // 八、初始化
    // ================================

    function initialize() {
        cleanAds();
        createPiPButton();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }

    startObserver();

    window.addEventListener('load', initialize);

})();
</script>
`;

// =====================================
// 插入网页
// =====================================

if (/<\/body>/i.test(body)) {
    body = body.replace(/<\/body>/i, injectedScript + '</body>');
} else if (/<\/html>/i.test(body)) {
    body = body.replace(/<\/html>/i, injectedScript + '</html>');
} else {
    body += injectedScript;
}

$done({
    body: body
});
