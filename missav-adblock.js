// Built at: 2026/12/9 18:59:57  (adapted for Quantumult X + stronger background play)

var x = r => async (e, t) => {
  let s = o => async () => {
    let n = o === r.length ? t : r[o];
    if (n) return await n(e, s(o + 1));
  };
  return s(0)();
};

function h(r) {
  return r instanceof Uint8Array;
}

function R(r) {
  return typeof r != "object" || r === null
    ? String(r)
    : r instanceof Error
    ? `${r.toString()} ${JSON.stringify({ stack: r.stack })}`
    : Array.isArray(r)
    ? JSON.stringify(r)
    : typeof r.toString == "function" && r.toString !== Object.prototype.toString
    ? r.toString()
    : JSON.stringify(r);
}

var w = (n => (
  (n[(n.DEBUG = 1)] = "DEBUG"),
  (n[(n.INFO = 2)] = "INFO"),
  (n[(n.WARN = 3)] = "WARN"),
  (n[(n.ERROR = 4)] = "ERROR"),
  (n[(n.OFF = 5)] = "OFF"),
  n
))(w || {});

var p = class {
  static level = 4;
  static setLevel(e) {
    this.level = Number(e) || w[e.toUpperCase()] || 4;
  }
  static log(...e) {
    console.log(e.map(t => R(t)).join(" "));
  }
  static debug(...e) {
    this.level > 1 || this.log("[DEBUG]", ...e);
  }
  static info(...e) {
    this.level > 2 || this.log("[INFO]", ...e);
  }
  static warn(...e) {
    this.level > 3 || this.log("[WARN]", ...e);
  }
  static error(...e) {
    this.level > 4 || this.log("[ERROR]", ...e);
  }
};

var f = class extends Error {
  constructor(t, s = `Process exited with code ${t}`) {
    super(s);
    this.code = t;
  }
  code;
  name = "Exit";
  toString() {
    return `[${this.name}] ${this.message}`;
  }
};

var m = class extends Error {
  name = "Abort";
};

var l = class {
  static createInstance() {
    if (typeof $loon !== "undefined") return new b;
    if (typeof $task !== "undefined") return new QX;   // Quantumult X
    return new y;
  }
  request;
  response;
  state = {};
  argument = {};
  #e;
  get url() {
    return this.#e || (this.#e = new URL(this.request.url)), this.#e;
  }
  get path() {
    return this.url.pathname;
  }
  get method() {
    return this.request.method;
  }
  constructor() {
    this.request = this.createRequest(typeof $request !== "undefined" ? $request : null);
    this.response = this.createResponse(typeof $response !== "undefined" ? $response : null);
  }
  getJSON(e) {
    let t = this.getVal(e);
    return t ? JSON.parse(t) : null;
  }
  setJSON(e, t) {
    this.setVal(e, JSON.stringify(t));
  }
  exit() {
    $done({});
  }
  onerror(e) {
    if (e instanceof m) {
      this.state.type = "abort";
      return;
    }
    if (((this.state.type = "exit"), e instanceof f)) {
      e.code !== 0 && p.error(e.toString());
      return;
    }
    p.error(e, this.toString());
  }
  end() {
    let e = this.state.type;
    e === "response"
      ? this.done(this.response)
      : e === "fakeResponse"
      ? this.done({ response: this.response })
      : e === "request"
      ? this.done(this.request)
      : e === "abort"
      ? this.abort()
      : this.exit();
  }
  toString() {
    let { method: e, url: t } = this.request,
      { status: s, body: o } = this.response;
    return JSON.stringify({ method: e, url: t, status: s, body: o });
  }
};

// ========== Surge ==========
var y = class extends l {
  createRequest(e) {
    return Object.create(e, {
      bodyBytes: {
        get() {
          return this.body;
        },
        set(t) {
          this.body = t;
        }
      }
    });
  }
  createResponse(e) {
    return Object.create(e, {
      bodyBytes: {
        get() {
          return this.body;
        },
        set(t) {
          this.body = t;
        }
      }
    });
  }
  setupArgument(e) {
    if ((Object.assign(this.argument, e), typeof $argument == "string"))
      try {
        Object.assign(this.argument, JSON.parse($argument));
      } catch (t) {
        p.log(t);
      }
  }
  getVal(e) {
    return $persistentStore.read(e);
  }
  setVal(e, t) {
    $persistentStore.write(t, e);
  }
  fetch(e) {
    let { method: t, body: s, timeout: o = 5, ...n } = e;
    return new Promise((i, a) => {
      $httpClient[t.toLowerCase()](
        { ...n, body: s, "binary-mode": h(s), timeout: o },
        (u, c, d) => {
          if (u) return a(u);
          i(this.createResponse({ ...c, body: d }));
        }
      );
    });
  }
  notify(e = "", t = "", s = "", o = {}) {
    let { openUrl: n, clipboard: i, mediaUrl: a, dismiss: u, sound: c = !0 } = o,
      d = { url: n, text: i, "media-url": a, "auto-dismiss": u, sound: c };
    n ? (d.action = "open-url") : i && (d.action = "clipboard"),
      $notification.post(e, t, s, d);
  }
  done(e) {
    $done({ ...e });
  }
  abort() {
    $done({ abort: !0 });
  }
};

