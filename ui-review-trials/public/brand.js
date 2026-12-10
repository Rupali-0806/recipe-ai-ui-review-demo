const PRIMARY = "#6C5CF5"; // ← The app's primary colour (purple). Change this one line and the whole app follows.
const PAGE = "#F6F7FB";    // ← The page background behind everything (light mode): white. Cards stay pure white on it.
// The Middle look (Grades 7–8) has its own pair: mustard on a cream page. Change these two to restyle just that look.
const MIDDLE_PRIMARY = "#E1A31C";
const MIDDLE_PAGE = "#FFF5D6";

/* Everything else is worked out from the primary, so the shades always belong together and text stays readable:
     --brand        the colour itself (buttons, active tabs, highlights)
     --brand-lip    a darker edge under chunky buttons
     --brand-soft   a pale tint for backgrounds and highlights
     --brand-ink    a deep shade for text and icons on light surfaces (at least 5.5:1 on white)
     --brand-on     text on the colour itself (white if that reads well, otherwise a very dark shade)
     --brand-d, --brand-d-lip, --brand-d-soft, --brand-d-ink, --brand-d-on   the same set for dark mode
     --page         the page background (from PAGE), used by every look in light mode, the staff portals and public pages
     --brand-pair   a partner colour opposite the primary on the colour wheel, for a second data series in charts
   Each variable is an "R G B" triplet, so CSS uses it as rgb(var(--brand)) or rgb(var(--brand) / 0.2), and the
   theme tokens (--k-primary, --rai-btn, the lesson skins) point at these. They are written as a stylesheet: the
   default set on :root, and the Middle set on :root[data-ui="middle"] (the app) and :root[data-look="middle"] (the
   lesson frames), so switching look switches colours with no script. Code that needs real colour strings (charts,
   3D) reads window.BRAND (default) and window.BRAND_MIDDLE, through src/theme/brand.ts. Loaded first by index.html
   and by every lesson / AI Explorer page. */
(function () {
  var hex = function (h) { h = h.replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  var mix = function (a, b, k) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }); };
  var lum = function (c) { var s = c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2]; };
  var contrast = function (a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  var W = [255, 255, 255], K = [0, 0, 0], NIGHT = [20, 20, 40];
  var deepen = function (c, bg, min) { var k = 0, o = c; while (contrast(o, bg) < min && k < 1) { k += 0.04; o = mix(c, bg === W ? K : W, k); } return o; };
  var onColour = function (c) { return contrast(c, W) >= 4.5 ? W : mix(c, K, 0.82); };
  // A partner colour well round the wheel (150°: purple gets amber, mustard gets blue), so two data series never look alike.
  var opposite = function (c) {
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, l = (mx + mn) / 2, dd = mx - mn;
    var sat = dd === 0 ? 0 : dd / (1 - Math.abs(2 * l - 1));
    if (dd) h = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
    h = ((h * 60 + 150) % 360 + 360) % 360; sat = Math.max(0.55, Math.min(0.8, sat)); l = 0.52;
    var C = (1 - Math.abs(2 * l - 1)) * sat, X = C * (1 - Math.abs((h / 60) % 2 - 1)), m = l - C / 2;
    var q = h < 60 ? [C, X, 0] : h < 120 ? [X, C, 0] : h < 180 ? [0, C, X] : h < 240 ? [0, X, C] : h < 300 ? [X, 0, C] : [C, 0, X];
    return q.map(function (v) { return Math.round((v + m) * 255); });
  };

  var toHex = function (c) { return "#" + c.map(function (v) { return v.toString(16).padStart(2, "0"); }).join(""); };
  var build = function (primary, page) {
    var p = hex(primary);
    var d = lum(p) < 0.25 ? mix(p, W, 0.3) : mix(p, W, 0.18); // dark mode: a little brighter so it glows on night surfaces
    return {
      "brand": p, "brand-lip": mix(p, K, 0.22), "brand-soft": mix(p, W, 0.86), "brand-ink": deepen(p, W, 5.5), "brand-on": onColour(p),
      "brand-d": d, "brand-d-lip": mix(p, K, 0.1), "brand-d-soft": mix(p, NIGHT, 0.72), "brand-d-ink": deepen(mix(p, W, 0.35), NIGHT, 7), "brand-d-on": onColour(d),
      "brand-pair": opposite(p),
      "page": hex(page),
    };
  };
  var css = function (set) { return Object.keys(set).map(function (k) { return "--" + k + ":" + set[k].join(" ") + ";"; }).join(""); };
  var named = function (set) { var o = {}; Object.keys(set).forEach(function (k) { o[k.replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); })] = toHex(set[k]); }); return o; };
  var base = build(PRIMARY, PAGE), middle = build(MIDDLE_PRIMARY, MIDDLE_PAGE);
  var style = document.createElement("style");
  style.id = "brand-colours";
  style.textContent = ":root{" + css(base) + "}:root[data-ui=\"middle\"],:root[data-look=\"middle\"]{" + css(middle) + "}";
  (document.head || document.documentElement).appendChild(style);
  window.BRAND = named(base); // e.g. BRAND.brand, BRAND.brandLip, BRAND.brandInk, BRAND.brandD …
  window.BRAND_MIDDLE = named(middle);
})();
