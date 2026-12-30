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

    adSelectors.forEach(selector=>{

        try{
            document.querySelectorAll(selector)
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
// 画中画功能
// ==========================

let pipButton = null;


function getVideo(){

    const videos = Array.from(
        document.querySelectorAll("video")
    );

    if(!videos.length) return null;

    // 优先选择正在播放的视频

    return videos.find(v =>
        !v.paused &&
        !v.ended &&
        v.readyState >= 2
    ) || videos.find(v =>
        v.readyState >= 2
    ) || videos[0];

}


// 设置视频画中画能力

function prepareVideo(video){

    if(!video) return;

    video.setAttribute("playsinline","");
    video.setAttribute("webkit-playsinline","");

    video.playsInline = true;

    // 保留播放器原有控制逻辑

    video.addEventListener("loadedmetadata",()=>{

        video.setAttribute("playsinline","");
        video.setAttribute("webkit-playsinline","");

    });

}


// 执行画中画

async function enterPiP(){

    const video = getVideo();

    if(!video) {
        console.log("[MissAV PiP] 未找到视频");
        return;
    }

    try{

        // iOS WebKit 原生画中画接口

        if(
            typeof video.webkitSupportsPresentationMode === "function" &&
            video.webkitSupportsPresentationMode("picture-in-picture")
        ){

            video.webkitSetPresentationMode(
                "picture-in-picture"
            );

            return;
        }

        // 标准画中画接口

        if(
            document.pictureInPictureEnabled &&
            typeof video.requestPictureInPicture === "function"
        ){

            await video.requestPictureInPicture();

            return;
        }

        console.log("[MissAV PiP] 当前环境不支持画中画");

    }catch(e){

        console.log("[MissAV PiP]",e);

    }

}


// ==========================
// 创建画中画悬浮按钮
// ==========================

function createPiPButton(){

    if(pipButton && document.contains(pipButton)) {
        return;
    }

    pipButton = document.createElement("button");

    pipButton.innerText = "画中画";

    pipButton.style.cssText = [
        "position:fixed",
        "right:14px",
        "bottom:100px",
        "z-index:2147483647",
        "padding:10px 15px",
        "border:0",
        "border-radius:8px",
        "background:rgba(25,25,25,.85)",
        "color:#fff",
        "font-size:14px",
        "font-weight:600",
        "box-shadow:0 2px 8px rgba(0,0,0,.3)",
        "cursor:pointer"
    ].join(";");

    // 必须由用户点击触发，兼容浏览器手势限制

    pipButton.addEventListener("click",function(){

        enterPiP();

    });

    document.body.appendChild(pipButton);

}


// ==========================
// 初始化
// ==========================

function initPiP(){

    document.querySelectorAll("video").forEach(video=>{

        prepareVideo(video);

    });

    createPiPButton();

}


// 页面加载

if(document.readyState === "loading"){

    document.addEventListener(
        "DOMContentLoaded",
        initPiP,
        {once:true}
    );

}else{

    initPiP();

}


// 监听动态播放器

new MutationObserver(()=>{

    initPiP();

}).observe(document.documentElement,{

    childList:true,
    subtree:true

});


// ==========================
// 禁止弹窗
// ==========================

try{

    Object.defineProperty(
        window,
        "open",
        {
            value:function(){},
            writable:false,
            configurable:true
        }
    );

}catch(e){

    window.open=function(){};

}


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


// 输出

$done({
    body: "<!DOCTYPE html>" + body
});
