// ========================================
// MissAV - Quantumult X
// Script Response Body
// Converted from original middleware
// ========================================

const html = $response.body;

if (!html) {
    $done({});
    return;
}

// ==========================
// 检查 HTML 响应
// ==========================

const headers = $response.headers || {};

const contentType =
    headers["Content-Type"] ||
    headers["content-type"] ||
    "";

if (
    contentType &&
    !contentType.includes("text/html")
) {
    $done({});
    return;
}

// ==========================
// 解析 HTML
// ==========================

const parser = new DOMParser();

const doc = parser.parseFromString(
    html,
    "text/html"
);

// ==========================
// 第一部分：删除广告脚本
// ==========================

doc.querySelectorAll("script").forEach(el => {

    const src = el.src || "";
    const text = el.textContent || "";

    if (
        src.includes("tsyndicate.com") ||
        text.includes("TSOutstreamVideo") ||
        text.includes("htmlAds") ||
        src.includes("upload.mrst.ccwu.cc")
    ) {
        el.remove();
    }

});

// ==========================
// 第二部分：注入原版 CSS
// ==========================

const style = doc.createElement("style");

style.textContent = `
.lg\\:block,
.lg\\:hidden,
a[href*="//bit.ly/"],
div[x-init*="#genki-counter'"] {
    display: none !important;
}

div:has(a[href*="go.myavlive.com"]) {
    display: none !important;
}

[x-show$="video_details"] > div > ul {
    display: none !important;
}

div[style*="width: 300px; height: 250px;"] {
    display: none !important;
}

.relative > div[x-init*="campaignId=under_player"] {
    display: none !important;
}

div[x-show^="recommendItems"] ~ div[class]:has(>div>div.mx-auto>div.flex>a[rel^=sponsored]) {
    display: none !important;
}

div > a[href^="https://missav"][href$="/vip"] {
    display: none !important;
}

div > a[href*="myavlive.com"] {
    display: none !important;
}

div.space-y-6.mb-6 {
    display: none !important;
}

.order-first > div.bg-primary.py-3 {
    display: none !important;
}

#b-a-b {
    display: none !important;
}
`;

(doc.head || doc.documentElement).appendChild(style);

// ==========================
// 第三部分：注入原版播放器处理逻辑
// ==========================

const script = doc.createElement("script");

script.textContent = `
"use strict";

(() => {

    document.addEventListener("ready", () => {

        // 阻止广告弹窗
        window.open = () => {};

        // 页面失去焦点时阻止播放器暂停
        if (window.player?.pause) {

            const originalPause = window.player.pause;

            window.player.pause = function(...args) {

                if (document.hasFocus()) {
                    return originalPause.apply(this, args);
                }

            };

        }

    });

})();
`;

(doc.head || doc.documentElement).appendChild(script);

// ==========================
// 第四部分：返回修改后的网页
// ==========================

$done({
    body: "<!DOCTYPE HTML>" + doc.documentElement.outerHTML
});
