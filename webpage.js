(function () {
    'use strict';

    let body = $response.body;

    if (!body) {
        $done({});
        return;
    }

    // =====================================
    // 第一部分：清理 HTML 中已有的广告
    // =====================================

    // 删除明确的广告脚本
    body = body.replace(
        /<script\b[^>]*(?:tsyndicate\.com)[^>]*>[\s\S]*?<\/script>/gi,
        ''
    );

    body = body.replace(
        /<script\b[^>]*>[\s\S]*?(?:TSOutstreamVideo|htmlAds)[\s\S]*?<\/script>/gi,
        ''
    );

    // 删除明确的广告链接
    body = body.replace(
        /<a\b(?=[^>]*href=["'][^"']*(?:theporndude\.com|mycomic|myavlive|bit\.ly)[^"']*["'])[^>]*>[\s\S]*?<\/a>/gi,
        ''
    );

    // 删除特定广告容器
    const removeHTML = [
        /<div\b[^>]*class=["'][^"']*\bunder_player\b[^"']*["'][^>]*>[\s\S]*?<\/div>/gi,
        /<div\b[^>]*style=["'][^"']*width:\s*300px;\s*height:\s*250px;[^"']*["'][^>]*>[\s\S]*?<\/div>/gi
    ];

    removeHTML.forEach(function (regex) {
        body = body.replace(regex, '');
    });


    // =====================================
    // 第二部分：注入网页脚本
    // =====================================

    const injectedScript = `
<script>
(function () {
    'use strict';

    if (window.__qxMissavHelperInstalled) return;
    window.__qxMissavHelperInstalled = true;

    // -------------------------------
    // 广告选择器
    // -------------------------------

    const adSelectors = [
        "a[href*='theporndude.com']",
        "a[href*='mycomic']",
        "a[href*='myavlive']",
        "a[href*='bit.ly']",
        "a[href*='/vip']",

        "div.under_player",
        "ul.space-y-2.mb-4.ml-4.list-disc.text-nord14",
        "div.space-y-5.mb-5",

        "div[style*='z-index: 1001']",
        "div[style*='width: 300px'][style*='height: 250px']",

        ".relative > div[x-init*='campaignId=under_player']",
        "div:has(a[href*='go.myavlive.com'])"
    ];

    function cleanAds() {
        adSelectors.forEach(function (selector) {
            try {
                document.querySelectorAll(selector).forEach(function (el) {
                    el.remove();
                });
            } catch (e) {}
        });
    }

    // 初次清理
    cleanAds();

    // 动态广告清理，降低执行频率
    let cleanTimer = null;

    const observer = new MutationObserver(function () {
        if (cleanTimer) return;

        cleanTimer = setTimeout(function () {
            cleanTimer = null;
            cleanAds();
        }, 500);
    });

    if (document.documentElement) {
        observer.observe(document.documentElement, {
            childList: true,
            subtree: true
        });
    }


    // -------------------------------
    // 获取视频播放器
    // -------------------------------

    function getVideo() {
        const videos = Array.from(
            document.querySelectorAll('video')
        );

        // 优先选择正在播放的视频
        return videos.find(function (video) {
            return !video.paused &&
                   video.readyState >= 2;
        }) || videos.find(function (video) {
            return video.readyState >= 2;
        }) || videos[0] || null;
    }


    // -------------------------------
    // 进入画中画
    // -------------------------------

    let pipRequested = false;

    async function enterPiP(video) {
        if (!video) return false;

        try {
            // 标准画中画 API
            if (document.pictureInPictureEnabled &&
                video.requestPictureInPicture) {

                if (document.pictureInPictureElement === video) {
                    return true;
                }

                await video.requestPictureInPicture();
                return true;
            }

            // iOS Safari WebKit 兼容方式
            if (typeof video.webkitSetPresentationMode === 'function') {
                video.webkitSetPresentationMode('picture-in-picture');
                return true;
            }

        } catch (e) {
            // 浏览器可能因缺少用户手势而拒绝
        }

        return false;
    }


    // -------------------------------
    // 页面失焦保护
    // -------------------------------

    document.addEventListener('visibilitychange', function () {

        if (document.visibilityState !== 'hidden') {
            return;
        }

        const video = getVideo();

        // 只处理正在播放的视频
        if (!video || video.paused || video.ended) {
            return;
        }

        pipRequested = true;

        // 尝试进入画中画
        enterPiP(video);

    });


    // 页面失去焦点时，不主动暂停视频
    window.addEventListener('blur', function () {

        const video = getVideo();

        if (!video || video.paused || video.ended) {
            return;
        }

        // 仅记录播放状态，不阻止用户主动暂停
        pipRequested = true;

    });


    // -------------------------------
    // 画中画按钮
    // -------------------------------

    function createPiPButton() {

        if (document.getElementById('qx-missav-pip')) {
            return;
        }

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

        button.addEventListener('click', function () {
            enterPiP(getVideo());
        });

        document.body.appendChild(button);
    }


    // -------------------------------
    // 初始化
    // -------------------------------

    function initialize() {
        cleanAds();
        createPiPButton();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }

    window.addEventListener('load', initialize);

    // 页面动态变化时，确保按钮存在
    setTimeout(createPiPButton, 1500);

})();
</script>
`;

    // =====================================
    // 第三部分：插入网页
    // =====================================

    if (/<\/body>/i.test(body)) {
        body = body.replace(/<\/body>/i, injectedScript + '</body>');
    } else {
        body += injectedScript;
    }

    $done({
        body: body
    });

})();
