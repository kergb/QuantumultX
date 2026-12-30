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

    // 原规则
    'div:has(a[href*="go.myavlive.com"])',

    '.relative>div[x-init*="campaignId=under_player"]',

    'div[x-show^="recommendItems"]~div[class]:has(a[rel^="sponsored"])'

];

removeSelectors.forEach(sel => {

    try {

        doc.querySelectorAll(sel)
        .forEach(el => el.remove());

    } catch(e){}

});

// ==========================
// 第二部分：注入网页 JS
// 动态广告清理 + 禁止弹窗 + 画中画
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

// 页面加载后清理

cleanAds();

// 监听动态插入广告

new MutationObserver(()=>{

    cleanAds();

}).observe(
    document.documentElement,
    {
        childList:true,
        subtree:true
    }
);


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


// ==========================
// 强制尝试进入画中画
// ==========================

function forcePiP(video){

    if(!video || video.disablePictureInPicture){
        return;
    }

    // 允许内联播放

    video.setAttribute("playsinline","");
    video.setAttribute("webkit-playsinline","");
    video.playsInline = true;

    // 视频未播放时不尝试

    if(video.paused || video.ended){
        return;
    }

    try{

        // iOS Safari 原生画中画

        if(
            typeof video.webkitSetPresentationMode === "function" &&
            video.webkitPresentationMode !== "picture-in-picture"
        ){

            video.webkitSetPresentationMode("picture-in-picture");
            return;

        }

        // 标准画中画 API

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
// 视频监听
// ==========================

function bindVideo(video){

    if(video.dataset.pipBound){
        return;
    }

    video.dataset.pipBound = "1";

    video.setAttribute("playsinline","");
    video.setAttribute("webkit-playsinline","");
    video.playsInline = true;

    // 视频开始播放

    video.addEventListener("playing",function(){

        forcePiP(video);

    });

    video.addEventListener("play",function(){

        forcePiP(video);

    });

    // 视频加载完成

    video.addEventListener("loadedmetadata",function(){

        if(!video.paused){
            forcePiP(video);
        }

    });

}


// ==========================
// 扫描页面视频
// ==========================

function scanVideos(){

    document.querySelectorAll("video")
    .forEach(video=>{

        bindVideo(video);

        if(!video.paused){
            forcePiP(video);
        }

    });

}

scanVideos();

// 监听动态插入的视频

new MutationObserver(()=>{

    scanVideos();

}).observe(
    document.documentElement,
    {
        childList:true,
        subtree:true
    }
);


// ==========================
// 用户点击页面时再次尝试
// ==========================

document.addEventListener("click",function(){

    document.querySelectorAll("video")
    .forEach(video=>{

        if(!video.paused){
            forcePiP(video);
        }

    });

},true);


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