// ========== Loon ==========
var b = class extends y {
  createResponse(e) {
    return Object.create(e, {
      bodyBytes: {
        get() {
          return this.body;
        },
        set(t) {
          this.body = t;
        }
      },
      trailers: {
        get() {
          return this.h2_trailers;
        },
        set(t) {
          this.h2_trailers = t;
        }
      }
    });
  }
  setupArgument(e) {
    super.setupArgument(e),
      typeof $argument == "object" && Object.assign(this.argument, $argument);
  }
  fetch(e) {
    return (
      (e.timeout = (e.timeout ?? 5) * 1e3),
      (e.alpn = "h2"),
      e.policy && (e.node = e.policy),
      super.fetch(e)
    );
  }
  notify(e = "", t = "", s = "", o = {}) {
    let { openUrl: n, mediaUrl: i, clipboard: a, delay: u } = o,
      c = { openUrl: n, mediaUrl: i, clipboard: a };
    $notification.post(e, t, s, c, u);
  }
  abort() {
    $done();
  }
};

// ========== Quantumult X ==========
var QX = class extends l {
  createRequest(e) {
    return Object.create(e || {}, {
      bodyBytes: {
        get() {
          return this.body;
        },
        set(t) {
          this.body = t;
        }
      }
    });
  }
  createResponse(e) {
    let resp = Object.create(e || {}, {
      bodyBytes: {
        get() {
          return this.body;
        },
        set(t) {
          this.body = t;
        }
      },
      status: {
        get() {
          return this.statusCode;
        },
        set(t) {
          this.statusCode = t;
        }
      }
    });
    if (e && e.statusCode !== undefined && e.status === undefined) {
      resp.status = e.statusCode;
    }
    return resp;
  }
  setupArgument(e) {
    Object.assign(this.argument, e);
    if (typeof $argument === "string") {
      try {
        Object.assign(this.argument, JSON.parse($argument));
      } catch (t) {
        p.log(t);
      }
    }
  }
  getVal(e) {
    return $persistentStore.read(e);
  }
  setVal(e, t) {
    $persistentStore.write(t, e);
  }
  fetch(e) {
    let { method: t = "GET", body: s, timeout: o = 5, headers, url, ...n } = e;
    return new Promise((i, a) => {
      let req = {
        url: url || (this.request && this.request.url),
        method: t,
        headers: headers || {},
        body: s,
        timeout: o
      };
      $task.fetch(req).then(
        resp => {
          i(
            this.createResponse({
              statusCode: resp.statusCode,
              status: resp.statusCode,
              headers: resp.headers,
              body: resp.body
            })
          );
        },
        err => a(err)
      );
    });
  }
  notify(e = "", t = "", s = "", o = {}) {
    let { openUrl: n, mediaUrl: i } = o;
    let opts = {};
    if (n) opts["open-url"] = n;
    if (i) opts["media-url"] = i;
    $notify(e, t, s, opts);
  }
  done(e) {
    if (!e) {
      $done({});
      return;
    }
    if (e.body !== undefined || e.status !== undefined || e.statusCode !== undefined) {
      $done({
        body: e.body,
        headers: e.headers,
        status: e.status || e.statusCode
      });
    } else {
      $done(e);
    }
  }
  abort() {
    $done({});
  }
};

// ========== Middleware 框架 ==========
var g = class {
  middleware = [];
  use(e) {
    return this.middleware.push(e), this;
  }
  run() {
    let e = l.createInstance();
    x(this.middleware)(e)
      .catch(t => e.onerror(t))
      .finally(() => e.end());
  }
};

var S = (r, e) =>
  e().then(() => {
    r.state.type = "response";
  });

