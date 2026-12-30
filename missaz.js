const html = $response.body;

if (!html) {
    $done({});
    return;
}

const parser = new DOMParser();
const doc = parser.parseFromString(html, "text/html");

// =====================================
// 第一部分：响应阶段去广告
// =====================================

// 删除广告脚本
doc.querySelectorAll("script").forEach(el => {
    const src = el.src || "";
    const text = el.textContent || "";

    if (
        src.includes("tsyndicate.com") ||
        text.includes("TSOutstreamVideo") ||
        text.includes("htmlAds")
    ) {
        el.remove();
    }
});

// 删除广告元素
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
    // 获取正在播放的视频
    // =================================

    function getPlayingVideo() {
        const videos = document.querySelectorAll("video");

        for (const video of videos) {
            if (
                !video.paused &&
                !video.ended &&
                video.readyState >= 2
            ) {
                return video;
            }
        }

        return document.querySelector("video");
    }

    // =================================
    // 检测画中画状态
    // =================================

    function isPiP(video) {
        return (
            video.webkitPresentationMode === "picture-in-picture" ||
            document.pictureInPictureElement === video
        );
    }

    // =================================
    // 画中画异常暂停恢复
    // =================================

    function enablePiPRecovery(video) {
        if (video.dataset.qxRecovery) return;

        video.dataset.qxRecovery = "true";

        let wasPlaying = false;
        let inPiP = isPiP(video);
        let recovering = false;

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

        video.addEventListener("enterpictureinpicture", function() {
            inPiP = true;
        });

        video.addEventListener("leavepictureinpicture", function() {
            inPiP = false;
            wasPlaying = false;
            recovering = false;
        });

        video.addEventListener("playing", function() {
            wasPlaying = true;
            recovering = false;
        });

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
    // 主动画中画
    // =================================

    let pipButton = null;

    function updatePiPState(video) {
        if (!pipButton) return;

        pipButton.textContent = isPiP(video)
            ? "画中画已开启"
            : "开启画中画";
    }

    function enterPiP() {
        const video = getPlayingVideo();

        if (!video) {
            pipButton.textContent = "未找到视频";
            return;
        }

        enablePiPRecovery(video);

        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");

        video.removeAttribute("disablepictureinpicture");

        try {
            video.disablePictureInPicture = false;
        } catch (e) {}

        try {
            // 优先使用 Safari WebKit 原生接口
            if (
                typeof video.webkitSetPresentationMode === "function" &&
                typeof video.webkitSupportsPresentationMode === "function" &&
                video.webkitSupportsPresentationMode("picture-in-picture")
            ) {
                video.webkitSetPresentationMode("picture-in-picture");
                updatePiPState(video);
                return;
            }

            // 兼容标准画中画接口
            if (
                typeof video.requestPictureInPicture === "function" &&
                document.pictureInPictureEnabled
            ) {
                video.requestPictureInPicture()
                    .then(function() {
                        updatePiPState(video);
                    })
                    .catch(function(error) {
                        console.log("PiP failed:", error);
                        pipButton.textContent = "开启失败";
                    });

                return;
            }

            pipButton.textContent = "不支持画中画";

        } catch (error) {
            console.log("PiP error:", error);
            pipButton.textContent = "开启失败";
        }
    }

    // =================================
    // 创建悬浮按钮
    // =================================

    function createPiPButton() {
        if (pipButton && document.contains(pipButton)) {
            return;
        }

        pipButton = document.createElement("button");

        pipButton.textContent = "开启画中画";

        pipButton.style.cssText = [
            "position:fixed",
            "right:15px",
            "bottom:110px",
            "z-index:2147483647",
            "padding:12px 16px",
            "background:rgba(0,0,0,0.8)",
            "color:#fff",
            "border:none",
            "border-radius:25px",
            "font-size:14px",
            "font-weight:bold",
            "box-shadow:0 2px 8px rgba(0,0,0,0.3)"
        ].join(";");

        pipButton.addEventListener("click", enterPiP);

        document.body.appendChild(pipButton);
    }

    // =================================
    // 初始化
    // =================================

    function initialize() {
        document.querySelectorAll("video").forEach(video => {
            video.setAttribute("playsinline", "");
            video.setAttribute("webkit-playsinline", "");

            enablePiPRecovery(video);
        });

        createPiPButton();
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

    // 监听页面动态变化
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
