const html = $response.body;

if (!html) {
    $done({});
    return;
}

const parser = new DOMParser();
const doc = parser.parseFromString(html, "text/html");

// ========================================
// 第一部分：响应阶段广告清理
// ========================================

const removeSelectors = [
    "a[href^='https://theporndude.com']",
    "a[href*='mycomic']",
    "a[href*='myavlive']",
    "a[href*='bit.ly']",
    "a[href*='/vip']",
    "div[style*='z-index: 1001']",
    "ul.space-y-2.mb-4.ml-4.list-disc.text-nord14",
    "div.space-y-5.mb-5",
    "div.under_player",
    "div[style*='width: 300px'][style*='height: 250px']",
    "div:has(a[href*='go.myavlive.com'])",
    ".relative:has(.under_player)",
    ".relative > div[x-init*='campaignId=under_player']",
    "div[x-show^='recommendItems'] ~ div[class]:has(a[rel^='sponsored'])"
];

function removeAds(root) {
    removeSelectors.forEach(selector => {
        try {
            root.querySelectorAll(selector).forEach(el => {
                el.remove();
            });
        } catch (e) {}
    });
}

removeAds(doc);

// 清理广告脚本
doc.querySelectorAll("script").forEach(el => {
    const src = el.getAttribute("src") || "";
    const content = el.textContent || "";

    if (
        /tsyndicate\.com/i.test(src) ||
        /TSOutstreamVideo|htmlAds/i.test(content)
    ) {
        el.remove();
    }
});

// ========================================
// 第二部分：注入网页 JS
// ========================================

