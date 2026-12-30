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
            document.querySelectorAll(selector).forEach(el=>el.remove());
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
        value:function(){ return null; },
        writable:false,
        configurable:true
    });
}catch(e){
    window.open=function(){ return null; };
}

// ==========================
// 画中画功能
// ==========================

function enterPiP(video){

    if(!video) return;

    try{
        // iOS Safari 原生画中画接口
        if(typeof video.webkitSetPresentationMode === "function"){
            video.webkitSetPresentationMode("picture-in-picture");
            return;
        }

        // 标准画中画接口
        if(document.pictureInPictureEnabled &&
           typeof video.requestPictureInPicture === "function"){
            video.requestPictureInPicture().catch(()=>{});
        }
    }catch(e){}
}

function setupVideo(video){

    if(!video || video.dataset.pipReady) return;

    video.dataset.pipReady = "true";

    video.setAttribute("playsinline","");
    video.setAttribute("webkit-playsinline","");
    video.setAttribute("controls","");

}

// 初始化现有视频
function setupAllVideos(){

    document.querySelectorAll("video").forEach(video=>{
        setupVideo(video);
    });

}

// ==========================
// 添加悬浮画中画按钮
// ==========================

function createPiPButton(){

    if(document.getElementById("qx-pip-button")) return;

    const button = document.createElement("button");

    button.id = "qx-pip-button";
    button.textContent = "画中画";

    button.style.cssText = [
        "position:fixed",
        "right:15px",
        "bottom:100px",
        "z-index:2147483647",
        "padding:10px 15px",
        "border:0",
        "border-radius:25px",
        "background:rgba(0,0,0,0.75)",
        "color:white",
        "font-size:14px",
        "font-weight:bold",
        "box-shadow:0 2px 8px rgba(0,0,0,0.3)"
    ].join(";");

    button.addEventListener("click",function(){

        const videos = Array.from(
            document.querySelectorAll("video")
        );

        if(!videos.length){
            button.textContent = "未找到视频";
            setTimeout(()=>{
                button.textContent = "画中画";
            },1500);
            return;
        }

        // 优先选择正在播放的视频
        const video =
            videos.find(v=>!v.paused && !v.ended) ||
            videos[0];

        enterPiP(video);

    });

    document.body.appendChild(button);
}

// ==========================
// 页面初始化
// ==========================

function initialize(){

    setupAllVideos();
    createPiPButton();

}

if(document.readyState === "loading"){

    document.addEventListener("DOMContentLoaded",initialize);

}else{

    initialize();

}

// 监听动态加载的视频
new MutationObserver(()=>{
    setupAllVideos();
    createPiPButton();
}).observe(document.documentElement,{
    childList:true,
    subtree:true
});

})();
</script>
`;
