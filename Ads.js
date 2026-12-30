const html = $response.body;

if (!html) {
    $done({});
    return;
}

const injection = `
<script>
(function () {
    'use strict';

    if (window.__MISSAV_QX_LOADED__) return;
    window.__MISSAV_QX_LOADED__ = true;

    const adSelectors = [
        'ul.mb-4.list-none.text-nord14.grid.grid-cols-2.gap-2',
        'div.relative.ml-4',
        'div.root--ujvuu',
        'div.under_player',
        'div.space-y-5.mb-5',
        'div[class^="rootContent--"]',
        'div[class^="fixed right-2 bottom-2"]',
        'div[class^="space-y-6 mb-6"]',
        'div.space-y-2.mb-4.ml-4.list-disc.text-nord14',
        'div[id*="ads"]',
        'div[id*="banner"]',
        'div[class*="ads"]',
        'div[class*="banner"]',
        '.ad-container',
        '#ad-container'
    ];

    function blockAds() {
        adSelectors.forEach(selector => {
            document.querySelectorAll(selector).forEach(el => el.remove());
        });

        document.querySelectorAll('iframe').forEach(el => el.remove());

        document.querySelectorAll('script').forEach(script => {
            const src = script.src || '';
            const content = script.textContent || '';

            if (
                /app\\.1aad5686\\.js|inpage\\.push\\.js|hartattenuate\\.com|ads|pop|banner/i.test(src) ||
                /htmlAds|popAds|bannerAds|adsConfig/.test(content)
            ) {
                script.remove();
            }
        });
    }

    function hideGenres() {
        document.querySelectorAll(
            '.absolute.bottom-1.left-1.rounded-lg.px-2.py-1.text-xs.text-nord5.bg-blue-800.bg-opacity-75'
        ).forEach(el => {
            el.style.display = 'none';
        });
    }

    // 清理影院模式按钮及相关控件
    function removeTheaterMode() {
        document.querySelectorAll(
            'button, a, [role="button"], [title], [aria-label]'
        ).forEach(el => {
            const text = [
                el.textContent || '',
                el.getAttribute('title') || '',
                el.getAttribute('aria-label') || ''
            ].join(' ').trim();

            if (
                /影院模式|退出影院模式|关闭影院模式|theater.?mode/i.test(text)
            ) {
                el.remove();
            }
        });

        document.querySelectorAll(
            '[class*="theater"], [id*="theater"], [class*="cinema"], [id*="cinema"]'
        ).forEach(el => {
            el.remove();
        });
    }

    function setHighestQuality() {
        const player = window.player;
        if (!player?.config?.quality?.options?.length) return;

        const maxQuality = Math.max(...player.config.quality.options);

        player.quality = maxQuality;
        player.config.quality.default = maxQuality;
        player.config.quality.selected = maxQuality;
    }

    function preventFocusPause() {
        document.addEventListener('visibilitychange', () => {
            const player = window.player;

            if (document.hidden && player?.playing) {
                player.play().catch(() => {});
            }
        });
    }

    const originalCreateElement = document.createElement.bind(document);

    document.createElement = function(tagName, options) {
        const element = originalCreateElement(tagName, options);

        if (String(tagName).toLowerCase() === 'script') {
            const originalSetAttribute = element.setAttribute.bind(element);

            element.setAttribute = function(name, value) {
                if (
                    String(name).toLowerCase() === 'src' &&
                    /htmlAds|popAds|bannerAds|adsConfig/i.test(String(value))
                ) return;

                return originalSetAttribute(name, value);
            };
        }

        return element;
    };

    function init() {
        document.body.style.backgroundColor = 'black';

        blockAds();
        hideGenres();
        removeTheaterMode();
        preventFocusPause();

        const timer = setInterval(() => {
            if (window.player) {
                setHighestQuality();
                clearInterval(timer);
            }
        }, 300);

        const observer = new MutationObserver(() => {
            blockAds();
            hideGenres();
            removeTheaterMode();
        });

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }

})();
</script>
`;

const result = html.replace(
    /<head([^>]*)>/i,
    match => match + injection
);

$done({ body: result });
