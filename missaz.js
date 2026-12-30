// ==========================
// 增强版画中画
// ==========================

let pipAttempted = false;
let pipVideo = null;
let pipButton = null;


// ==========================
// 获取正在播放的视频
// ==========================

function getPlayingVideo(){

    const videos = [...document.querySelectorAll("video")];

    // 优先选择正在播放的视频
    let video = videos.find(v =>
        !v.paused &&
        !v.ended &&
        v.readyState >= 2
    );

    if(video) return video;

    // 没有正在播放的视频时，选择当前可见视频
    video = videos.find(v =>
        v.readyState >= 2 &&
        v.videoWidth > 0 &&
        v.videoHeight > 0
    );

    return video || null;

}


// ==========================
// 画中画执行
// ==========================

async function tryPiP(video){

    if(!video) return false;

    if(
        video.ended ||
        video.disablePictureInPicture
    ){

        return false;

    }

    try{

        // iOS Safari 原生画中画接口
        if(
            typeof video.webkitSetPresentationMode === "function"
        ){

            if(
                video.webkitPresentationMode === "picture-in-picture"
            ){

                return true;

            }

            video.webkitSetPresentationMode(
                "picture-in-picture"
            );

            return true;

        }


        // 标准画中画接口
        if(
            document.pictureInPictureEnabled &&
            typeof video.requestPictureInPicture === "function"
        ){

            if(
                document.pictureInPictureElement === video
            ){

                return true;

            }

            await video.requestPictureInPicture();

            return true;

        }

    }catch(e){

        console.log("PiP failed:",e);

    }

    return false;

}


// ==========================
// 悬浮画中画按钮
// ==========================

function createPiPButton(){

    if(pipButton && pipButton.isConnected) return;

    pipButton = document.createElement("button");

    pipButton.textContent = "画中画";

    pipButton.style.cssText = `

        position:fixed;

        right:15px;

        bottom:100px;

        z-index:2147483647;

        padding:10px 15px;

        border:0;

        border-radius:25px;

        background:rgba(0,0,0,.8);

        color:#fff;

        font-size:14px;

        font-weight:bold;

        box-shadow:0 2px 10px rgba(0,0,0,.3);

    `;


    // 必须由用户点击触发，提高 iOS 兼容性

    pipButton.addEventListener("click",async function(e){

        e.preventDefault();

        e.stopPropagation();

        const video = getPlayingVideo();

        if(!video){

            pipButton.textContent = "没有视频";

            setTimeout(()=>{

                pipButton.textContent = "画中画";

            },1500);

            return;

        }

        pipButton.textContent = "正在开启...";

        const success = await tryPiP(video);

        pipButton.textContent = success
            ? "画中画已开启"
            : "开启失败，请重试";

        setTimeout(()=>{

            if(pipButton){

                pipButton.textContent = "画中画";

            }

        },2000);

    });


    document.body.appendChild(pipButton);

}


// ==========================
// 后台自动尝试
// ==========================

function enterBackground(){

    if(pipAttempted) return;

    const video = getPlayingVideo();

    if(!video) return;

    pipVideo = video;

    // 注意：iOS 可能限制非用户手势触发
    // 这里仅作为兼容性尝试

    tryPiP(video).then(success=>{

        if(success){

            pipAttempted = true;

        }

    });

}


// ==========================
// 页面状态监听
// ==========================

document.addEventListener(
    "visibilitychange",
    function(){

        if(document.visibilityState === "hidden"){

            enterBackground();

        }else{

            pipAttempted = false;

        }

    }
);


// ==========================
// 视频动态识别
// ==========================

function scanVideos(){

    document.querySelectorAll("video").forEach(video=>{

        video.setAttribute("playsinline","");

        video.setAttribute("webkit-playsinline","");

        video.playsInline = true;

    });

}


// ==========================
// 初始化
// ==========================

function initPiP(){

    scanVideos();

    createPiPButton();

}


// 等待页面 DOM 加载

if(document.readyState === "loading"){

    document.addEventListener(
        "DOMContentLoaded",
        initPiP
    );

}else{

    initPiP();

}


// ==========================
// 动态插入视频监听
// ==========================

new MutationObserver(()=>{

    scanVideos();

    if(!pipButton || !pipButton.isConnected){

        createPiPButton();

    }

}).observe(document.documentElement,{

    childList:true,

    subtree:true

});


// ==========================
// 视频播放状态监听
// ==========================

document.addEventListener("play",function(e){

    if(e.target.tagName === "VIDEO"){

        pipVideo = e.target;

    }

},true);


// ==========================
// 画中画状态监听
// ==========================

document.addEventListener(
    "webkitpresentationmodechanged",
    function(e){

        const video = e.target;

        if(
            video.webkitPresentationMode === "picture-in-picture"
        ){

            pipAttempted = true;

        }else{

            pipAttempted = false;

        }

    },
    true
);
