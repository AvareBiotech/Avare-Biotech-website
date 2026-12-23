/* Where a visitor came from. Loaded on every page with a form.
   avSourceQuery() adds the answer to a form request, avLeadSent() reports a sent form to Google Analytics.
   The last known source wins; a direct visit never overwrites it. Kept for 90 days in the visitor's browser. */
(function () {
  var KEY = 'av_source', DAYS = 90, FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var SEARCH = /(^|\.)(google|bing|yahoo|duckduckgo|yandex|baidu|ecosia)\./, AI = /(^|\.)(chatgpt\.com|chat\.openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/;
  var memory = null;
  function cut(v) { return String(v || '').slice(0, 150); }
  function read() { try { var s = JSON.parse(localStorage.getItem(KEY)); return s && Date.now() - s.at < DAYS * 864e5 ? s : memory; } catch (e) { return memory; } }
  function detect() {
    var q = new URLSearchParams(location.search), s = {}, found = false;
    FIELDS.forEach(function (f) { var v = q.get(f); if (v) { s[f] = cut(v); found = true; } });
    var host = ''; try { host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
    if (host === location.hostname.replace(/^www\./, '') || /(^|\.)avareit\.com$/.test(host)) host = '';
    if (!s.utm_source) {
      if (q.get('gclid')) { s.utm_source = 'google'; s.utm_medium = s.utm_medium || 'cpc'; found = true; }
      else if (host) { s.utm_source = SEARCH.test(host) && !AI.test(host) ? host.match(SEARCH)[2] : host; s.utm_medium = s.utm_medium || (AI.test(host) ? 'ai' : SEARCH.test(host) ? 'organic' : 'referral'); found = true; }
    }
    s.referrer = host; s.landing = cut(location.pathname); s.at = Date.now();
    return found ? s : null;
  }
  var fresh = detect();
  var current = fresh || read() || { utm_source: 'direct', utm_medium: 'none', referrer: '', landing: cut(location.pathname), at: Date.now() };
  memory = current;
  if (fresh || !read() || read() === memory) { try { localStorage.setItem(KEY, JSON.stringify(current)); } catch (e) {} }

  window.avSource = function () {
    var s = read() || current, out = {};
    FIELDS.forEach(function (f) { if (s[f]) out[f] = s[f]; });
    if (s.referrer) out.referrer = s.referrer;
    out.landing = s.landing; out.page = cut(location.pathname);
    return out;
  };
  window.avSourceQuery = function () {
    var s = window.avSource();
    return Object.keys(s).map(function (k) { return '&' + k + '=' + encodeURIComponent(s[k]); }).join('');
  };
  window.avLeadSent = function (form) {
    if (typeof window.gtag !== 'function') return;
    window.gtag('event', 'generate_lead', { form_id: form, page_path: location.pathname });
  };
})();
