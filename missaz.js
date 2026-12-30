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

removeSelectors.forEach(sel => {

    try {

        doc.querySelectorAll(sel)
            .forEach(el => el.remove());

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
// ==========================

function scanVideos(){

    document.querySelectorAll("video")
        .forEach(video=>{

            video.setAttribute("playsinline","");
            video.setAttribute("webkit-playsinline","");
            video.playsInline = true;

        });

}

scanVideos();


// ==========================
// 后台画中画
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

        if(
            typeof video.webkitSetPresentationMode === "function" &&
            video.webkitPresentationMode !== "picture-in-picture"
        ){

            video.webkitSetPresentationMode("picture-in-picture");
            return;

        }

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
// 后台触发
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


// 切换 App 或进入后台

document.addEventListener("visibilitychange",function(){

    if(document.visibilityState === "hidden"){

        enterBackground();

    }else{

        pipAttempted = false;

    }

});


// 页面失去焦点

window.addEventListener("blur",enterBackground);


// 页面即将隐藏

window.addEventListener("pagehide",function(){

    enterBackground();

});


// 页面冻结

document.addEventListener("freeze",function(){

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
