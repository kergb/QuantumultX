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
new MutationObserver(() => {
    cleanAds();
}).observe(document.documentElement, {
    childList: true,
    subtree: true
});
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
// 视频内联播放设置
// ==========================
function scanVideos(){
    document.querySelectorAll("video").forEach(video => {
        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");
        video.playsInline = true;
    });
}
scanVideos();
// ==========================
// Safari 画中画核心
// ==========================
let pipAttempting = false;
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
function tryPiP(video){
    if (!video || pipAttempting) return;
    if (video.paused || video.ended) return;
    if (video.disablePictureInPicture) return;
    pipAttempting = true;
    try {
        // iOS Safari 原生画中画接口
        if (
            typeof video.webkitSetPresentationMode === "function"
        ) {
            if (
                video.webkitPresentationMode !== "picture-in-picture"
            ) {
                video.webkitSetPresentationMode(
                    "picture-in-picture"
                );
            }
            return;
        }
        // 标准画中画接口
        if (
            document.pictureInPictureEnabled &&
            typeof video.requestPictureInPicture === "function"
        ) {
            video.requestPictureInPicture().catch(() => {
                pipAttempting = false;
            });
            return;
        }
        pipAttempting = false;
    } catch(e) {
        pipAttempting = false;
    }
}
function preparePiP(){
    const video = getPlayingVideo();
    if (video) {
        tryPiP(video);
    }
}
// ==========================
// 后台触发
// ==========================
document.addEventListener("visibilitychange", function(){
    if (document.visibilityState === "hidden") {
        preparePiP();
    } else {
        pipAttempting = false;
    }
});
// Safari 窗口失焦
window.addEventListener("blur", preparePiP);
// 页面即将隐藏
window.addEventListener("pagehide", preparePiP);
// ==========================
// 画中画状态监听
// ==========================
function bindPiPEvents(video){
    if (video.dataset.qxPipBound) return;
    video.dataset.qxPipBound = "true";
    video.addEventListener(
        "webkitpresentationmodechanged",
        function(){
            if (
                video.webkitPresentationMode === "inline"
            ) {
                pipAttempting = false;
            }
        }
    );
    video.addEventListener(
        "leavepictureinpicture",
        function(){
            pipAttempting = false;
        }
    );
}
// ==========================
// 动态视频监听
// ==========================
function initializeVideos(){
    scanVideos();
    document.querySelectorAll("video").forEach(video => {
        bindPiPEvents(video);
    });
}
initializeVideos();
new MutationObserver(() => {
    initializeVideos();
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
