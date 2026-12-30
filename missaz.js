const html = $response.body;

if (!html) {
    $done({});
    return;
}

// ==================================================
// 第一部分：广告过滤（优先执行）
// ==================================================

const parser = new DOMParser();
const doc = parser.parseFromString(html, "text/html");

// 1. 删除广告脚本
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

// 2. 删除页面广告元素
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

// ==================================================
// 第二部分：网页脚本
// ==================================================

const injectedScript = `
<script>
(function(){
'use strict';

// ==================================================
// 1. 动态广告清理
// ==================================================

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

// ==================================================
// 2. 禁止广告弹窗
// ==================================================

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

// ==================================================
// 3. 视频内联播放
// ==================================================

function scanVideos(){
    document.querySelectorAll("video").forEach(video => {
        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");
        video.playsInline = true;
    });
}

// ==================================================
// 4. 获取正在播放的视频
// ==================================================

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

// ==================================================
// 5. 判断画中画状态
// ==================================================

function isPiP(video){
    return (
        video.webkitPresentationMode === "picture-in-picture" ||
        document.pictureInPictureElement === video
    );
}

// ==================================================
// 6. 进入画中画（优化状态检测）
// ==================================================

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

        let attempts = 0;

        const checkPiP = setInterval(function(){

            attempts++;

            if (isPiP(video)) {

                clearInterval(checkPiP);
                button.textContent = "画中画已开启";

            } else if (attempts >= 15) {

                clearInterval(checkPiP);
                button.textContent = "开启失败，请重试";
            }

        }, 200);

    } catch(e) {

        button.textContent = "开启失败，请重试";
    }
}

// ==================================================
// 7. 创建画中画悬浮按钮
// ==================================================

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

// ==================================================
// 8. 画中画后台恢复
// ==================================================

function enablePiPRecovery(video){

    if (video.dataset.qxRecovery) return;

    video.dataset.qxRecovery = "true";

    let wasPlaying = false;
    let inPiP = false;
    let recovering = false;

    function updatePiP(){

        inPiP = isPiP(video);

        if (!inPiP) {
            wasPlaying = false;
            recovering = false;
        }
    }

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
        }
    );

    video.addEventListener("playing", function(){
        wasPlaying = true;
        recovering = false;
    });

    video.addEventListener("pause", function(){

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

        setTimeout(function(){

            if (
                inPiP &&
                video.paused &&
                !video.ended &&
                !video.error
            ) {

                video.play().then(function(){
                    recovering = false;
                }).catch(function(){
                    recovering = false;
                });

            } else {

                recovering = false;
            }

        }, 300);
    });
}

// ==================================================
// 9. 视频初始化
// ==================================================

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

// ==================================================
// 10. 监听动态插入的视频
// ==================================================

new MutationObserver(() => {
    initialize();
}).observe(document.documentElement, {
    childList: true,
    subtree: true
});

})();
</script>
`;

// ==================================================
// 第三部分：注入网页
// ==================================================

let body = doc.documentElement.outerHTML;

body = body.replace(
    /<head>/i,
    "<head>" + injectedScript
);

// ==================================================
// 第四部分：输出
// ==================================================

$done({
    body: "<!DOCTYPE html>" + body
});
