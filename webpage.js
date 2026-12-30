// ================================
// 失焦播放保护
// ================================

let wasPlayingBeforeHidden = false;
let resumeTimer = null;

document.addEventListener('visibilitychange', function () {
    const video = getVideo();

    if (!video) return;

    if (document.visibilityState === 'hidden') {

        // 记录切换后台前是否正在播放
        wasPlayingBeforeHidden = !video.paused && !video.ended;

        if (wasPlayingBeforeHidden) {
            enterPiP();
        }

    } else {

        // 页面重新显示时清理状态
        clearTimeout(resumeTimer);
        resumeTimer = null;

    }
});

// 只在页面隐藏且原本正在播放时尝试恢复
document.addEventListener('pause', function () {}, true);

document.querySelectorAll('video').forEach(function (video) {
    video.addEventListener('pause', function () {

        if (
            document.visibilityState === 'hidden' &&
            wasPlayingBeforeHidden &&
            !video.ended
        ) {
            clearTimeout(resumeTimer);

            resumeTimer = setTimeout(function () {
                video.play().catch(function () {});
            }, 300);
        }

    });
});