var O = async (r, e) => {
  r.state.message = new DOMParser().parseFromString(r.response.body, "text/html");
  await e();
  r.response.body = `<!DOCTYPE HTML>${r.state.message.documentElement.outerHTML}`;
};

var A = (r, e) => {
  if (
    !(
      r.response.headers["content-type"] ||
      r.response.headers["Content-Type"] ||
      ""
    ).includes("text/html")
  )
    throw new Error("Content-Type must be text/html");
  return e();
};

var H = (r, e) => {
  let { message: t, nodeFilters: s, injectScript: o, injectStyle: n } = r.state;
  if (s && s.forEach(({ selector: i, predicate: a }) => {
    M(j(t, i).filter(a));
  }), o) {
    let i = t.createElement("script");
    i.textContent = o;
    v(t.head, i);
  }
  if (n) {
    let i = t.createElement("style");
    i.textContent = n;
    v(t.head, i);
  }
  return e();
};

function j(r, e) {
  return Array.from(r.querySelectorAll(e));
}
function v(r, ...e) {
  return e.map(t => r.appendChild(t));
}
function M(r) {
  return r.map(e => e.parentElement?.removeChild(e));
}

// ========== 广告过滤 + 强化失焦播放保护 ==========
var $ = (r, e) => {
  let t = r.state;

  // 更强硬的失焦播放保护
  t.injectScript = `"use strict";(()=>{
  // 禁用弹窗
  window.open = () => null;

  const forcePlay = () => {
    try {
      // 覆盖自定义 player
      if (window.player && typeof window.player.pause === "function") {
        const original = window.player.pause;
        window.player.pause = function (...args) {
          if (document.hasFocus() && document.visibilityState === "visible") {
            return original.apply(this, args);
          }
          // 失焦时直接忽略 pause
        };
      }

      // 覆盖原生 video 元素（更稳）
      if (window.HTMLVideoElement) {
        const proto = HTMLVideoElement.prototype;
        if (!proto.__forceBgPlay) {
          const originalPause = proto.pause;
          proto.pause = function (...args) {
            if (document.hasFocus() && document.visibilityState === "visible") {
              return originalPause.apply(this, args);
            }
          };
          proto.__forceBgPlay = true;
        }
      }
    } catch (e) {}
  };

  // 立即执行一次
  forcePlay();

  // 定时反复覆盖（防止站点重新创建 player）
  const timer = setInterval(forcePlay, 800);

  // 页面真正可见时再强制播一次
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      forcePlay();
      // 尝试把当前视频拉回来
      document.querySelectorAll("video").forEach(v => {
        if (v.paused) {
          v.play().catch(() => {});
        }
      });
      if (window.player && typeof window.player.play === "function") {
        try { window.player.play(); } catch (e) {}
      }
    }
  });

  // 失焦时也尽量保持播放
  window.addEventListener("blur", () => {
    setTimeout(() => {
      document.querySelectorAll("video").forEach(v => {
        if (v.paused) v.play().catch(() => {});
      });
    }, 100);
  });

  // 页面卸载时清理
  window.addEventListener("beforeunload", () => clearInterval(timer));
})();`;

  // 广告样式过滤（保持原样）
  t.injectStyle =
    `.lg\\:block,.lg\\:hidden,a[href*="//bit.ly/"],div[x-init*="#genki-counter'"]{display:none!important}div:has(a[href*="go.myavlive.com"]){display:none!important}[x-show$="video_details'"]>div>ul{display:none!important}div[style*="width: 300px; height: 250px;"]{display:none!important}.relative>div[x-init*="campaignId=under_player"]{display:none!important}div[x-show^=recommendItems]~div[class]:has(>div>div.mx-auto>div.flex>a[rel^=sponsored]){display:none!important}div>a[href^="https://missav"][href$="/vip"]{display:none!important}div>a[href*="myavlive.com"]{display:none!important}div.space-y-6.mb-6{display:none!important}.order-first>div.bg-primary.py-3{display:none!important}#b-a-b{display:none!important}\n`;

  // 广告脚本过滤（保持原样）
  t.nodeFilters = [
    {
      selector: "script",
      predicate: s => {
        let o = s.src || "",
          n = s.textContent || "";
        return (
          o.includes("tsyndicate.com") ||
          n.includes("TSOutstreamVideo") ||
          n.includes("htmlAds") ||
          n.includes("upload.mrst.ccwu.cc")
        );
      }
    }
  ];
  return e();
};

// 启动
new g().use(S).use(A).use(O).use($).use(H).run();
