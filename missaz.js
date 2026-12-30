// ==========================
// 画中画后台播放诊断优化
// ==========================

function enablePiPRecovery(video){

    if (video.dataset.qxRecovery) return;

    video.dataset.qxRecovery = "true";

    let lastEvent = "初始化";
    let lastPlayingTime = video.currentTime || 0;
    let lastPauseTime = 0;

    // ==========================
    // 创建诊断面板
    // ==========================

    let panel = document.getElementById("qx-pip-debug");

    if (!panel) {

        panel = document.createElement("div");

        panel.id = "qx-pip-debug";

        panel.style.cssText = [
            "position:fixed",
            "top:12px",
            "left:8px",
            "z-index:2147483647",
            "background:rgba(0,0,0,0.88)",
            "color:#00ff90",
            "padding:10px 12px",
            "border-radius:9px",
            "font-size:11px",
            "line-height:1.7",
            "max-width:95%",
            "pointer-events:none",
            "white-space:pre-wrap"
        ].join(";");

        if (document.body) {
            document.body.appendChild(panel);
        }
    }

    // ==========================
    // 判断 PiP 状态
    // ==========================

    function checkPiP(){

        return (
            video.webkitPresentationMode === "picture-in-picture" ||
            document.pictureInPictureElement === video
        );
    }

    // ==========================
    // 获取缓冲信息
    // ==========================

    function getBuffered(){

        try {

            if (!video.buffered.length) {
                return "无缓冲";
            }

            const start = video.buffered.start(
                video.buffered.length - 1
            );

            const end = video.buffered.end(
                video.buffered.length - 1
            );

            return (
                start.toFixed(1) +
                " - " +
                end.toFixed(1) +
                " 秒"
            );

        } catch(e) {
            return "未知";
        }
    }

    // ==========================
    // 更新诊断信息
    // ==========================

    function updatePanel(eventName){

        lastEvent = eventName || lastEvent;

        const pip = checkPiP();

        const currentTime = video.currentTime || 0;

        const error = video.error
            ? "错误代码 " + video.error.code
            : "无";

        panel.textContent =
            "QX 画中画诊断\\n" +
            "------------------\\n" +
            "事件：" + lastEvent + "\\n" +
            "页面：" + document.visibilityState + "\\n" +
            "画中画：" + (pip ? "开启" : "关闭") + "\\n" +
            "播放：" + (video.paused ? "暂停" : "播放") + "\\n" +
            "播放时间：" + currentTime.toFixed(1) + " 秒\\n" +
            "暂停时间：" + lastPauseTime.toFixed(1) + " 秒\\n" +
            "视频状态：" + video.readyState + "\\n" +
            "网络状态：" + video.networkState + "\\n" +
            "缓冲范围：" + getBuffered() + "\\n" +
            "视频错误：" + error;
    }

    // ==========================
    // 视频播放事件
    // ==========================

    video.addEventListener("playing", function(){

        lastPlayingTime = video.currentTime;

        updatePanel("视频恢复播放");
    });

    video.addEventListener("timeupdate", function(){

        if (!video.paused) {
            lastPlayingTime = video.currentTime;
        }
    });

    video.addEventListener("pause", function(){

        lastPauseTime = video.currentTime;

        updatePanel("检测到视频暂停");
    });

    video.addEventListener("waiting", function(){

        updatePanel("视频等待缓冲");
    });

    video.addEventListener("stalled", function(){

        updatePanel("视频网络停滞");
    });

    video.addEventListener("error", function(){

        updatePanel("视频发生错误");
    });

    video.addEventListener("canplay", function(){

        updatePanel("视频可以继续播放");
    });

    // ==========================
    // 画中画事件
    // ==========================

    video.addEventListener(
        "webkitpresentationmodechanged",
        function(){

            updatePanel("画中画模式变化");
        }
    );

    video.addEventListener(
        "enterpictureinpicture",
        function(){

            updatePanel("进入画中画");
        }
    );

    video.addEventListener(
        "leavepictureinpicture",
        function(){

            updatePanel("退出画中画");
        }
    );

    // ==========================
    // 页面前后台事件
    // ==========================

    document.addEventListener(
        "visibilitychange",
        function(){

            updatePanel(
                document.visibilityState === "hidden"
                    ? "页面进入后台"
                    : "页面回到前台"
            );
        }
    );

    window.addEventListener("pagehide", function(){

        updatePanel("Safari 页面隐藏");
    });

    window.addEventListener("pageshow", function(){

        updatePanel("Safari 页面重新显示");
    });

    // ==========================
    // 初始化诊断信息
    // ==========================

    updatePanel("诊断已启动");
}
