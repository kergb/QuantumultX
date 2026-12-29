/**
 * MissAV Web Enhancement
 * Quantumult X
 *
 * 功能：
 * 1. 清理常见广告元素
 * 2. 尽量减少失焦导致的自动暂停
 * 3. 增加画中画按钮
 */

(function () {
    "use strict";

    const url = $request.url || "";
    let body = $response.body;

    if (!body || !/<html[\s>]/i.test(body)) {
        $done({});
        return;
    }

    const injected = `
<script>
(function () {
    "use strict";

    if (window.__QX_MISSAV_ENHANCED__) return;
    window.__QX_MISSAV_ENHANCED__ = true;

    /* =========================
       1. 广告清理
    ========================= */

    const adSelectors = [
        '.adsbygoogle',
        '[id^="ad_"]',
        '[id*="advert"]',
        '[class~="ad"]',
        '[class*=" ad-"]',
        '[class^="ad-"]',
        'iframe[src*="doubleclick.net"]',
        'iframe[src*="googlesyndication.com"]',
        'iframe[src*="adservice"]'
    ];

    function removeAds(root) {
        try {
            (root || document).querySelectorAll(
                adSelectors.join(',')
            ).forEach(function (el) {
                el.remove();
            });
        } catch (e) {}
    }

    function installAdCleaner() {
        removeAds();

        const observer = new MutationObserver(function () {
            removeAds();
        });

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true
        });
    }

    /* =========================
       2. 失焦播放保护
    ========================= */

    let wasPlaying = false;
    let hiddenPause = false;
    let manualPauseTime = 0;

    function getVideo() {
        return document.querySelector('video');
    }

    function installFocusProtection() {
        document.addEventListener('visibilitychange', function () {
            const video = getVideo();
            if (!video) return;

            if (document.hidden) {
                wasPlaying = !video.paused;
                hiddenPause = false;
            } else if (wasPlaying && hiddenPause) {
                if (Date.now() - manualPauseTime > 1500) {
                    video.play().catch(function () {});
                }
                hiddenPause = false;
            }
        });

        document.addEventListener('pause', function (event) {
            const video = event.target;

            if (!(video instanceof HTMLVideoElement)) return;

            if (document.hidden && wasPlaying) {
                hiddenPause = true;
            } else {
                manualPauseTime = Date.now();
                wasPlaying = false;
            }
        }, true);
    }

    /* =========================
       3. 画中画
    ========================= */

    function enterPiP(video) {
        if (!video) return;

        try {
            if (document.pictureInPictureEnabled &&
                video.requestPictureInPicture) {

                video.requestPictureInPicture().catch(function () {});
                return;
            }

            if (video.webkitSetPresentationMode) {
                video.webkitSetPresentationMode('picture-in-picture');
            }
        } catch (e) {}
    }

    function createPiPButton() {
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
            fontSize: '14px'
        });

        button.addEventListener('click', function () {
            enterPiP(getVideo());
        });

        document.body.appendChild(button);
    }

    function initialize() {
        installAdCleaner();
        installFocusProtection();
        createPiPButton();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }

    window.addEventListener('load', function () {
        createPiPButton();
        removeAds();
    });

})();
</script>
`;

    if (/<\/body>/i.test(body)) {
        body = body.replace(/<\/body>/i, injected + '</body>');
    } else {
        body += injected;
    }

    $done({ body: body });

})();