const injectedScript = `
<script>
(function () {
'use strict';

if (window.__QX_OPTIMIZED__) return;
window.__QX_OPTIMIZED__ = true;

// ========================================
// 1. 广告清理
// ========================================

const adSelectors = [
    "a[href^='https://theporndude.com']",
    "a[href*='mycomic']",
    "a[href*='myavlive']",
    "a[href*='bit.ly']",
    "a[href*='/vip']",
    "div[style*='z-index: 1001']",
    "ul.space-y-2.mb-4.ml-4.list-disc.text-nord14",
    "div.space-y-5.mb-5",
    "div.under_player",
    "div[style*='width: 300px'][style*='height: 250px']",
    "div:has(a[href*='go.myavlive.com'])",
    ".relative:has(.under_player)",
    ".relative > div[x-init*='campaignId=under_player']",
    "div[x-show^='recommendItems'] ~ div[class]:has(a[rel^='sponsored'])"
];

function cleanAds() {
    adSelectors.forEach(selector => {
        try {
            document.querySelectorAll(selector).forEach(el => {
                el.remove();
            });
        } catch (e) {}
    });
}

let adScheduled = false;

function scheduleAdClean() {
    if (adScheduled) return;

    adScheduled = true;

    requestAnimationFrame(() => {
        adScheduled = false;
        cleanAds();
    });
}

cleanAds();

// ========================================
// 2. 禁止网页弹窗
// ========================================

try {
    Object.defineProperty(window, "open", {
        value: function () {
            return null;
        },
        writable: false,
        configurable: false
    });
} catch (e) {
    try {
        window.open = function () {
            return null;
        };
    } catch (err) {}
}

// ========================================
// 3. 视频内联播放
// ========================================

function scanVideos() {
    document.querySelectorAll("video").forEach(video => {
        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");

        video.playsInline = true;

        enablePiPRecovery(video);
    });
}

// ========================================
// 4. 获取正在播放的视频
// ========================================

function getPlayingVideo() {
    const videos = Array.from(
        document.querySelectorAll("video")
    );

    return videos.find(video =>
        !video.paused &&
        !video.ended &&
        video.readyState >= 2
    );
}

// ========================================
// 5. 画中画状态检测
// ========================================

function isPiP(video) {
    return (
        video.webkitPresentationMode === "picture-in-picture" ||
        document.pictureInPictureElement === video
    );
}

// ========================================
// 6. 开启画中画
// ========================================

async function enterPiP(video, button) {

    if (!video) {
        updateButton(button, "未找到视频");
        return;
    }

    if (video.paused || video.ended) {
        updateButton(button, "请先播放视频");
        return;
    }

    if (isPiP(video)) {
        updateButton(button, "画中画已开启");
        return;
    }

    updateButton(button, "正在开启...");

    // ====================================
    // iOS 原生画中画切换保护
    // ====================================

    // 进入画中画前设置保护期。
    // 防止苹果接口主动暂停视频时被 JS 恢复播放。
    video.dataset.qxPiPTransitionUntil =
        String(Date.now() + 3000);

    try {

        if (
            typeof video.webkitSetPresentationMode === "function"
        ) {

            video.webkitSetPresentationMode(
                "picture-in-picture"
            );

        } else if (
            document.pictureInPictureEnabled &&
            typeof video.requestPictureInPicture === "function"
        ) {

            await video.requestPictureInPicture();

        } else {

            updateButton(button, "播放器不支持画中画");
            return;

        }

        setTimeout(() => {

            updateButton(
                button,
                isPiP(video)
                    ? "画中画已开启"
                    : "开启失败，请重试"
            );

        }, 800);

    } catch (e) {

        updateButton(button, "开启失败，请重试");

    }
}

// ========================================
// 7. 按钮文字自动恢复
// ========================================

function updateButton(button, text) {

    if (!button) return;

    button.textContent = text;

    if (text === "开启画中画") return;

    clearTimeout(button._qxTimer);

    button._qxTimer = setTimeout(() => {

        if (document.getElementById("qx-pip-button")) {
            button.textContent = "开启画中画";
        }

    }, 1800);
}

// ========================================
// 8. 创建画中画悬浮按钮
// ========================================

function createPiPButton() {

    if (
        document.getElementById("qx-pip-button") ||
        !document.body
    ) return;

    const button = document.createElement("button");

    button.id = "qx-pip-button";
    button.textContent = "开启画中画";

    button.style.cssText = [
        "position:fixed",
        "right:15px",
        "bottom:110px",
        "z-index:2147483647",
        "padding:11px 16px",
        "border:0",
        "border-radius:25px",
        "background:rgba(20,20,20,0.85)",
        "color:#fff",
        "font-size:14px",
        "font-weight:600",
        "box-shadow:0 3px 10px rgba(0,0,0,0.35)",
        "cursor:pointer",
        "touch-action:manipulation",
        "user-select:none",
        "-webkit-user-select:none"
    ].join(";");

    button.addEventListener("click", event => {

        event.preventDefault();
        event.stopPropagation();

        enterPiP(getPlayingVideo(), button);

    });

    document.body.appendChild(button);
}

// ========================================
// 9. 画中画暂停恢复
// ========================================

function enablePiPRecovery(video) {

    if (video.dataset.qxRecovery) return;

    video.dataset.qxRecovery = "true";

    let inPiP = false;
    let recovering = false;
    let wasPlaying = false;

    function resetRecovery() {
        inPiP = false;
        recovering = false;
        wasPlaying = false;
    }

    video.addEventListener(
        "webkitpresentationmodechanged",
        () => {

            inPiP =
                video.webkitPresentationMode ===
                "picture-in-picture";

            if (!inPiP) {
                resetRecovery();
            }

        }
    );

    video.addEventListener(
        "enterpictureinpicture",
        () => {
            inPiP = true;
        }
    );

    video.addEventListener(
        "leavepictureinpicture",
        resetRecovery
    );

    video.addEventListener("playing", () => {

        wasPlaying = true;
        recovering = false;

    });

    video.addEventListener("pause", () => {

        // ====================================
        // 关键修复：忽略 iOS 画中画切换暂停
        // ====================================

        const transitionUntil = Number(
            video.dataset.qxPiPTransitionUntil || 0
        );

        if (Date.now() < transitionUntil) {
            return;
        }

        if (
            !inPiP ||
            !wasPlaying ||
            recovering ||
            video.ended ||
            video.error
        ) return;

        recovering = true;

        // 只处理画中画稳定运行后的意外暂停
        setTimeout(() => {

            const currentTransitionUntil = Number(
                video.dataset.qxPiPTransitionUntil || 0
            );

            if (Date.now() < currentTransitionUntil) {
                recovering = false;
                return;
            }

            if (
                inPiP &&
                wasPlaying &&
                video.paused &&
                !video.ended &&
                !video.error
            ) {

                const playPromise = video.play();

                if (
                    playPromise &&
                    typeof playPromise.finally === "function"
                ) {

                    playPromise
                        .catch(() => {})
                        .finally(() => {
                            recovering = false;
                        });

                } else {

                    recovering = false;

                }

            } else {

                recovering = false;

            }

        }, 1500);

    });
}

// ========================================
// 10. 初始化
// ========================================

function initialize() {

    scanVideos();

    createPiPButton();

}

// ========================================
// 11. 页面动态监听
// ========================================

let initScheduled = false;

const observer = new MutationObserver(mutations => {

    let needInit = false;
    let needClean = false;

    mutations.forEach(mutation => {

        mutation.addedNodes.forEach(node => {

            if (node.nodeType !== 1) return;

            needClean = true;

            if (
                node.tagName === "VIDEO" ||
                (node.querySelector &&
                 node.querySelector("video"))
            ) {
                needInit = true;
            }

        });

    });

    if (needClean) {
        scheduleAdClean();
    }

    if (needInit && !initScheduled) {

        initScheduled = true;

        requestAnimationFrame(() => {

            initScheduled = false;
            initialize();

        });

    }

});

observer.observe(document.documentElement, {
    childList: true,
    subtree: true
});

// ========================================
// 12. 启动
// ========================================

initialize();

})();
</script>
`;

// ========================================
// 第三部分：注入脚本
// ========================================

let body = doc.documentElement.outerHTML;

if (/<\/body>/i.test(body)) {

    body = body.replace(
        /<\/body>/i,
        injectedScript + "</body>"
    );

} else if (/<\/html>/i.test(body)) {

    body = body.replace(
        /<\/html>/i,
        injectedScript + "</html>"
    );

} else {

    body += injectedScript;

}

// ========================================
// 第四部分：输出
// ========================================

$done({
    body: "<!DOCTYPE html>" + body
});
