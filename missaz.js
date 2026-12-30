const html = $response.body;

if (!html) {
    $done({});
    return;
}

const parser = new DOMParser();
const doc = parser.parseFromString(html, "text/html");

// ==========================
// 第一部分：响应阶段 DOMParser 删除广告
// ==========================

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

// ==========================
// 第二部分：注入功能脚本
// ==========================

const script = doc.createElement("script");

script.textContent = `
(function() {

    let lastPlayingVideo = null;

    // ==========================
    // 获取正在播放的视频
    // ==========================

    function getPlayingVideo() {
        const videos = Array.from(document.querySelectorAll("video"));

        return (
            videos.find(video =>
                !video.paused &&
                !video.ended &&
                video.readyState >= 2
            ) ||
            lastPlayingVideo ||
            videos.find(video => video.readyState >= 2) ||
            videos[0] ||
            null
        );
    }

    // ==========================
    // 判断画中画状态
    // ==========================

    function isPiP(video) {
        if (!video) return false;

        return (
            video.webkitPresentationMode === "picture-in-picture" ||
            document.pictureInPictureElement === video
        );
    }

    // ==========================
    // 监听视频播放
    // ==========================

    function initializeVideo(video) {
        if (!video) return;

        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");

        video.removeAttribute("disablepictureinpicture");
        video.disablePictureInPicture = false;

        enablePiPRecovery(video);
    }

    document.addEventListener("playing", function(event) {
        const video = event.target;

        if (!(video instanceof HTMLVideoElement)) return;

        lastPlayingVideo = video;
        initializeVideo(video);
    }, true);

    // ==========================
    // 主动开启画中画
    // ==========================

    function enterPiP(video) {
        if (!video || isPiP(video)) return;

        try {
            if (
                typeof video.webkitSetPresentationMode === "function" &&
                video.webkitSupportsPresentationMode("picture-in-picture")
            ) {
                video.webkitSetPresentationMode("picture-in-picture");
                return;
            }

            if (
                typeof video.requestPictureInPicture === "function" &&
                document.pictureInPictureEnabled
            ) {
                video.requestPictureInPicture().catch(function() {});
            }
        } catch (e) {}
    }

    // ==========================
    // 切换 Safari 标签页时开启 PiP
    // ==========================

    document.addEventListener("visibilitychange", function() {

        if (document.visibilityState !== "hidden") return;

        const video = getPlayingVideo();

        if (!video || video.paused || video.ended) return;

        lastPlayingVideo = video;

        enterPiP(video);

    });

    // ==========================
    // PiP 异常暂停恢复
    // ==========================

    function enablePiPRecovery(video) {
        if (!video || video.dataset.qxRecovery) return;

        video.dataset.qxRecovery = "true";

        let wasPlaying = false;
        let inPiP = isPiP(video);
        let recovering = false;

        video.addEventListener("webkitpresentationmodechanged", function() {
            inPiP = isPiP(video);

            if (!inPiP) {
                wasPlaying = false;
                recovering = false;
            }
        });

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

            inPiP = isPiP(video) || inPiP;

            if (
                !inPiP ||
                !wasPlaying ||
                recovering ||
                video.ended ||
                video.error
            ) return;

            recovering = true;

            setTimeout(function() {

                if (
                    inPiP &&
                    video.paused &&
                    !video.ended &&
                    !video.error
                ) {
                    video.play().then(function() {
                        recovering = false;
                    }).catch(function() {
                        recovering = false;
                    });
                } else {
                    recovering = false;
                }

            }, 300);
        });
    }

    // ==========================
    // 页面初始化
    // ==========================

    function initialize() {
        document.querySelectorAll("video").forEach(video => {
            initializeVideo(video);

            if (!video.paused && !video.ended) {
                lastPlayingVideo = video;
            }
        });
    }

    initialize();

    // ==========================
    // 监听动态视频
    // ==========================

    const videoObserver = new MutationObserver(function() {
        initialize();
    });

    videoObserver.observe(document.documentElement, {
        childList: true,
        subtree: true
    });

    // ==========================
    // 动态广告清理
    // ==========================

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

    // ==========================
    // 阻止广告弹窗
    // ==========================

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

})();
`;

doc.documentElement.appendChild(script);

// ==========================
// 返回修改后的网页
// ==========================

$done({
    body: "<!DOCTYPE html>" + doc.documentElement.outerHTML
});
