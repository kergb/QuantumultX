// =====================================
// MissAV 温和广告拦截
// =====================================

(function () {

    // 1. 拦截明确的广告域名
    const blockedDomains = [
        'tsyndicate.com',
        'theporndude.com',
        'myavlive',
        'mycomic'
    ];

    function isAdURL(url) {
        if (!url) return false;

        try {
            const hostname = new URL(url, location.href).hostname;

            return blockedDomains.some(function (domain) {
                return hostname === domain ||
                       hostname.endsWith('.' + domain);
            }) || /bit\.ly/i.test(url);

        } catch (e) {
            return false;
        }
    }

    // 2. 拦截广告新窗口
    const originalOpen = window.open;

    window.open = function (url, target, features) {

        if (isAdURL(url)) {
            return null;
        }

        return originalOpen.call(this, url, target, features);

    };

    // 3. 拦截播放器区域内的可疑广告链接
    document.addEventListener('click', function (event) {

        const link = event.target.closest('a[href]');

        if (!link) return;

        if (!isAdURL(link.href)) return;

        event.preventDefault();
        event.stopPropagation();

    }, true);

    // 4. 删除广告链接及其明确的广告容器
    function cleanAds() {

        document.querySelectorAll('a[href]').forEach(function (link) {

            if (!isAdURL(link.href)) return;

            const container = link.closest(
                '.under_player, .space-y-5, [class*="advert"]'
            );

            if (container) {
                container.remove();
            } else {
                link.remove();
            }

        });

        document.querySelectorAll(
            "script[src*='tsyndicate.com']"
        ).forEach(function (script) {
            script.remove();
        });

    }

    cleanAds();

    let timer = null;

    new MutationObserver(function () {

        if (timer) return;

        timer = setTimeout(function () {
            timer = null;
            cleanAds();
        }, 500);

    }).observe(document.documentElement, {
        childList: true,
        subtree: true
    });

})();
