function enablePiPRecovery(video) {

    if (video.dataset.qxRecovery) return;

    video.dataset.qxRecovery = "true";

    let inPiP = false;
    let recovering = false;
    let wasPlaying = false;

    // 是否正在进行苹果原生画中画切换
    let systemTransition = false;

    // ====================================
    // 进入画中画系统保护
    // ====================================

    function protectSystemTransition() {

        systemTransition = true;
        recovering = false;

        // 清除之前可能存在的恢复任务
        clearTimeout(video._qxRecoveryTimer);

    }

    // ====================================
    // 退出画中画系统保护
    // ====================================

    function releaseSystemTransition() {

        systemTransition = false;

    }

    // ====================================
    // 画中画状态监听
    // ====================================

    video.addEventListener(
        "webkitpresentationmodechanged",
        function () {

            const mode = video.webkitPresentationMode;

            if (mode === "picture-in-picture") {

                inPiP = true;
                releaseSystemTransition();

            } else {

                inPiP = false;
                resetRecovery();

            }

        }
    );

    video.addEventListener(
        "enterpictureinpicture",
        function () {

            inPiP = true;
            releaseSystemTransition();

        }
    );

    video.addEventListener(
        "leavepictureinpicture",
        function () {

            inPiP = false;
            resetRecovery();

        }
    );

    function resetRecovery() {

        inPiP = false;
        recovering = false;
        wasPlaying = false;
        systemTransition = false;

        clearTimeout(video._qxRecoveryTimer);

    }

    // ====================================
    // 播放状态监听
    // ====================================

    video.addEventListener("playing", function () {

        wasPlaying = true;
        recovering = false;

    });

    // ====================================
    // 暂停状态监听
    // ====================================

    video.addEventListener("pause", function () {

        // 苹果原生接口切换期间：
        // 绝对禁止 JS 自动调用 play()
        if (systemTransition) return;

        if (
            !inPiP ||
            !wasPlaying ||
            recovering ||
            video.ended ||
            video.error
        ) return;

        recovering = true;

        clearTimeout(video._qxRecoveryTimer);

        video._qxRecoveryTimer = setTimeout(function () {

            if (
                systemTransition ||
                !inPiP ||
                !video.paused ||
                video.ended ||
                video.error
            ) {

                recovering = false;
                return;

            }

            video.play()
                .catch(function () {})
                .finally(function () {

                    recovering = false;

                });

        }, 1500);

    });

    // ====================================
    // 初始化播放状态
    // ====================================

    if (!video.paused) {
        wasPlaying = true;
    }

    // ====================================
    // 暴露系统切换保护接口
    // ====================================

    video._qxProtectPiP = protectSystemTransition;
    video._qxReleasePiP = releaseSystemTransition;

}
