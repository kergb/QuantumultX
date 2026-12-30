const html = $response.body;

if (!html) {
    $done({});
    return;
}

const parser = new DOMParser();
const doc = parser.parseFromString(html, "text/html");

// =====================================
// 第一部分：响应阶段删除广告
// =====================================

doc.querySelectorAll("script").forEach(el => {
    let src = el.src || "";
    let text = el.textContent || "";

    if (
        src.includes("tsyndicate.com") ||
        text.includes("TSOutstreamVideo") ||
        text.includes("htmlAds")
    ) {
        el.remove();
    }
});

const removeSelectors = [
    "a[href^='https://theporndude.com']",
    "a[href*='mycomic']",
    "a[href*='myavlive']",
    "[href*='bit.ly']",
    "[href*='bit.ly'][target=_blank]",
    "a[href*='/vip']",
    "div[style*='z-index: 1001']",
    "ul.space-y-2.mb-4.ml-4.list-disc.text-nord14",
    "div.space-y-5.mb-5",
    "div.under_player",
    "div[style='width: 300px; height: 250px;']",
    'div:has(a[href*="go.myavlive.com"])',
    '.relative>div[x-init*="campaignId=under_player"]',
    'div[x-show^="recommendItems"]~div[class]:has(a[rel^="sponsored"])'
];

removeSelectors.forEach(selector => {
    try {
        doc.querySelectorAll(selector).forEach(el => el.remove());
    } catch (e) {}
});

// =====================================
// 第二部分：注入页面脚本
// =====================================

const script = `
(function() {
    "use strict";

    // =================================
    // 动态广告清理
    // =================================

    const adSelectors = [
        "a[href^='https://theporndude.com']",
        "a[href*='mycomic']",
        "a[href*='myavlive']",
        "[href*='bit.ly']",
        "[href*='bit.ly'][target=_blank]",
        "a[href*='/vip']",
        "div[style*='z-index: 1001']",
        "ul.space-y-2.mb-4.ml-4.list-disc.text-nord14",
        "div.space-y-5.mb-5",
        "div.under_player",
        "div[style='width: 300px; height: 250px;']",
        "div:has(a[href*='go.myavlive.com'])",
        ".relative:has(.under_player)"
    ];

    function cleanAds() {
        adSelectors.forEach(selector => {
            try {
                document.querySelectorAll(selector).forEach(el => {
                    el.remove();
                });
            } catch (e) {}
        });
    }

    cleanAds();

    const adObserver = new MutationObserver(cleanAds);

    adObserver.observe(document.documentElement, {
        childList: true,
        subtree: true
    });

    // =================================
    // 禁止广告弹窗
    // =================================

    try {
        Object.defineProperty(window, "open", {
            value: function() {
                return null;
            },
            writable: false,
            configurable: true
        });
    } catch (e) {
        window.open = function() {
            return null;
        };
    }

    // =================================
    // Safari 原生画中画支持
    // 不创建悬浮按钮
    // 不主动调用画中画接口
    // =================================

    function isPiP(video) {
        return (
            video.webkitPresentationMode === "picture-in-picture" ||
            document.pictureInPictureElement === video
        );
    }

    // =================================
    // 画中画异常暂停自动恢复
    // =================================

    function enablePiPRecovery(video) {
        if (video.dataset.qxRecovery) return;

        video.dataset.qxRecovery = "true";

        let wasPlaying = !video.paused;
        let inPiP = isPiP(video);
        let recovering = false;

        // Safari 原生画中画状态变化
        video.addEventListener(
            "webkitpresentationmodechanged",
            function() {
                inPiP = isPiP(video);

                if (!inPiP) {
                    wasPlaying = false;
                    recovering = false;
                }
            }
        );

        video.addEventListener(
            "enterpictureinpicture",
            function() {
                inPiP = true;
            }
        );

        video.addEventListener(
            "leavepictureinpicture",
            function() {
                inPiP = false;
                wasPlaying = false;
                recovering = false;
            }
        );

        // 记录正常播放状态
        video.addEventListener("playing", function() {
            wasPlaying = true;
            recovering = false;
        });

        // 只处理画中画期间的异常暂停
        video.addEventListener("pause", function() {
            if (
                !inPiP ||
                !wasPlaying ||
                recovering ||
                video.ended ||
                video.error
            ) {
                return;
            }

            recovering = true;

            setTimeout(function() {
                if (
                    isPiP(video) &&
                    video.paused &&
                    !video.ended &&
                    !video.error
                ) {
                    video.play()
                        .then(function() {
                            recovering = false;
                        })
                        .catch(function() {
                            recovering = false;
                        });
                } else {
                    recovering = false;
                }
            }, 300);
        });
    }

    // =================================
    // 视频初始化
    // =================================

    function initialize() {
        document.querySelectorAll("video").forEach(video => {
            video.setAttribute("playsinline", "");
            video.setAttribute("webkit-playsinline", "");

            enablePiPRecovery(video);
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initialize,
            { once: true }
        );
    } else {
        initialize();
    }

    // 监听动态创建的视频
    const pageObserver = new MutationObserver(function() {
        initialize();
    });

    pageObserver.observe(document.documentElement, {
        childList: true,
        subtree: true
    });

})();
`;

// =====================================
// 第三部分：输出页面
// =====================================

const scriptElement = doc.createElement("script");
scriptElement.textContent = script;

doc.body.appendChild(scriptElement);

$done({
    body: "<!DOCTYPE html>" + doc.documentElement.outerHTML
});
