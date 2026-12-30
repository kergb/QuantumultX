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
// 第二部分：阻止广告弹窗
// ==========================

const script = doc.createElement("script");

script.textContent = `
(function() {

    // ==========================
    // 画中画状态判断
    // ==========================

    function isPiP(video) {
        if (!video) return false;

        return (
            video.webkitPresentationMode === "picture-in-picture" ||
            document.pictureInPictureElement === video
        );
    }

    // ==========================
    // 获取当前播放视频
    // ==========================

    function getPlayingVideo() {
        const videos = Array.from(document.querySelectorAll("video"));

        return (
            videos.find(video =>
                !video.paused &&
                !video.ended &&
                video.readyState >= 2
            ) ||
            videos.find(video => video.readyState >= 2) ||
            videos[0] ||
            null
        );
    }

    // ==========================
    // 自动画中画
    // ==========================

    function enableAutoPiP(video) {
        if (!video) return;

        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");

        video.removeAttribute("disablepictureinpicture");
        video.disablePictureInPicture = false;

        video.setAttribute("autopictureinpicture", "");
        video.autoPictureInPicture = true;
    }

    // ==========================
    // 画中画暂停自动恢复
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
    // 初始化视频
    // ==========================

    function initialize() {
        const videos = document.querySelectorAll("video");

        videos.forEach(video => {
            enablePiPRecovery(video);
        });

        const video = getPlayingVideo();

        if (video) {
            enableAutoPiP(video);
        }
    }

    // ==========================
    // 视频播放时更新自动 PiP 目标
    // ==========================

    document.addEventListener("play", function(event) {
        if (event.target instanceof HTMLVideoElement) {
            enableAutoPiP(event.target);
            enablePiPRecovery(event.target);
        }
    }, true);

    document.addEventListener("playing", function(event) {
        if (event.target instanceof HTMLVideoElement) {
            enableAutoPiP(event.target);
            enablePiPRecovery(event.target);
        }
    }, true);

    // ==========================
    // 页面初始化
    // ==========================

    initialize();

    // ==========================
    // 监听动态加载的视频
    // ==========================

    const videoObserver = new MutationObserver(function() {
        initialize();
    });

    videoObserver.observe(document.documentElement, {
        childList: true,
        subtree: true
    });

    // ==========================
    // 动态清理广告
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
