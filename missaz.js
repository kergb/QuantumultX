// ========================================
// MissAV - Quantumult X
// 最小改动转换版
// 暂不加入 PiP
// ========================================

const html = $response.body;

if (!html) {
    $done({});
    return;
}

// ==========================
// 第一部分：保护 Cloudflare 验证页面
// ==========================

if (
    /cf-chl-|__cf_chl_|challenge-platform|cf-turnstile/i.test(html)
) {
    $done({});
    return;
}

// ==========================
// 第二部分：删除指定广告脚本
// ==========================

let body = html;

body = body.replace(
    /<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,
    function(match) {

        const srcMatch = match.match(
            /\bsrc\s*=\s*["']([^"']+)["']/i
        );

        const src = srcMatch ? srcMatch[1] : "";
        const content = match;

        if (
            src.includes("tsyndicate.com") ||
            content.includes("TSOutstreamVideo") ||
            content.includes("htmlAds") ||
            src.includes("upload.mrst.ccwu.cc")
        ) {
            return "";
        }

        return match;
    }
);

// ==========================
// 第三部分：原版广告过滤 CSS
// ==========================

const css = String.raw`
.lg\:block,
.lg\:hidden,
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

// ==========================
// 第四部分：原版播放器暂停处理
// ==========================

const js = String.raw`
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

// ==========================
// 第五部分：注入 CSS 和 JS
// ==========================

const styleTag = "<style>" + css + "</style>";
const scriptTag = "<script>" + js + "</script>";

if (/<\/head\s*>/i.test(body)) {

    body = body.replace(
        /<\/head\s*>/i,
        styleTag + scriptTag + "</head>"
    );

} else if (/<body\b/i.test(body)) {

    body = body.replace(
        /<body\b/i,
        styleTag + scriptTag + "<body"
    );

} else {

    // 找不到标准 HTML 结构时不强行重构
    $done({});
    return;
}

// ==========================
// 第六部分：返回
// ==========================

$done({
    body: body
});
