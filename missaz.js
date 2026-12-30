const html = $response.body;
if (!html) {
    $done({});
    return;
}

const parser = new DOMParser();
const doc = parser.parseFromString(html, "text/html");

// ==========================
// 第一部分：响应阶段删除广告
// ==========================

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

removeSelectors.forEach(sel => {
    try {
        doc.querySelectorAll(sel).forEach(el => el.remove());
    } catch(e) {}
});

// ==========================
// 第二部分：注入网页 JS
// ==========================

const injectedScript = `
<script>
(function(){
'use strict';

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

function cleanAds(){
    adSelectors.forEach(selector => {
        try {
            document.querySelectorAll(selector)
                .forEach(el => el.remove());
        } catch(e) {}
    });
}

cleanAds();

new MutationObserver(cleanAds).observe(
    document.documentElement,
    {
        childList: true,
        subtree: true
    }
);

// ==========================
// 禁止弹窗
// ==========================

try {
    Object.defineProperty(window, "open", {
        value: function() {
            return null;
        },
        writable: false,
        configurable: true
    });
} catch(e) {
    window.open = function() {
        return null;
    };
}

// ==========================
// 视频内联播放
// ==========================

function scanVideos(){
    document.querySelectorAll("video").forEach(video => {
        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");
        video.playsInline = true;
    });
}

// ==========================
// 获取正在播放的视频
// ==========================

function getPlayingVideo(){
    const videos = Array.from(
        document.querySelectorAll("video")
    );

    return videos.find(video =>
        !video.paused &&
        !video.ended &&
        video.readyState >= 2
    );
}

// ==========================
// 判断画中画状态
// ==========================

function isPiP(video){
    return (
        video.webkitPresentationMode === "picture-in-picture" ||
        document.pictureInPictureElement === video
    );
}

// ==========================
// 进入画中画
// ==========================

async function enterPiP(video, button){
    if (!video) {
        button.textContent = "未找到视频";

        setTimeout(() => {
            button.textContent = "开启画中画";
        }, 1800);

        return;
    }

    if (video.paused || video.ended) {
        button.textContent = "请先播放视频";

        setTimeout(() => {
            button.textContent = "开启画中画";
        }, 1800);

        return;
    }

    if (isPiP(video)) {
        button.textContent = "画中画已开启";
        return;
    }

    button.textContent = "正在开启...";

    try {
        if (
            typeof video.webkitSetPresentationMode === "function"
        ) {
            video.webkitSetPresentationMode(
                "picture-in-picture"
            );
        } else if (
            document.pictureInPictureEnabled &&
            typeof video.requestPictureInPicture === "function"
        ) {
            await video.requestPictureInPicture();
        } else {
            button.textContent = "播放器不支持画中画";
            return;
        }

        setTimeout(() => {
            button.textContent = isPiP(video)
                ? "画中画已开启"
                : "开启失败，请重试";
        }, 800);

    } catch(e) {
        button.textContent = "开启失败，请重试";
    }
}

// ==========================
// 创建悬浮按钮
// ==========================

function createPiPButton(){
    if (document.getElementById("qx-pip-button")) return;

    const button = document.createElement("button");

    button.id = "qx-pip-button";
    button.textContent = "开启画中画";

    button.style.cssText = [
        "position:fixed",
        "right:15px",
        "bottom:110px",
        "z-index:2147483647",
        "padding:11px 16px",
        "border:0",
        "border-radius:25px",
        "background:rgba(20,20,20,0.85)",
        "color:#fff",
        "font-size:14px",
        "font-weight:600",
        "box-shadow:0 3px 10px rgba(0,0,0,0.35)",
        "cursor:pointer",
        "touch-action:manipulation"
    ].join(";");

    button.addEventListener("click", function(event){
        event.preventDefault();

        const video = getPlayingVideo();
        enterPiP(video, button);
    });

    document.body.appendChild(button);
}

// ==========================
// 画中画后台恢复优化
// ==========================

function enablePiPRecovery(video){

    if (video.dataset.qxRecovery) return;

    video.dataset.qxRecovery = "true";

    let wasPlaying = false;
    let inPiP = false;
    let recovering = false;
    let recoveryUsed = false;
    let pauseTimer = null;

    function updatePiP(){
        inPiP = isPiP(video);

        if (!inPiP) {
            wasPlaying = false;
            recovering = false;
            recoveryUsed = false;

            if (pauseTimer) {
                clearTimeout(pauseTimer);
                pauseTimer = null;
            }
        }
    }

    // iOS Safari 画中画状态变化
    video.addEventListener(
        "webkitpresentationmodechanged",
        updatePiP
    );

    video.addEventListener(
        "enterpictureinpicture",
        function(){
            inPiP = true;
        }
    );

    video.addEventListener(
        "leavepictureinpicture",
        function(){
            inPiP = false;
            wasPlaying = false;
            recovering = false;
            recoveryUsed = false;

            if (pauseTimer) {
                clearTimeout(pauseTimer);
                pauseTimer = null;
            }
        }
    );

    // 视频正常播放
    video.addEventListener("playing", function(){
        wasPlaying = true;
        recovering = false;
    });

    // 页面回到前台
    document.addEventListener(
        "visibilitychange",
        function(){

            if (document.visibilityState === "visible") {
                recoveryUsed = false;
                recovering = false;

                if (pauseTimer) {
                    clearTimeout(pauseTimer);
                    pauseTimer = null;
                }
            }
        }
    );

    // 视频暂停时进行有条件的一次恢复
    video.addEventListener("pause", function(){

        if (
            !wasPlaying ||
            recovering ||
            recoveryUsed ||
            video.ended ||
            video.error
        ) {
            return;
        }

        // 等待 iOS 完成后台切换
        if (pauseTimer) {
            clearTimeout(pauseTimer);
        }

        pauseTimer = setTimeout(function(){

            pauseTimer = null;

            updatePiP();

            // 必须同时满足以下条件
            if (
                document.visibilityState !== "hidden" ||
                !inPiP ||
                !video.paused ||
                video.ended ||
                video.error ||
                video.readyState < 2 ||
                recoveryUsed
            ) {
                return;
            }

            // 每次后台过程只尝试一次
            recoveryUsed = true;
            recovering = true;

            const playPromise = video.play();

            if (playPromise && typeof playPromise.catch === "function") {
                playPromise.then(function(){
                    recovering = false;
                }).catch(function(){
                    recovering = false;
                });
            } else {
                recovering = false;
            }

        }, 1200);
    });
}

// ==========================
// 视频初始化
// ==========================

function initialize(){

    scanVideos();

    document.querySelectorAll("video").forEach(video => {
        enablePiPRecovery(video);
    });

    createPiPButton();
}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initialize
    );

} else {
    initialize();
}

// ==========================
// 监听动态插入的视频
// ==========================

new MutationObserver(() => {
    initialize();
}).observe(document.documentElement, {
    childList: true,
    subtree: true
});

})();
</script>
`;

// ==========================
// 第三部分：注入 head
// ==========================

let body = doc.documentElement.outerHTML;

body = body.replace(
    /<head>/i,
    "<head>" + injectedScript
);

// ==========================
// 第四部分：输出
// ==========================

$done({
    body: "<!DOCTYPE html>" + body
});
