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
// 删除广告 script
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
// 删除已有广告节点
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
        doc.querySelectorAll(sel)
            .forEach(el => el.remove());
    } catch(e) {}
});
// ==========================
// 第二部分：注入网页 JS
// 动态广告清理 + 禁止弹窗 + 后台画中画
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
    adSelectors.forEach(selector=>{
        try{
            document
                .querySelectorAll(selector)
                .forEach(el=>el.remove());
        }catch(e){}
    });
}
cleanAds();
new MutationObserver(()=>{
    cleanAds();
}).observe(document.documentElement,{
    childList:true,
    subtree:true
});
// ==========================
// 禁止弹窗
// ==========================
try{
    Object.defineProperty(window,"open",{
        value:function(){},
        writable:false,
        configurable:true
    });
}catch(e){
    window.open=function(){};
}
// ==========================
// 视频内联播放设置
// 不在播放时自动开启 PiP
// ==========================
function prepareVideo(video){
    if(!video) return;
    video.setAttribute("playsinline","");
    video.setAttribute("webkit-playsinline","");
    video.playsInline = true;
}
function scanVideos(){
    document.querySelectorAll("video")
        .forEach(prepareVideo);
}
scanVideos();
// ==========================
// 后台切换时尝试开启画中画
// ==========================
let pipAttempted = false;
function tryPiP(video){
    if(
        !video ||
        video.paused ||
        video.ended ||
        video.disablePictureInPicture
    ){
        return;
    }
    try{
        // iOS Safari WebKit PiP
        if(
            typeof video.webkitSetPresentationMode === "function" &&
            video.webkitPresentationMode !== "picture-in-picture"
        ){
            video.webkitSetPresentationMode("picture-in-picture");
            return;
        }
        // 标准 PiP API
        if(
            document.pictureInPictureEnabled &&
            typeof video.requestPictureInPicture === "function" &&
            document.pictureInPictureElement !== video
        ){
            video.requestPictureInPicture().catch(()=>{});
        }
    }catch(e){}
}
// ==========================
// 页面进入后台时触发
// ==========================
function enterBackground(){
    if(pipAttempted) return;
    const videos = document.querySelectorAll("video");
    videos.forEach(video=>{
        if(!video.paused && !video.ended){
            tryPiP(video);
            pipAttempted = true;
        }
    });
}
document.addEventListener("visibilitychange",function(){
    if(document.visibilityState === "hidden"){
        enterBackground();
    }else{
        pipAttempted = false;
    }
});
// ==========================
// 页面失去焦点时触发
// ==========================
window.addEventListener("blur",function(){
    enterBackground();
});
// ==========================
// 动态插入视频监听
// ==========================
new MutationObserver(()=>{
    scanVideos();
}).observe(document.documentElement,{
    childList:true,
    subtree:true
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
