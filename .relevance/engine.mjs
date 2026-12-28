// shared/types.ts
var ENGINE_VERSION = "1.7.0";

// engine/build.ts
import { copyFileSync as copyFileSync2, existsSync as existsSync3, mkdirSync as mkdirSync4, readdirSync, readFileSync as readFileSync3, renameSync, rmSync as rmSync2, statSync, writeFileSync as writeFileSync2 } from "node:fs";
import { createHash as createHash2 } from "node:crypto";
import { deflateSync } from "node:zlib";
import { join as join2, resolve } from "node:path";

// shared/lists.ts
var BUILTIN_SOURCES = [
  { id: "morphe", tool: "morphe", name: "Morphe", url: "https://github.com/MorpheApp/morphe-patches", builtin: !0 },
  { id: "revanced", tool: "revanced", name: "ReVanced", url: "https://gitlab.com/ReVanced/revanced-patches", builtin: !0 },
  { id: "lsposed", tool: "lspatch", name: "LSPosed modules", url: "https://modules.lsposed.org", builtin: !0 },
  { id: "piko", tool: "morphe", name: "Piko", url: "https://github.com/crimera/piko", builtin: !0, about: "X and Instagram" },
  { id: "rvx", tool: "morphe", name: "RVX", url: "https://github.com/anddea/revanced-patches", builtin: !0, about: "YouTube and YouTube Music" },
  { id: "patcheddit", tool: "morphe", name: "Patcheddit", url: "https://github.com/wchill/patcheddit", builtin: !0, about: "Sync, rif and other Reddit apps" },
  { id: "hushfacebook", tool: "morphe", name: "Hushfacebook", url: "https://github.com/SysAdminDoc/hushfacebook", builtin: !0, about: "Facebook" },
  { id: "hushmessenger", tool: "morphe", name: "Hushmessenger", url: "https://github.com/SysAdminDoc/hushmessenger", builtin: !0, about: "Messenger" },
  { id: "hushfeed", tool: "morphe", name: "Hushfeed", url: "https://github.com/SysAdminDoc/hushfeed", builtin: !0, about: "TikTok" },
  { id: "hushtelegram", tool: "morphe", name: "HushTelegram", url: "https://github.com/SysAdminDoc/hushtelegram", builtin: !0, about: "Telegram" },
  { id: "gboard", tool: "morphe", name: "Gboard patches", url: "https://github.com/jasonwu1994/gboard-patches", builtin: !0, about: "Gboard" },
  { id: "google-photos", tool: "morphe", name: "Google Photos patches", url: "https://github.com/akash-sriram/morphe-google-photos", builtin: !0, about: "Google Photos" },
  { id: "bearinmindcat", tool: "morphe", name: "BearInMindCat", url: "https://github.com/BearInMindCat/morphe-patches", builtin: !0, about: "Google Maps, Waze, Gmail and Samsung apps" }
], mainSource = (tool) => BUILTIN_SOURCES.find((s) => s.tool === tool);
var sourceOf = (all, tool, id) => all.find((s) => s.id === id && s.tool === tool) || mainSource(tool);

// shared/logic.ts
function compareVersions(a, b) {
  let pa = String(a).replace(/^v/i, "").split(/[^0-9a-z]+/i).filter(Boolean), pb = String(b).replace(/^v/i, "").split(/[^0-9a-z]+/i).filter(Boolean), n = Math.max(pa.length, pb.length);
  for (let i = 0;i < n; i++) {
    let x = pa[i], y = pb[i];
    if (x === void 0)
      return -1;
    if (y === void 0)
      return 1;
    let nx = /^\d+$/.test(x), ny = /^\d+$/.test(y);
    if (nx && ny) {
      let d = Number(x) - Number(y);
      if (d !== 0)
        return d;
    } else if (nx !== ny)
      return nx ? 1 : -1;
    else {
      let c = x.localeCompare(y);
      if (c !== 0)
        return c;
    }
  }
  return 0;
}
var sortVersionsDesc = (v) => [...new Set(v)].sort((a, b) => compareVersions(b, a)), MAX_CODE = 2147483647, ABOVE_PLAY = 2100000000;
function nextVersionCode(patched, version, prev, now = Date.now()) {
  let code = patched > ABOVE_PLAY ? ABOVE_PLAY + Math.floor((now - Date.UTC(2026, 0, 1)) / 60000) : patched;
  if (!prev?.versionCode || compareVersions(version, prev.version) < 0)
    return { code, reinstall: !1 };
  if (code <= prev.versionCode && prev.versionCode < MAX_CODE)
    code = prev.versionCode + 1;
  return { code, reinstall: code < prev.versionCode };
}
function wouldDowngrade(st, target, hash, pin) {
  let cur = st.current && (st.current.sourceVersion ?? st.current.version), plain = /^v?\d+(\.\d+)+$/i;
  return Boolean(!pin && cur && target && st.configHash === hash && plain.test(cur) && plain.test(target) && compareVersions(target, cur) < 0);
}
var downgradeText = (name, target, st, tool) => `The newest ${name} that ${tool} supports and the source offers is now ${target}, older than the ${st.current.version} you have. Android doesn't install an older version over a newer one, so your last build stays. Updates resume by themselves once a newer version fits. To move to ${target} now, press Rebuild and uninstall the app before installing it.`;
var attemptKey = (target, available, patchVersion, hash) => [target ?? "", available && target ? available.includes(target) : "", patchVersion ?? "", hash].join("|");
function heldBackText(kind) {
  if (kind === "build-failed")
    return "An update is available but its build is failing. This is the last good build.";
  if (kind === "signature-changed")
    return "An update was held back because it isn't signed by the app's usual developer key. This is the last good build.";
  if (kind === "selection-changed")
    return "An update changed the patch selection, and the owner is reviewing it.";
  if (kind === "check-failed")
    return "The app's source can't be reached at the moment, so updates may be late.";
  return "There is no newer version that the patches support and the app's source offers. This is the last good build.";
}
function bundleTool(url) {
  let path = url.replace(/[?#].*$/, "");
  return /\.mpp$/i.test(path) ? "morphe" : /\.rvp$/i.test(path) ? "revanced" : null;
}
function findPatch(index, name, pkg) {
  if (!index)
    return;
  let same = index.patches.filter((p) => p.name === name);
  if (!same.length)
    same = index.patches.filter((p) => p.name.toLowerCase() === name.toLowerCase());
  return same.find((p) => p.packages?.some((c) => c.packageName === pkg)) || same.find((p) => !p.packages || p.packages.length === 0) || same[0];
}
var RENAMED = {
  "GmsCore support": { to: "MicroG support", note: "It now needs MicroG-RE 8, a separate app: install that on your phone before you update, or the app will not start properly." }
};
function renamedPatch(index, name, pkg) {
  let r = RENAMED[name];
  return r && !findPatch(index, name, pkg) && findPatch(index, r.to, pkg) ? r : null;
}
function missingText(index, missing, pkg) {
  let notes = missing.flatMap((n) => {
    let r = renamedPatch(index, n, pkg);
    return r ? [` "${n}" is now called "${r.to}". ${r.note}`] : [];
  });
  return `Patches you picked are no longer offered by ${index.name} ${index.version}: ${missing.join(", ")}.${notes.join("")}`;
}
function versionsFor(p, pkg) {
  if (!p.packages || p.packages.length === 0)
    return null;
  let mine = p.packages.filter((c) => c.packageName === pkg);
  if (!mine.length)
    return [];
  return mine.every((c) => c.versions?.length) ? [...new Set(mine.flatMap((c) => c.versions))] : null;
}
function pickTarget(index, pkg, selected, available, pin) {
  if (pin)
    return { supported: null, target: pin, reason: `Pinned to ${pin}` };
  let set = null;
  for (let s of selected) {
    let def = findPatch(index, s.name, pkg);
    if (!def)
      continue;
    let v = versionsFor(def, pkg);
    if (v === null)
      continue;
    set = set === null ? [...v] : set.filter((x) => v.includes(x));
  }
  if (set !== null && set.length === 0)
    return { supported: [], target: null, reason: "The selected patches have no app version in common", conflict: !0 };
  if (set === null)
    return { supported: null, target: available?.length ? sortVersionsDesc(available)[0] : null, reason: "Selected patches work with any version — using the latest" };
  let supported = sortVersionsDesc(set);
  if (!available)
    return { supported, target: supported[0], reason: "Newest version supported by all selected patches" };
  let avail = available.map(String), hit = supported.find((v) => avail.includes(v));
  if (!hit)
    return {
      supported,
      target: supported[0],
      reason: `Version ${supported[0]} is supported but the source may not provide it`
    };
  return { supported, target: hit, reason: "Newest version supported by all selected patches" };
}
function needsRebuild(app) {
  if (app.tool !== "none")
    return !0;
  let c = app.customize || {};
  return Boolean(c.name || c.packageName || c.icon);
}
async function configHash(app) {
  let relevant = {
    source: app.source,
    tool: app.tool,
    patchSourceId: app.patchSourceId,
    patches: [...app.patches].sort((a, b) => a.name.localeCompare(b.name)),
    customPatches: app.customPatches.filter((c) => c.enabled),
    customize: app.customize,
    pin: app.pin ?? null
  }, data = (/* @__PURE__ */ new TextEncoder()).encode(stableStringify(relevant)), digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}
function stableStringify(v) {
  if (v === null || typeof v !== "object")
    return JSON.stringify(v ?? null);
  if (Array.isArray(v))
    return `[${v.map(stableStringify).join(",")}]`;
  let o = v;
  return `{${Object.keys(o).filter((k) => o[k] !== void 0).sort().map((k) => `${JSON.stringify(k)}:${stableStringify(o[k])}`).join(",")}}`;
}
function formatBytes(n) {
  if (!n && n !== 0)
    return "—";
  if (n < 1024)
    return `${n} B`;
  if (n < 1048576)
    return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

// shared/apkpure.ts
function decode(b) {
  let out = /* @__PURE__ */ new Map, i = 0, varint = () => {
    let r = 0;
    for (let s = 0;; s += 7) {
      if (i >= b.length)
        throw Error("truncated");
      let x = b[i++];
      if (r += (x & 127) * 2 ** s, x < 128)
        return r;
    }
  };
  while (i < b.length) {
    let tag = varint(), kind = tag & 7, v;
    if (kind === 0)
      v = varint();
    else {
      let n = kind === 2 ? varint() : kind === 1 ? 8 : kind === 5 ? 4 : NaN;
      if (!(i + n <= b.length))
        throw Error("truncated");
      v = b.subarray(i, i + n), i += n;
    }
    let f = Math.floor(tag / 8);
    out.set(f, [...out.get(f) || [], v]);
  }
  return out;
}
var all = (m, f) => (m?.get(f) || []).filter((v) => typeof v !== "number"), sub = (m, f) => all(m, f)[0] ? decode(all(m, f)[0]) : null, text = (m, f) => all(m, f)[0] ? (/* @__PURE__ */ new TextDecoder()).decode(all(m, f)[0]) : "";
function parseListing(bytes, pkg) {
  let out = [];
  for (let raw of all(sub(sub(decode(bytes), 1), 7), 2)) {
    let entry = decode(raw);
    if (text(entry, 1) !== "version_list")
      continue;
    let app = sub(sub(entry, 3), 2), file = sub(app, 24), v = {
      version: text(app, 6),
      versionCode: text(app, 5),
      cert: text(app, 7).toLowerCase(),
      type: text(file, 8),
      url: text(file, 9),
      size: Number(file?.get(4)?.[0] || 0),
      sha1: text(file, 3).toLowerCase(),
      date: text(app, 36),
      name: text(app, 1),
      description: text(app, 10),
      icon: text(sub(sub(app, 27), 1), 1)
    };
    if (text(app, 4) === pkg && v.version && /^https:\/\//.test(v.url) && /^[0-9a-f]{40}$/.test(v.sha1))
      out.push(v);
  }
  return out;
}
var cache = /* @__PURE__ */ new Map;
function apkpureVariants(pkg, get) {
  if (get)
    return fetchVariants(pkg, get);
  let p = cache.get(pkg);
  if (!p)
    p = fetchVariants(pkg, (u, i) => fetch(u, i)), p.catch(() => cache.delete(pkg)), cache.set(pkg, p);
  return p;
}
async function fetchVariants(pkg, get) {
  let url = `https://api.pureapk.com/m/v3/cms/app_version?hl=en-US&package_name=${encodeURIComponent(pkg)}`, headers = { "x-cv": "3172501", "x-sv": "36", "x-abis": "arm64-v8a,armeabi-v7a,armeabi,x86,x86_64", "x-gp": "1" };
  for (let i = 0;; i++) {
    let r = await get(url, { headers });
    if (r.ok) {
      let list = parseListing(new Uint8Array(await r.arrayBuffer()), pkg);
      if (!list.length)
        throw Error(`APKPure lists no versions for ${pkg}`);
      return list;
    }
    if (i >= 2 || r.status < 500 && r.status !== 429)
      throw Error(`APKPure's version list for ${pkg} responded ${r.status}`);
    await new Promise((res) => setTimeout(res, 5000 * (i + 1)));
  }
}
function regularVersions(list) {
  let regular = list.filter((v) => !/-(SECONDARY|EXTENDED)$/.test(v));
  return sortVersionsDesc(regular.length ? regular : list);
}
var apkpureVersions = async (pkg) => regularVersions((await apkpureVariants(pkg)).map((v) => v.version));

// shared/sources.ts
var PKG_RE = /^[a-zA-Z][\w]*(\.[a-zA-Z][\w]*)+$/;
function sourceAutoUpdates(t) {
  return t === "apkpure" || t === "fdroid" || t === "github";
}
function ua(ctx) {
  return { "User-Agent": ctx.userAgent || "Relevance (+https://github.com/oxcl/relevance)" };
}
function decodeHtml(s) {
  return s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ");
}
function parseGithubRepo(url) {
  let m = url.match(/github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
  if (!m)
    return null;
  return { owner: m[1], repo: m[2].replace(/\.git$/, "") };
}
async function gh(ctx, path) {
  let headers = { Accept: "application/vnd.github+json", ...ua(ctx) };
  if (ctx.githubToken)
    headers.Authorization = `Bearer ${ctx.githubToken}`;
  let r = await ctx.fetch(`https://api.github.com${path}`, { headers });
  if (r.status === 404)
    throw Error(`GitHub has nothing at ${path.split("/").slice(2, 4).join("/")}, or it is private`);
  if (r.status === 403 || r.status === 429)
    throw Error("GitHub gets too many questions right now. Try again in a few minutes.");
  if (!r.ok)
    throw Error(`GitHub API ${r.status} for ${path}`);
  return r.json();
}
async function githubReleases(ctx, src) {
  let r = parseGithubRepo(src.url);
  if (!r)
    throw Error("Not a GitHub repository URL");
  let rels = await gh(ctx, `/repos/${r.owner}/${r.repo}/releases?per_page=30`);
  return { repo: r, releases: rels.filter((x) => !x.draft && (src.prerelease || !x.prerelease)) };
}
function pickAsset(rel, pattern) {
  let re = new RegExp(pattern || "\\.apk$", "i");
  return (rel.assets || []).find((a) => re.test(a.name)) || (rel.assets || []).find((a) => /\.apk$/i.test(a.name));
}
var tagVersion = (t) => t.replace(/^[^0-9]*/, "") || t;
async function resolveSource(src, ctx) {
  switch (src.type) {
    case "github": {
      let { repo, releases } = await githubReleases(ctx, src), meta = await gh(ctx, `/repos/${repo.owner}/${repo.repo}`).catch(() => ({})), withApk = releases.filter((r) => pickAsset(r, src.assetPattern)), latest = withApk[0] || releases[0];
      return {
        name: meta.name || repo.repo,
        summary: meta.description || void 0,
        website: meta.homepage || meta.html_url,
        iconUrl: meta.owner?.avatar_url,
        versions: withApk.map((r) => tagVersion(r.tag_name)),
        dates: Object.fromEntries(withApk.map((r) => [tagVersion(r.tag_name), r.published_at])),
        latest: latest ? tagVersion(latest.tag_name) : void 0,
        assets: (latest?.assets || []).map((a) => ({ name: a.name, size: a.size, url: a.browser_download_url })),
        size: latest ? pickAsset(latest, src.assetPattern)?.size : void 0,
        autoUpdates: !0
      };
    }
    case "fdroid": {
      let pkg = fdroidPackage(src.url);
      if (!pkg)
        throw Error("Could not find a package name in the F-Droid URL");
      let api = await (await ctx.fetch(`https://f-droid.org/api/v1/packages/${pkg}`, { headers: ua(ctx) })).json(), html = await (await ctx.fetch(`https://f-droid.org/en/packages/${pkg}/`, { headers: ua(ctx) })).text().catch(() => ""), name = decodeHtml(html.match(/<h3 class="package-name">\s*([^<]+?)\s*<\/h3>/)?.[1] || "") || pkg, summary = decodeHtml(html.match(/<div class="package-summary">\s*([^<]+?)\s*<\/div>/)?.[1] || ""), desc = html.match(/<div class="package-description">([\s\S]*?)<\/div>/)?.[1]?.trim(), icon = html.match(/<img class="package-icon" src="([^"]+)"/)?.[1], shots = [...html.matchAll(/<img class="screenshot"[^>]*src="([^"]+)"/g)].map((m) => new URL(m[1], "https://f-droid.org").href), versions = (api.packages || []).map((p) => p.versionName);
      return {
        packageName: pkg,
        name,
        summary: summary || void 0,
        description: desc,
        iconUrl: icon ? new URL(icon, "https://f-droid.org").href : void 0,
        screenshots: shots,
        website: `https://f-droid.org/packages/${pkg}/`,
        versions,
        latest: (api.packages || []).find((p) => p.versionCode === api.suggestedVersionCode)?.versionName || versions[0],
        autoUpdates: !0
      };
    }
    case "apkpure": {
      let { pkg, page } = apkpurePage(src.url), res = await ctx.fetch(page, { headers: ua(ctx), redirect: "follow" });
      if (!res.ok) {
        let list = await apkpureVariants(pkg, (u, i) => ctx.fetch(u, i)).catch(() => null);
        if (list) {
          let versions = regularVersions([...new Set(list.map((v) => v.version))]), v = list.find((x) => x.version === versions[0]) || list[0];
          return {
            packageName: pkg,
            name: v.name || pkg,
            summary: v.description ? summarize(v.description) : void 0,
            description: v.description || void 0,
            iconUrl: v.icon ? v.icon.replace(/([?&])w=\d+/, "$1w=512") : void 0,
            website: page,
            latest: versions[0],
            versions,
            autoUpdates: !0
          };
        }
        if (!(res.status === 403 && ctx.resolver))
          throw Error(`APKPure responded ${res.status}`);
      }
      let html = res.ok ? await res.text() : "", ld = null;
      for (let m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))
        try {
          let j = JSON.parse(m[1]), flat = (x) => Array.isArray(x) ? x.flatMap(flat) : x && typeof x === "object" ? [x, ...flat(x["@graph"] || [])] : [];
          ld = flat(j).find((x) => [].concat(x["@type"] || []).some((t) => /Application$/.test(t))) || ld;
        } catch {}
      let name = (ld?.name || decodeHtml(html.match(/<h1[^>]*>\s*([^<]+?)\s*</)?.[1] || "") || pkg).trim(), latest = [...html.matchAll(/data-dt-version="([^"]+)"/g)].map((m) => m[1]).find((v) => !/SECONDARY/i.test(v)), esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), icon = html.match(/class="app-icon-img"[^>]*?\ssrc="(https:\/\/image[^"]+)"/)?.[1] || html.match(new RegExp(`alt="${esc} icon"[^>]*?\\ssrc="(https://image[^"]+)"`))?.[1] || html.match(new RegExp(`src="(https://image[^"]+)"[^>]*alt="${esc} icon"`))?.[1] || (typeof ld?.image === "string" && /icon/.test(ld.image) ? ld.image : void 0);
      if (icon)
        icon = decodeHtml(icon).replace(/([?&])w=\d+/, "$1w=512");
      let ldShots = [].concat(ld?.screenshot || []).map((x) => typeof x === "string" ? x : x?.url).filter(Boolean), rawShots = ldShots.length ? ldShots : [...html.matchAll(/(https:\/\/image[^"\s]*?winudf\.com\/v2\/image1\/[^"\s]*?screen[^"\s]*)/g)].map((m) => m[1]), shots = [...new Map(rawShots.map((u) => {
        let url = decodeHtml(u).replace(/([?&])h=\d+/, "$1h=1280");
        return [url.replace(/\?.*$/, ""), url.includes("?") ? url : `${url}?fakeurl=1&type=.jpg`];
      })).values()].slice(0, 8), descHtml = html.match(/<div class="description-content"[^>]*>([\s\S]*?)<\/div>/)?.[1], description = ld?.description || (descHtml ? decodeHtml(descHtml.replace(/<br\s*\/?>/g, `
`).replace(/<[^>]+>/g, "")).trim() : void 0), versions = null;
      try {
        versions = regularVersions([...new Set((await apkpureVariants(pkg, (u, i) => ctx.fetch(u, i))).map((v) => v.version))]);
      } catch {}
      if (!versions?.length)
        try {
          versions = sortVersionsDesc(Object.keys(await apkpureCodes(ctx, src.url)));
        } catch {}
      return {
        packageName: pkg,
        name,
        summary: description ? summarize(String(description)) : void 0,
        description,
        iconUrl: icon,
        screenshots: shots,
        website: page,
        latest: versions?.[0] || latest,
        versions: versions && versions.length ? versions : latest ? [latest] : null,
        autoUpdates: !0
      };
    }
    case "url":
    case "upload": {
      let r = await ctx.fetch(src.url, { method: "HEAD", headers: ua(ctx), redirect: "follow" }).catch(() => null), size = Number(r?.headers.get("content-length") || 0) || void 0;
      return {
        name: decodeURIComponent(new URL(r?.url || src.url).pathname.split("/").pop() || "app.apk").replace(/\.apk$/i, ""),
        versions: src.uploadedVersion ? [src.uploadedVersion] : null,
        latest: src.uploadedVersion,
        size,
        autoUpdates: !1
      };
    }
  }
}
function summarize(text) {
  let first = text.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s/)[0];
  if (first.length <= 80)
    return first;
  let cut = first.slice(0, 79);
  return cut.slice(0, cut.lastIndexOf(" ") > 40 ? cut.lastIndexOf(" ") : 79).replace(/[,;:]$/, "") + "…";
}
function fdroidPackage(url) {
  let m = url.match(/packages\/([^/?#]+)/);
  return m && PKG_RE.test(m[1]) ? m[1] : null;
}
function apkpurePage(url) {
  let parts = new URL(url).pathname.split("/").filter(Boolean).filter((p) => !/^[a-z]{2}(-[a-z]{2})?$/i.test(p) || PKG_RE.test(p)), pkg = parts.find((p) => PKG_RE.test(p));
  if (!pkg)
    throw Error("Could not find a package name in the APKPure URL");
  let idx = parts.indexOf(pkg), slug = parts[idx - 1] || "app";
  return { pkg, page: `https://apkpure.net/${slug}/${pkg}` };
}
function parseApkpureCodes(html, pkg) {
  let out = {}, esc = pkg.replace(/\./g, "\\."), re = new RegExp(`<a\\b[^>]*href="[^"]*/${esc}/download/([^"/?#]+)"[^>]*data-dt-version-code="(\\d+)"`, "g");
  for (let m of html.matchAll(re))
    out[decodeURIComponent(m[1])] = Number(m[2]);
  for (let tag of html.match(/<[^>]*data-dt-versioncode="\d+"[^>]*>/g) || []) {
    let v = tag.match(/data-dt-version="([^"]+)"/)?.[1], c = tag.match(/data-dt-versioncode="(\d+)"/)?.[1], p = tag.match(/data-dt-package(?:-?name)?="([^"]+)"/)?.[1];
    if (v && c && !/SECONDARY/i.test(v) && (!p || p === pkg))
      out[v] ??= Number(c);
  }
  return out;
}
async function apkpureCodes(ctx, url, version) {
  let { pkg, page } = apkpurePage(url), blocked = !1, get = async (u) => {
    for (let i = 0;; i++) {
      let r = await ctx.fetch(u, { headers: ua(ctx), redirect: "follow" });
      if (r.status !== 429 || i >= 2)
        return r;
      await new Promise((res) => setTimeout(res, 2000 * (i + 1)));
    }
  }, direct = async () => {
    let r = await get(`${page}/versions`);
    if (!r.ok)
      throw blocked = !0, Error(`APKPure versions page responded ${r.status}`);
    let codes = parseApkpureCodes(await r.text(), pkg);
    if (version && !codes[version]) {
      let d = await get(`${page}/download/${encodeURIComponent(version)}`);
      if (d.ok) {
        let html = await d.text(), code = html.match(/d\.apkpure\.(?:net|com)\/b\/(?:APK|XAPK)\/[^"'\s]+?versionCode=(\d+)/)?.[1], shown = html.match(/data-dt-version="([^"]+)"/)?.[1];
        if (code && (!shown || shown === version))
          codes[version] = Number(code);
      } else if (d.status !== 404)
        blocked = !0;
    }
    return codes;
  };
  try {
    let codes = await direct();
    if (!version || codes[version] || !blocked || !ctx.resolver)
      return codes;
  } catch (e) {
    if (!blocked || !ctx.resolver)
      throw e;
  }
  let q = new URLSearchParams({ url: page, ...version ? { version } : {} }), r = await ctx.fetch(`${ctx.resolver.replace(/\/$/, "")}/api/apkpure/codes?${q}`), j = await r.json().catch(() => ({}));
  if (!r.ok)
    throw Error(`Couldn't read APKPure versions (${j.error || r.status})`);
  return j.codes || {};
}
async function getDownload(src, version, ctx) {
  switch (src.type) {
    case "github": {
      let { releases } = await githubReleases(ctx, src), rel = version && releases.find((r) => tagVersion(r.tag_name) === version || r.tag_name === version) || releases.find((r) => pickAsset(r, src.assetPattern));
      if (!rel)
        throw Error("No release with an APK found");
      let a = pickAsset(rel, src.assetPattern);
      if (!a)
        throw Error(`Release ${rel.tag_name} has no asset matching ${src.assetPattern || ".apk"}`);
      return { url: a.browser_download_url, version: tagVersion(rel.tag_name), fileName: a.name };
    }
    case "fdroid": {
      let pkg = fdroidPackage(src.url), api = await (await ctx.fetch(`https://f-droid.org/api/v1/packages/${pkg}`, { headers: ua(ctx) })).json(), list = api.packages || [], p = version && list.find((x) => x.versionName === version) || list.find((x) => x.versionCode === api.suggestedVersionCode) || list[0];
      if (!p)
        throw Error("F-Droid has no builds for this package");
      return {
        url: `https://f-droid.org/repo/${pkg}_${p.versionCode}.apk`,
        version: p.versionName,
        versionCode: p.versionCode,
        fileName: `${pkg}_${p.versionCode}.apk`
      };
    }
    case "apkpure": {
      let { pkg } = apkpurePage(src.url), codes = await apkpureCodes(ctx, src.url, version), want = version || sortVersionsDesc(Object.keys(codes))[0];
      if (!want || !codes[want])
        throw Error(`APKPure has no download for ${pkg} ${version ?? "(no versions listed)"}`);
      return { url: `https://d.apkpure.net/b/APK/${pkg}?versionCode=${codes[want]}`, version: want, versionCode: codes[want], fileName: `${pkg}.apk` };
    }
    case "url":
    case "upload":
      return { url: src.url, version: src.uploadedVersion, fileName: "source.apk" };
  }
}

// engine/patches.ts
import { copyFileSync, existsSync as existsSync2, mkdirSync as mkdirSync2, readFileSync as readFileSync2 } from "node:fs";
import { dirname as dirname2 } from "node:path";

// shared/patchlist.ts
function fromPatchesList(j) {
  return (j.patches || []).map((p) => ({
    name: p.name,
    description: p.description,
    default: p.default !== !1,
    packages: p.compatiblePackages ? p.compatiblePackages.map((c) => ({
      packageName: c.packageName,
      name: c.name || void 0,
      signatures: Array.isArray(c.signatures) && c.signatures.length ? c.signatures.map((x) => x.toLowerCase().replace(/[^0-9a-f]/g, "")) : void 0,
      codes: (() => {
        let all = (c.targets || []).map((t) => [t.version, Number(t.versionCodes?.ARM64_V8A)]).filter((x) => x[0] && x[1]);
        return all.length ? Object.fromEntries(all) : void 0;
      })(),
      versions: (() => {
        let v = c.targets ? c.targets.filter((t) => !t.isExperimental).map((t) => t.version).filter(Boolean) : c.versions || [];
        return v.length ? v : null;
      })()
    })) : null,
    options: (p.options || []).map((o) => ({
      key: o.key,
      title: o.title,
      description: o.description?.trim(),
      required: o.required,
      type: o.type,
      default: o.default,
      values: o.values
    }))
  }));
}

// engine/util.ts
import { spawn } from "node:child_process";
import { createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
var env = process.env, REPO = env.GITHUB_REPOSITORY || "", RUN_ID = Number(env.GITHUB_RUN_ID || 0), WORK = env.RELEVANCE_WORK || "work";
mkdirSync(WORK, { recursive: !0 });
var relayUrl = "", currentStep = "engine", queue = [], flushing = null, timer = null, oidc = null, relayBroken = !1;
function setRelay(url) {
  relayUrl = url ? url.replace(/\/$/, "") : "";
}
function setStep(step) {
  currentStep = step;
}
async function oidcToken() {
  if (oidc && oidc.exp > Date.now() + 60000)
    return oidc.token;
  let { ACTIONS_ID_TOKEN_REQUEST_URL: u, ACTIONS_ID_TOKEN_REQUEST_TOKEN: t } = env;
  if (!u || !t)
    return null;
  try {
    let aud = relayUrl ? new URL(relayUrl).host : "relevance", j = await (await fetch(`${u}&audience=${encodeURIComponent(aud)}`, { headers: { Authorization: `bearer ${t}` } })).json();
    return oidc = { token: j.value, exp: Date.now() + 240000 }, j.value;
  } catch {
    return null;
  }
}
async function relayPost(path, body) {
  if (!relayUrl)
    return null;
  let tok = await oidcToken();
  if (!tok)
    return null;
  return fetch(`${relayUrl}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json" },
    body: JSON.stringify(body)
  }).catch(() => null);
}
async function doFlush() {
  if (!queue.length || !relayUrl || relayBroken || !RUN_ID) {
    queue = [];
    return;
  }
  let events = queue;
  queue = [];
  let r = await relayPost("/api/relay/publish", { run: RUN_ID, repo: REPO, events });
  if (r && r.status === 401)
    relayBroken = !0;
}
function flush() {
  if (timer)
    clearTimeout(timer), timer = null;
  return flushing = (flushing || Promise.resolve()).then(doFlush, doFlush), flushing;
}
function enqueue(e) {
  if (queue.push({ step: currentStep, t: Date.now(), ...e }), queue.length > 200)
    flush();
  else if (!timer)
    timer = setTimeout(() => void flush(), 350);
}
function log(...parts) {
  let line = parts.map((p) => typeof p === "string" ? p : JSON.stringify(p)).join(" ");
  for (let l of line.split(`
`))
    process.stdout.write(l + `
`), enqueue({ line: l });
}
var ok = (s) => log(`✓ ${s}`), info = (s) => log(`> ${s}`), warn = (s) => {
  process.stdout.write(`::warning::${s}
`), enqueue({ line: `! ${s}` });
};
function stepStatus(status, extra) {
  enqueue({ status: extra ? `${status}:${extra}` : status });
}
function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    if (!opts.quiet)
      info(`${cmd} ${args.map((a) => /\s/.test(a) ? JSON.stringify(a) : a).join(" ")}`.slice(0, 600));
    let p = spawn(cmd, args, { cwd: opts.cwd, env: { ...process.env, ...opts.env } }), out = "", partial = "", onData = (d) => {
      let lines = (partial + d.toString()).split(/\r?\n/);
      partial = lines.pop() || "";
      for (let l of lines) {
        if (out += l + `
`, out.length > 2000000)
          out = out.slice(-1e6);
        if (!opts.quiet)
          log(l);
      }
    };
    p.stdout.on("data", onData), p.stderr.on("data", onData), p.on("error", reject), p.on("close", (code) => {
      if (partial) {
        if (out += partial, !opts.quiet)
          log(partial);
      }
      if (code !== 0 && opts.quiet)
        for (let l of out.split(`
`).slice(-30))
          log(l);
      code === 0 ? resolve(out) : reject(Object.assign(Error(`${cmd} exited with code ${code}`), { output: out }));
    });
  });
}
function readJson(p, fallback) {
  try {
    return JSON.parse(readFileSync(p, "utf8"));
  } catch {
    return fallback;
  }
}
function writeJson(p, v) {
  mkdirSync(dirname(p), { recursive: !0 }), writeFileSync(p, JSON.stringify(v, null, 2) + `
`);
}
async function download(url, dest, headers = {}) {
  mkdirSync(dirname(dest), { recursive: !0 });
  let started = Date.now(), r = await fetch(url, { headers: { "User-Agent": "Relevance-Engine", ...headers }, redirect: "follow" });
  if (!r.ok || !r.body)
    throw Error(`Download failed (${r.status}) for ${url}`);
  let total = Number(r.headers.get("content-length") || 0), got = 0, lastLog = 0, reader = Readable.fromWeb(r.body);
  return reader.on("data", (c) => {
    if (got += c.length, Date.now() - lastLog > 1500)
      lastLog = Date.now(), log(`… ${(got / 1048576).toFixed(1)} MB${total ? ` / ${(total / 1048576).toFixed(1)} MB` : ""}`);
  }), await pipeline(reader, createWriteStream(dest)), ok(`Downloaded ${(got / 1048576).toFixed(1)} MB in ${((Date.now() - started) / 1000).toFixed(1)} s`), { size: got, finalUrl: r.url, contentType: r.headers.get("content-type") || "" };
}
async function ghApi(path, init = {}) {
  let url = path.startsWith("http") ? path : `https://api.github.com${path}`, r = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      ...env.GITHUB_TOKEN ? { Authorization: `Bearer ${env.GITHUB_TOKEN}` } : {},
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "Relevance-Engine",
      ...init.body && typeof init.body === "string" ? { "Content-Type": "application/json" } : {},
      ...init.headers
    }
  });
  if (!r.ok) {
    let t = await r.text().catch(() => ""), e = Error(`GitHub ${init.method || "GET"} ${path} → ${r.status} ${t.slice(0, 300)}`);
    throw e.status = r.status, e;
  }
  if (r.status === 204)
    return;
  return init.raw ? r : r.json();
}
async function getFile(path) {
  try {
    let j = await ghApi(`/repos/${REPO}/contents/${path}?ref=${env.GITHUB_REF_NAME || "main"}`);
    return { text: Buffer.from(j.content, "base64").toString("utf8"), sha: j.sha };
  } catch (e) {
    if (e.status === 404)
      return null;
    throw e;
  }
}
async function putFile(path, mutate, message) {
  for (let i = 0;i < 6; i++) {
    let cur = await getFile(path), next = mutate(cur?.text ?? null);
    if (cur && next === cur.text)
      return;
    try {
      await ghApi(`/repos/${REPO}/contents/${path}`, {
        method: "PUT",
        body: JSON.stringify({
          message,
          content: Buffer.from(next).toString("base64"),
          sha: cur?.sha,
          branch: env.GITHUB_REF_NAME || "main",
          committer: { name: "Relevance", email: "41898282+github-actions[bot]@users.noreply.github.com" }
        })
      });
      return;
    } catch (e) {
      if (e.status !== 409 && e.status !== 422)
        throw e;
      await new Promise((r) => setTimeout(r, 800 * (i + 1) + Math.random() * 500));
    }
  }
  throw Error(`Could not update ${path} after several attempts`);
}
function loadConfig() {
  if (!existsSync("relevance.json"))
    throw Error("relevance.json not found in repository");
  return JSON.parse(readFileSync("relevance.json", "utf8"));
}
var statePath = (appId) => `.relevance/state/${appId}.json`;
function emptyState(appId) {
  return { appId, status: "never", releases: [], history: [] };
}
function loadState(appId) {
  return readJson(statePath(appId), emptyState(appId));
}
async function updateState(appId, fn, message) {
  let result = emptyState(appId);
  return await putFile(statePath(appId), (old) => {
    let s = old ? JSON.parse(old) : emptyState(appId);
    return fn(s), s.history = (s.history || []).slice(0, 60), result = s, JSON.stringify(s, null, 2) + `
`;
  }, message), writeJson(statePath(appId), result), result;
}
function setOutput(k, v) {
  if (env.GITHUB_OUTPUT)
    writeFileSync(env.GITHUB_OUTPUT, `${k}=${v}
`, { flag: "a" });
}
async function latestReleaseAsset(ownerRepo, re) {
  let all = await ghApi(`/repos/${ownerRepo}/releases?per_page=15`), rels = [...all.filter((r) => !r.prerelease), ...all.filter((r) => r.prerelease)];
  for (let rel of rels) {
    if (rel.draft)
      continue;
    let a = rel.assets.find((x) => re.test(x.name));
    if (a)
      return { url: a.browser_download_url, name: a.name, tag: rel.tag_name, date: rel.published_at };
  }
  throw Error(`No release asset matching ${re} in ${ownerRepo}`);
}
function shortErr(e) {
  return (e instanceof Error ? e.message : String(e)).split(`
`)[0].slice(0, 300);
}

// engine/patches.ts
var INDEX_BASE = "https://raw.githubusercontent.com/oxcl/relevance/index";
var BUNDLE_EXT = {
  revanced: /\.(rvp|jar)$/i,
  morphe: /\.(mpp|rvp|jar)$/i
};
async function resolveBundle(src) {
  if (src.id === "revanced" || /api\.revanced\.app/.test(src.url)) {
    let j = await (await fetch("https://api.revanced.app/v5/patches")).json();
    return { url: j.download_url, version: j.version, date: j.created_at };
  }
  if (bundleTool(src.url) === "morphe" && src.tool === "revanced")
    throw Error(`${decodeURIComponent(new URL(src.url).pathname.split("/").pop())} is a patch for Morphe, but the app is built with ReVanced. Switch the app to Morphe`);
  let ext = BUNDLE_EXT[src.tool] || /\.(rvp|mpp|jar)$/i;
  if (ext.test(new URL(src.url).pathname))
    return { url: src.url, version: new URL(src.url).pathname.split("/").pop() };
  let gh = src.url.match(/github\.com\/([^/]+)\/([^/#?]+)/);
  if (gh) {
    let a = await latestReleaseAsset(`${gh[1]}/${gh[2].replace(/\.git$/, "")}`, ext);
    return { url: a.url, version: a.tag, date: a.date };
  }
  let gl = src.url.match(/gitlab\.com\/(.+?)\/?$/);
  if (gl) {
    let proj = encodeURIComponent(gl[1].replace(/\.git$/, "")), rels = await (await fetch(`https://gitlab.com/api/v4/projects/${proj}/releases?per_page=10`)).json();
    for (let r of rels) {
      let link = (r.assets?.links || []).find((l) => ext.test(l.name) || ext.test(l.url));
      if (link)
        return { url: link.direct_asset_url || link.url, version: r.tag_name, date: r.released_at };
    }
    throw Error(`No patch bundle found in GitLab releases of ${gl[1]}`);
  }
  throw Error(`Unsupported patch source URL: ${src.url}`);
}
var bundleCache = /* @__PURE__ */ new Map;
async function fetchBundle(src, known) {
  let b = known || await resolveBundle(src), cached = bundleCache.get(b.url);
  if (cached)
    return { file: cached, version: b.version };
  let ext = src.tool === "morphe" ? ".mpp" : ".rvp", file = `${WORK}/bundles/${(src.id || "custom").replace(/\W/g, "_")}-${bundleCache.size}${ext}`, own = REPO && b.url.startsWith(`https://raw.githubusercontent.com/${REPO}/HEAD/.relevance/patches/`) ? decodeURIComponent(b.url.split("/HEAD/")[1]) : "";
  if (own && !own.split("/").includes("..") && existsSync2(own))
    mkdirSync2(dirname2(file), { recursive: !0 }), copyFileSync(own, file);
  else
    info(`Downloading ${src.tool} patches ${b.version}`), await download(b.url, file);
  return bundleCache.set(b.url, file), { file, version: b.version };
}
var cliCache = /* @__PURE__ */ new Map;
async function fetchCli(tool) {
  if (cliCache.has(tool))
    return cliCache.get(tool);
  let map = {
    revanced: ["ReVanced/revanced-cli", /-all\.jar$/],
    morphe: ["MorpheApp/morphe-cli", /-all\.jar$/],
    lspatch: ["JingMatrix/LSPatch", /^lspatch-.*-release\.jar$/],
    apktool: ["iBotPeaches/Apktool", /^apktool_.*\.jar$/],
    apkeditor: ["REAndroid/APKEditor", /^APKEditor.*\.jar$/]
  }, [repo, re] = map[tool], a = await latestReleaseAsset(repo, re), file = `${WORK}/tools/${a.name}`;
  if (!existsSync2(file))
    info(`Downloading ${repo} ${a.tag}`), await download(a.url, file);
  return cliCache.set(tool, file), file;
}
function parseListPatches(text) {
  let lines = text.replace(/\r/g, "").split(`
`).map((l) => l.replace(/^(INFO|WARNING|SEVERE):\s?/, "")), out = [], cur = null, opt = null, compat = null, inValues = !1;
  for (let raw of lines) {
    let depth = raw.match(/^\t*/)[0].length, l = raw.trim();
    if (depth === 0 && /^Index: \d+/.test(l)) {
      cur = { name: "", packages: null, options: [], default: !0 }, out.push(cur), opt = null, compat = null;
      continue;
    }
    if (depth === 0 && l.startsWith("Name: ") && (!cur || cur.name))
      cur = { name: "", packages: null, options: [], default: !0 }, out.push(cur), opt = null, compat = null;
    if (!cur)
      continue;
    if (depth === 0) {
      if (l.startsWith("Name: "))
        cur.name = l.slice(6);
      else if (l.startsWith("Description: "))
        cur.description = l.slice(13);
      else if (l.startsWith("Enabled: "))
        cur.default = l.slice(9) === "true";
      else if (l === "Options:")
        cur._section = "options";
      else if (l === "Compatible packages:")
        cur._section = "packages", cur.packages = [];
      else if (l && cur._section === void 0 && cur.description)
        cur.description += `
` + l;
      continue;
    }
    if (cur._section === "options") {
      if (depth === 1 && l.startsWith("Name: "))
        opt = { key: l.slice(6), title: l.slice(6) }, cur.options.push(opt), inValues = !1;
      else if (opt && depth === 1) {
        if (l.startsWith("Description: "))
          opt.description = l.slice(13);
        else if (l.startsWith("Required: "))
          opt.required = l.slice(10) === "true";
        else if (l.startsWith("Default: "))
          opt.default = l.slice(9);
        else if (l.startsWith("Type: "))
          opt.type = l.slice(6), inValues = !1;
        else if (l === "Possible values:")
          inValues = !0, opt.values = {};
        else if (l && !inValues && opt.description)
          opt.description += `
` + l;
      } else if (opt && depth >= 2 && inValues) {
        let m = l.match(/^(.*) \((.*)\)$/);
        if (m)
          opt.values[m[2]] = m[1];
      }
    } else if (cur._section === "packages") {
      if (depth === 1 && l.startsWith("Package name: "))
        compat = { packageName: l.slice(14), versions: null }, cur.packages.push(compat);
      else if (depth >= 2 && compat && l && l !== "Compatible versions:")
        (compat.versions ||= []).push(l);
    }
  }
  for (let p of out)
    delete p._section;
  return out.filter((p) => p.name);
}
async function tryPatchesList(url) {
  let gh = url.match(/github\.com\/([^/]+)\/([^/#?]+)/);
  if (!gh)
    return null;
  try {
    let r = await fetch(`https://raw.githubusercontent.com/${gh[1]}/${gh[2]}/main/patches-list.json`);
    if (!r.ok)
      return null;
    let j = await r.json();
    return { patches: fromPatchesList(j), version: j.version || "unknown" };
  } catch {
    return null;
  }
}
async function indexSource(src) {
  let base = { tool: src.tool, sourceId: src.id, name: src.name, fetchedAt: (/* @__PURE__ */ new Date()).toISOString() };
  if (src.tool === "lspatch")
    return { ...base, version: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), patches: await indexLsposed() };
  let list = await tryPatchesList(src.url);
  if (list) {
    let b = await resolveBundle(src).catch(() => null);
    return { ...base, version: list.version, releasedAt: b?.date, bundleUrl: b?.url, patches: list.patches };
  }
  let { file, version } = await fetchBundle(src), cli = await fetchCli(src.tool), args = src.tool === "revanced" ? ["-jar", cli, "list-patches", "--index", "--packages", "--versions", "--options", "--universal-patches", "-p", file, "-b"] : ["-jar", cli, "list-patches", "-i", "-d", "-p", "-v", "-o", "-u", "--patches", file], out = await run("java", args, { quiet: !1 }), patches = parseListPatches(out);
  log(`Indexed ${patches.length} patches from ${src.name} ${version}`);
  let b = await resolveBundle(src);
  return { ...base, version, releasedAt: b.date, bundleUrl: b.url, patches };
}
async function indexLsposed() {
  let mods = null;
  for (let url of ["https://modules.lsposed.org/modules.json", "https://backup.modules.lsposed.org/modules.json"])
    try {
      let r = await fetch(url);
      if (r.ok) {
        mods = await r.json();
        break;
      }
      log(`! ${url} responded ${r.status}`);
    } catch {}
  if (mods)
    return mods.filter((m) => !m.hide && m.latestRelease).map((m) => ({
      name: m.description || m.name,
      description: m.summary || null,
      default: !1,
      packages: Array.isArray(m.scope) && m.scope.length ? m.scope.map((s) => ({ packageName: s, versions: null })) : [],
      module: { repo: `Xposed-Modules-Repo/${m.name}`, summary: m.summary || void 0 }
    }));
  log("Falling back to the Xposed-Modules-Repo GitHub organization");
  let out = [];
  for (let page = 1;page <= 25; page++) {
    let repos = await ghApi(`/orgs/Xposed-Modules-Repo/repos?per_page=100&page=${page}`);
    for (let r of repos) {
      if (r.archived || r.name === "submission" || !r.description)
        continue;
      let pkgs = [...new Set(((r.description || "") + " " + (r.homepage || "")).match(/\b[a-z][\w]*(\.[a-z][\w]*){2,}\b/gi) || [])];
      out.push({ name: r.description, description: null, default: !1, packages: pkgs.map((p) => ({ packageName: p, versions: null })), module: { repo: r.full_name } });
    }
    if (repos.length < 100)
      break;
  }
  return out;
}
var indexCache = /* @__PURE__ */ new Map;
function loadIndex(src) {
  let key = `${src.id} ${src.url}`, p = indexCache.get(key);
  if (!p)
    p = readIndex(src), p.catch(() => indexCache.delete(key)), indexCache.set(key, p);
  return p;
}
async function readIndex(src) {
  let local = `.relevance/index/${src.id}.json`;
  if (!src.builtin && existsSync2(local))
    return JSON.parse(readFileSync2(local, "utf8"));
  for (let i = 0;src.builtin && i < 3; i++) {
    if (i)
      await new Promise((r) => setTimeout(r, 4000 * i));
    try {
      let r = await fetch(`${INDEX_BASE}/${src.id}.json`);
      if (r.ok)
        return await r.json();
      log(`! The ${src.name} patch list responded ${r.status}`);
    } catch (e) {
      log(`! The ${src.name} patch list can't be reached: ${e.message}`);
    }
  }
  return info(`Reading the patch list from the ${src.name} patches`), indexSource(src);
}
async function moduleApk(repoOrUrl, dest) {
  if (/\.apk(\?|$)/i.test(repoOrUrl))
    return await download(repoOrUrl, dest), dest;
  let m = repoOrUrl.match(/(?:github\.com\/)?([\w.-]+\/[\w.-]+)\/?$/);
  if (!m)
    throw Error(`Unsupported module source ${repoOrUrl}`);
  let a = await latestReleaseAsset(m[1], /\.apk$/i);
  return info(`Module ${m[1]} ${a.tag}: ${a.name}`), await download(a.url, dest), dest;
}

// engine/notify.ts
async function notify(cfg, app, st) {
  let n = cfg.settings?.notifications || { email: !0, issue: !0, inApp: !0, fdroid: !0 }, att = st.attention;
  if (!att)
    return;
  let runUrl = `https://github.com/${REPO}/actions/runs/${RUN_ID}`, appUrl = `${cfg.settings.relevanceUrl}/apps/${app.id}`, what = {
    "build-failed": "update build failed",
    "selection-changed": "your patch selection needs a review",
    "no-compatible-version": "no compatible version available",
    "signature-changed": "the original app's signature doesn't match",
    "check-failed": "looking for updates fails",
    reinstall: "uninstall once before updating"
  }, title = `${app.customize?.name || app.name}: ${what[att.kind] || "needs attention"}`, body = [
    att.message,
    "",
    ...(att.details || []).map((d) => `> ${d}`),
    "",
    `- Open in Relevance: ${appUrl}`,
    `- Build log: ${runUrl}`,
    "",
    ...att.kind === "reinstall" || !st.current ? [] : ["The last good build stays published until you act."]
  ].join(`
`);
  if (n.issue)
    try {
      let same = (await ghApi(`/repos/${REPO}/issues?state=open&labels=relevance&per_page=50`)).find((i) => i.title === title);
      if (same)
        await ghApi(`/repos/${REPO}/issues/${same.number}/comments`, { method: "POST", body: JSON.stringify({ body }) });
      else
        await ghApi(`/repos/${REPO}/issues`, { method: "POST", body: JSON.stringify({ title, body, labels: ["relevance"] }) });
      log("✓ Opened a GitHub issue");
    } catch (e) {
      warn(`Could not open an issue: ${e.message}`);
    }
  if (n.email && cfg.settings.emailToken) {
    let r = await relayPost("/api/notify/email", {
      repo: REPO,
      token: cfg.settings.emailToken,
      subject: `Relevance · ${title}`,
      text: `${body}
`,
      appUrl,
      runUrl,
      appName: app.customize?.name || app.name,
      message: att.message
    });
    if (r?.ok)
      log("✓ Sent an email notification");
    else
      warn(`Email notification not sent (${r?.status ?? "relay unavailable"})`);
  }
}
async function resolveIssues(app, why = "a new build was published successfully") {
  try {
    let existing = await ghApi(`/repos/${REPO}/issues?state=open&labels=relevance&per_page=50`), name = app.customize?.name || app.name;
    for (let i of existing.filter((i) => i.title.startsWith(`${name}:`)))
      await ghApi(`/repos/${REPO}/issues/${i.number}/comments`, {
        method: "POST",
        body: JSON.stringify({ body: `Resolved — ${why} (run ${RUN_ID}).` })
      }), await ghApi(`/repos/${REPO}/issues/${i.number}`, { method: "PATCH", body: JSON.stringify({ state: "closed" }) });
  } catch {}
}

// engine/axml.ts
var ATTR = {
  label: 16842753,
  versionCode: 16843291,
  name: 16842755,
  permission: 16842758,
  taskAffinity: 16842770,
  authorities: 16842776,
  manageSpaceActivity: 16842756,
  targetActivity: 16843266,
  backupAgent: 16843391,
  readPermission: 16842759,
  writePermission: 16842760
};
function decodePool(b, at) {
  let headerSize = b.readUInt16LE(at + 2), size = b.readUInt32LE(at + 4), count = b.readUInt32LE(at + 8), styleCount = b.readUInt32LE(at + 12), flags = b.readUInt32LE(at + 16), stringsStart = b.readUInt32LE(at + 20), stylesStart = b.readUInt32LE(at + 24), utf8 = (flags & 256) !== 0, strings = [];
  for (let i = 0;i < count; i++) {
    let p = at + stringsStart + b.readUInt32LE(at + headerSize + i * 4);
    if (utf8) {
      let n = b[p++];
      if (n & 128)
        n = (n & 127) << 8 | b[p++];
      let len = b[p++];
      if (len & 128)
        len = (len & 127) << 8 | b[p++];
      strings.push(b.toString("utf8", p, p + len));
    } else {
      let len = b.readUInt16LE(p);
      if (p += 2, len & 32768)
        len = (len & 32767) << 16 | b.readUInt16LE(p), p += 2;
      strings.push(b.toString("utf16le", p, p + len * 2));
    }
  }
  let styleOffsets = styleCount ? b.subarray(at + headerSize + count * 4, at + headerSize + count * 4 + styleCount * 4) : Buffer.alloc(0), styles = styleCount ? b.subarray(at + stylesStart, at + size) : Buffer.alloc(0);
  return { size, utf8, strings, flags, styleCount, styleOffsets: Buffer.from(styleOffsets), styles: Buffer.from(styles) };
}
function encodePool(p, strings) {
  let parts = [], offsets = [], pos = 0;
  for (let s of strings) {
    offsets.push(pos);
    let buf;
    if (p.utf8) {
      let bytes = Buffer.from(s, "utf8"), len = (n) => n > 127 ? Buffer.from([128 | n >> 8, n & 255]) : Buffer.from([n]);
      buf = Buffer.concat([len(s.length), len(bytes.length), bytes, Buffer.from([0])]);
    } else {
      let chars = Buffer.from(s, "utf16le"), n = s.length, head = n > 32767 ? Buffer.from([n >> 16 & 32767 | 32768, n & 65535].flatMap((v) => [v & 255, v >> 8])) : Buffer.from([n & 255, n >> 8]);
      buf = Buffer.concat([head, chars, Buffer.from([0, 0])]);
    }
    parts.push(buf), pos += buf.length;
  }
  let data = Buffer.concat(parts);
  if (data.length % 4)
    data = Buffer.concat([data, Buffer.alloc(4 - data.length % 4)]);
  let headerSize = 28, stringsStart = headerSize + strings.length * 4 + p.styleCount * 4, stylesStart = p.styleCount ? stringsStart + data.length : 0, size = stringsStart + data.length + p.styles.length, h = Buffer.alloc(headerSize);
  h.writeUInt16LE(1, 0), h.writeUInt16LE(headerSize, 2), h.writeUInt32LE(size, 4), h.writeUInt32LE(strings.length, 8), h.writeUInt32LE(p.styleCount, 12), h.writeUInt32LE(p.flags & -2, 16), h.writeUInt32LE(stringsStart, 20), h.writeUInt32LE(stylesStart, 24);
  let offs = Buffer.alloc(strings.length * 4);
  return offsets.forEach((o, i) => offs.writeUInt32LE(o, i * 4)), Buffer.concat([h, offs, p.styleOffsets, data, p.styles]);
}
function parse(b) {
  if (b.readUInt16LE(0) !== 3)
    throw Error("Not a binary XML file");
  let poolAt = b.readUInt16LE(2);
  if (b.readUInt16LE(poolAt) !== 1)
    throw Error("Binary XML without string pool");
  let pool = decodePool(b, poolAt), resMap = [], root = { name: "#root", attrs: [], children: [] }, cur = root, p = poolAt + pool.size;
  while (p < b.length) {
    let type = b.readUInt16LE(p), size = b.readUInt32LE(p + 4);
    if (type === 384) {
      let n = (size - 8) / 4;
      resMap = Array.from({ length: n }, (_, i) => b.readUInt32LE(p + 8 + i * 4));
    } else if (type === 258) {
      let ext = p + b.readUInt16LE(p + 2), name = pool.strings[b.readUInt32LE(ext + 4)], attrStart = b.readUInt16LE(ext + 8), attrSize = b.readUInt16LE(ext + 10), count = b.readUInt16LE(ext + 12), el = { name, attrs: [], children: [], parent: cur };
      for (let i = 0;i < count; i++) {
        let off = ext + attrStart + i * attrSize, nameIdx = b.readUInt32LE(off + 4);
        el.attrs.push({
          off,
          nameIdx,
          resId: resMap[nameIdx] ?? 0,
          name: pool.strings[nameIdx] ?? "",
          raw: b.readInt32LE(off + 8),
          type: b[off + 15],
          data: b.readUInt32LE(off + 16)
        });
      }
      cur.children.push(el), cur = el;
    } else if (type === 259)
      cur = cur.parent || root;
    if (size <= 0)
      break;
    p += size;
  }
  return { poolAt, pool, root };
}
var walk = (e, f) => {
  f(e);
  for (let c of e.children)
    walk(c, f);
};
function editManifest(input, edit) {
  let b = Buffer.from(input), { poolAt, pool, root } = parse(b), strings = [...pool.strings], changes = [], intern = (s) => (strings.push(s), strings.length - 1), strOf = (a) => a.type === 3 ? strings[a.data] : a.raw >= 0 ? strings[a.raw] : void 0, setStr = (a, v) => {
    let idx = intern(v);
    b.writeInt32LE(idx, a.off + 8), b.writeUInt16LE(8, a.off + 12), b[a.off + 14] = 0, b[a.off + 15] = 3, b.writeUInt32LE(idx, a.off + 16), a.raw = idx, a.type = 3, a.data = idx;
  }, attr = (e, id, plain) => e.attrs.find((a) => a.resId ? a.resId === id : plain !== void 0 && a.name === plain && !a.resId), manifest;
  if (walk(root, (e) => manifest ||= e.name === "manifest" ? e : void 0), !manifest)
    throw Error("No <manifest> element");
  let pkgAttr = manifest.attrs.find((a) => a.name === "package" && !a.resId), oldPkg = pkgAttr && strOf(pkgAttr);
  if (!pkgAttr || !oldPkg)
    throw Error("Manifest has no package attribute");
  let app = manifest.children.find((c) => c.name === "application");
  if (edit.label) {
    let targets = [];
    if (app)
      targets.push(app);
    walk(manifest, (e) => {
      if (e.name !== "activity" && e.name !== "activity-alias")
        return;
      let launcher = !1;
      if (walk(e, (c) => {
        if (c.name === "category" && strOf(attr(c, ATTR.name, "name") || {}) === "android.intent.category.LAUNCHER")
          launcher = !0;
      }), launcher)
        targets.push(e);
    });
    let n = 0;
    for (let t of targets) {
      let a = attr(t, ATTR.label, "label");
      if (a)
        setStr(a, edit.label), n++;
      else if (t === app)
        throw Error("The <application> element has no label to replace");
    }
    changes.push(`label → "${edit.label}" (${n} place${n === 1 ? "" : "s"})`);
  }
  if (edit.versionCode !== void 0) {
    let a = attr(manifest, ATTR.versionCode);
    if (!a)
      throw Error("The manifest has no version code");
    changes.push(`version code ${a.data} → ${edit.versionCode}`), b.writeInt32LE(-1, a.off + 8), b[a.off + 15] = 16, b.writeUInt32LE(edit.versionCode, a.off + 16);
  }
  let newPkg = edit.packageName;
  if (newPkg && newPkg !== oldPkg) {
    let absolute = (v) => v.startsWith(".") ? oldPkg + v : v.includes(".") ? v : `${oldPkg}.${v}`, components = /* @__PURE__ */ new Set(["application", "activity", "activity-alias", "service", "receiver", "provider", "instrumentation"]), classes = 0;
    if (walk(manifest, (e) => {
      if (!components.has(e.name))
        return;
      let ids = e.name === "activity-alias" ? [ATTR.targetActivity] : [ATTR.name, ATTR.backupAgent, ATTR.manageSpaceActivity];
      for (let id of ids) {
        let a = attr(e, id), v = a && strOf(a);
        if (a && v && absolute(v) !== v)
          setStr(a, absolute(v)), classes++;
      }
    }), classes)
      changes.push(`${classes} relative class name${classes === 1 ? "" : "s"} made absolute`);
    setStr(pkgAttr, newPkg), changes.push(`package ${oldPkg} → ${newPkg}`);
    let move = (v) => v.startsWith(oldPkg) ? newPkg + v.slice(oldPkg.length) : `${newPkg}.${v}`, auth = 0;
    if (walk(manifest, (e) => {
      if (e.name !== "provider")
        return;
      let a = attr(e, ATTR.authorities), v = a && strOf(a);
      if (a && v)
        setStr(a, v.split(";").map(move).join(";")), auth++;
    }), auth)
      changes.push(`${auth} provider authorit${auth === 1 ? "y" : "ies"} moved`);
    let declared = /* @__PURE__ */ new Set;
    walk(manifest, (e) => {
      if (e.name !== "permission")
        return;
      let v = strOf(attr(e, ATTR.name) || {});
      if (v)
        declared.add(v);
    });
    let perms = 0;
    if (declared.size)
      walk(manifest, (e) => {
        for (let a of e.attrs) {
          if (![ATTR.name, ATTR.permission, ATTR.readPermission, ATTR.writePermission].includes(a.resId))
            continue;
          let v = strOf(a);
          if (v && declared.has(v))
            setStr(a, move(v)), perms++;
        }
      });
    if (declared.size)
      changes.push(`${declared.size} custom permission${declared.size === 1 ? "" : "s"} renamed (${perms} references)`);
    walk(manifest, (e) => {
      let a = attr(e, ATTR.taskAffinity), v = a && strOf(a);
      if (a && v && v.startsWith(oldPkg))
        setStr(a, newPkg + v.slice(oldPkg.length));
    });
  }
  let newPool = encodePool(pool, strings), out = Buffer.concat([b.subarray(0, poolAt), newPool, b.subarray(poolAt + pool.size)]);
  return out.writeUInt32LE(out.length, 4), { bytes: out, oldPackage: oldPkg, changes };
}
function renameTable(input, oldPkg, newPkg) {
  if (input.length < 12 || input.readUInt16LE(0) !== 2)
    throw Error("Not a resource table");
  if (newPkg.length > 127)
    throw Error(`The package name ${newPkg} is too long`);
  let b = Buffer.from(input), n = 0;
  for (let o = b.readUInt16LE(2);o + 8 <= b.length; ) {
    let size = b.readUInt32LE(o + 4);
    if (size < 8)
      throw Error("Damaged resource table");
    if (b.readUInt16LE(o) === 512 && b.toString("utf16le", o + 12, o + 268).split("\x00")[0] === oldPkg)
      b.fill(0, o + 12, o + 268), b.write(newPkg, o + 12, "utf16le"), n++;
    o += size;
  }
  return n ? b : null;
}

// engine/apkpure.ts
import { createReadStream, mkdirSync as mkdirSync3, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
async function remoteZip(url, size, base = 0) {
  let part = (from, to) => remotePart(url, base + from, base + to), from = Math.max(0, size - 66000), tail = await part(from, size - 1), end = tail ? tail.lastIndexOf(Buffer.from([80, 75, 5, 6])) : -1;
  if (!tail || end < 0)
    return null;
  let length = tail.readUInt32LE(end + 12), start = tail.readUInt32LE(end + 16);
  if (start === 4294967295 || start + length > size)
    return null;
  let dir = start >= from ? tail.subarray(start - from) : await part(start, start + length - 1);
  if (!dir)
    return null;
  let out = [];
  for (let p = 0;p + 46 <= dir.length && dir.readUInt32LE(p) === 33639248; ) {
    let n = dir.readUInt16LE(p + 28);
    out.push({ name: dir.toString("utf8", p + 46, p + 46 + n), stored: dir.readUInt16LE(p + 10) === 0, size: dir.readUInt32LE(p + 24), at: dir.readUInt32LE(p + 42) }), p += 46 + n + dir.readUInt16LE(p + 30) + dir.readUInt16LE(p + 32);
  }
  return out;
}
async function remotePart(url, from, to) {
  let r = await fetch(url, { headers: { Range: `bytes=${from}-${to}` } });
  if (r.status !== 206)
    return void await r.body?.cancel();
  return Buffer.from(await r.arrayBuffer());
}
async function inspect(v) {
  let all = await remoteZip(v.url, v.size);
  if (!all)
    return { abis: null };
  let told = abisOf(all.map((e) => e.name)), main = all.filter((e) => e.name.endsWith(".apk") && e.stored).sort((a, b) => b.size - a.size)[0];
  if (told.length || !main)
    return { abis: told };
  let head = await remotePart(v.url, main.at, main.at + 29), inner = head && await remoteZip(v.url, main.size, main.at + 30 + head.readUInt16LE(26) + head.readUInt16LE(28));
  if (!inner)
    return { abis: told };
  return { abis: abisOf(inner.map((e) => e.name)), dex: inner.filter((e) => /^classes\d*\.dex$/.test(e.name)).length };
}
function abisOf(names) {
  let found = names.map((n) => n.match(/^lib\/([^/]+)\//)?.[1] || n.match(/(?:^|[._/])(arm64_v8a|armeabi_v7a|armeabi|x86_64|x86)\.apk$/)?.[1]);
  return [...new Set(found.filter((a) => !!a).map((a) => a.startsWith("x86") ? a : a.replace("_", "-")))];
}
function rankVariants(list, usualCert, code) {
  let most = Math.max(0, ...list.map((v) => v.dex || 0)), score = (v) => {
    let a = v.abis || [], runs = !a.length || a.includes("arm64-v8a");
    return [v.cert === usualCert, runs, Number(v.versionCode) === code, v.dex === void 0 || v.dex * 4 >= most, !a.length || a.includes("armeabi-v7a"), v.type === "APK"].map(Number);
  };
  return [...list].sort((x, y) => {
    let a = score(x), b = score(y);
    for (let i = 0;i < a.length; i++)
      if (a[i] !== b[i])
        return b[i] - a[i];
    return y.date.localeCompare(x.date);
  });
}
function usualCert(list) {
  let n = /* @__PURE__ */ new Map;
  for (let v of list)
    n.set(v.cert, (n.get(v.cert) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] || "";
}
var checked = /* @__PURE__ */ new Map;
function filesOf(pkg, version) {
  let key = `${pkg}@${version}`, p = checked.get(key);
  if (!p)
    p = apkpureVariants(pkg).then((l) => Promise.all(l.filter((v) => v.version === version).map(async (v) => ({ ...v, ...await inspect(v) })))), p.catch(() => checked.delete(key)), checked.set(key, p);
  return p;
}
async function runsOn64Bit(pkg, version) {
  let cert = usualCert(await apkpureVariants(pkg)), files = await filesOf(pkg, version), own = files.filter((v) => v.cert === cert);
  return (own.length ? own : files).some((v) => !v.abis?.length || v.abis.includes("arm64-v8a"));
}
async function apkpureDownload(pkg, version, code) {
  let listing = await apkpureVariants(pkg), same = await filesOf(pkg, version);
  if (!same.length)
    throw Error(`APKPure doesn't offer ${pkg} ${version}`);
  let [best] = rankVariants(same, usualCert(listing), code), kind = best.abis?.length ? best.abis.join(", ") : best.abis ? "any processor" : "unknown processor";
  if (info(`Downloading ${pkg} ${version} from APKPure (${best.type}, ${kind}${same.length > 1 ? `, best of ${same.length} files` : ""})`), best.abis?.length && !best.abis.includes("arm64-v8a"))
    warn(`APKPure only has ${version} for ${best.abis.join(", ")}. Recent phones, which are 64-bit only, can't install it.`);
  let dir = join(WORK, "apkpure");
  mkdirSync3(dir, { recursive: !0 });
  let file = join(dir, `${pkg}@${version}.${best.type.toLowerCase()}`);
  await download(best.url, file);
  let h = createHash("sha1");
  for await (let c of createReadStream(file))
    h.update(c);
  if (h.digest("hex") !== best.sha1)
    throw rmSync(file), Error(`The download of ${pkg} ${version} is damaged: its checksum doesn't match APKPure's`);
  return ok("The file matches the checksum APKPure lists"), file;
}

// engine/build.ts
function srcCtx() {
  let resolver = env.RELEVANCE_URL;
  try {
    resolver ||= loadConfig().settings.relevanceUrl;
  } catch {}
  return { fetch: (i, o) => fetch(i, o), githubToken: env.GITHUB_TOKEN, resolver };
}
async function sourceVersions(app) {
  if (app.source.type === "apkpure") {
    let versions = await apkpureVersions(apkpurePage(app.source.url).pkg);
    return { versions, latest: versions[0] };
  }
  let si = await resolveSource(app.source, srcCtx());
  return { versions: si.versions, latest: si.latest || si.versions?.[0] };
}
async function chooseTarget(app, index, available, st) {
  let patched = app.tool === "revanced" || app.tool === "morphe", t = pickTarget(patched ? index : null, app.packageName, patched ? app.patches : [], available, app.pin), current = st.current && (st.current.sourceVersion ?? st.current.version);
  if (app.source.type !== "apkpure" || app.pin || !t.target || !available?.includes(t.target) || t.target === current)
    return t;
  let { pkg } = apkpurePage(app.source.url), fit = (t.supported || available).filter((v) => available.includes(v));
  for (let v of sortVersionsDesc(fit).slice(0, 8)) {
    if (!await runsOn64Bit(pkg, v))
      continue;
    if (v === t.target)
      return t;
    return { ...t, target: v, reason: `Newest supported version for 64-bit phones. The source has ${t.target} only for 32-bit ones, and recent phones can't install that` };
  }
  return t;
}
async function sourceDownload(app, version) {
  if (app.source.type === "apkpure") {
    let pkg = apkpurePage(app.source.url).pkg, versions = await apkpureVersions(pkg), want = version || versions[0];
    if (!versions.includes(want))
      throw Object.assign(Error(`APKPure doesn't offer ${pkg} ${want}, which your patches need (newest there: ${versions[0]})`), {
        attention: "no-compatible-version"
      });
    return { url: `apkpure:${pkg}@${want}`, fileName: `${pkg}.apk`, version: want };
  }
  let dl = await getDownload(app.source, version, srcCtx());
  if (version && dl.version !== version && app.source.type === "fdroid")
    throw Object.assign(Error(`F-Droid doesn't offer version ${version}, which your patches need`), { attention: "no-compatible-version" });
  return dl;
}
function codeFor(index, app, version) {
  for (let s of app.patches)
    for (let c of findPatch(index, s.name, app.packageName)?.packages || [])
      if (c.packageName === app.packageName && c.codes?.[version])
        return c.codes[version];
}
function expectedSignatures(index, pkg) {
  let sigs = /* @__PURE__ */ new Set;
  for (let p of index?.patches || [])
    for (let c of p.packages || [])
      if (c.packageName === pkg)
        for (let s of c.signatures || [])
          sigs.add(s);
  return sigs.size ? [...sigs] : void 0;
}
async function apkCerts(file) {
  let out;
  try {
    out = await run(join2(buildTools(), "apksigner"), ["verify", "--print-certs", file], { quiet: !0 });
  } catch {
    throw Error(`${file.split("/").pop()} has a missing or invalid signature — the download may be corrupt or modified`);
  }
  let certs = [...new Set([...out.matchAll(/certificate SHA-256 digest: ([0-9a-f]{64})/gi)].map((m) => m[1].toLowerCase()))];
  if (!certs.length)
    throw Error(`Couldn't read the signing certificate of ${file.split("/").pop()}`);
  return certs;
}
var short = (c) => c.slice(0, 16).replace(/(.{4})/g, "$1 ").trim() + "…";
async function checkOriginal(app, p, certs) {
  let st = loadState(app.id);
  info(`Original signature: ${certs.map(short).join(", ")}`);
  let overlap = (a, b) => a.some((x) => b.includes(x));
  if (p.expectedSignatures?.length) {
    if (!overlap(certs, p.expectedSignatures))
      throw Object.assign(Error(`The downloaded ${app.name} is not signed by its developer: its certificate (${short(certs[0])}) doesn't match the one ${p.expectedFrom} publishes for this app. The file may have been modified by the source.`), { attention: "signature-changed" });
    ok(`Signature matches the one published by ${p.expectedFrom}`);
  }
  let pinned = st.sourceCert?.sha256;
  if (pinned?.length) {
    if (!overlap(certs, pinned))
      throw Object.assign(Error(`${app.name} ${p.version ?? ""} is signed by a different key (${short(certs[0])}) than the one pinned on ${st.sourceCert.firstSeen.slice(0, 10)} (${short(pinned[0])}). The download may have been tampered with. If the developer really changed keys, choose "Trust new signature" in Relevance.`.replace("  ", " ")), { attention: "signature-changed" });
    ok("Signature matches the pinned original");
  } else
    await updateState(app.id, (s) => s.sourceCert = { sha256: certs, firstSeen: (/* @__PURE__ */ new Date()).toISOString(), version: p.version || void 0 }, `relevance: pin original signature of ${app.name}`), ok("Pinned the original signature — future downloads must match it");
}
var planPath = () => `${WORK}/plan.json`, loadPlan = () => readJson(planPath(), null);
function getApp(cfg, id) {
  let app = cfg.apps.find((a) => a.id === id);
  if (!app)
    throw Error(`App "${id}" is not in relevance.json`);
  return app;
}
function patchSourceFor(cfg, app) {
  if (app.tool === "none")
    return null;
  return sourceOf([...BUILTIN_SOURCES, ...cfg.patchSources || []], app.tool, app.patchSourceId) || null;
}
function buildTools() {
  let sdk = env.ANDROID_HOME || env.ANDROID_SDK_ROOT || "/usr/local/lib/android/sdk", dir = join2(sdk, "build-tools"), vers = readdirSync(dir).sort((a, b) => b.localeCompare(a, void 0, { numeric: !0 }));
  return join2(dir, vers[0]);
}
async function apkInfo(apk) {
  let out = await run(join2(buildTools(), "aapt2"), ["dump", "badging", apk], { quiet: !0 }).catch(async () => run(join2(buildTools(), "aapt"), ["dump", "badging", apk], { quiet: !0 })), m = out.match(/package: name='([^']+)' versionCode='(\d+)' versionName='([^']*)'/);
  if (!m)
    throw Error("Could not read the APK manifest");
  return { packageName: m[1], versionCode: Number(m[2]), versionName: m[3], label: out.match(/application-label:'([^']*)'/)?.[1] };
}
async function plan(appId, opts) {
  let cfg = loadConfig(), app = getApp(cfg, appId), state = loadState(appId);
  info(`Planning build for ${app.name} (${app.packageName})`);
  let hash = await configHash(app), index = null, ps = patchSourceFor(cfg, app);
  if (ps && app.tool !== "lspatch")
    index = await loadIndex(ps), ok(`Loaded ${ps.name} patch index ${index.version} (${index.patches.length} patches)`);
  let available = null;
  try {
    let sv = await sourceVersions(app);
    available = sv.versions, ok(`Source offers ${available ? available.length + " versions, latest " + (sv.latest || available[0]) : "the latest version only"}`);
  } catch (e) {
    if (app.source.type === "apkpure")
      throw e;
    warn(`Could not list source versions: ${shortErr(e)}`);
  }
  if (index && app.tool !== "lspatch") {
    let missing = app.patches.filter((p) => !findPatch(index, p.name, app.packageName)).map((p) => p.name);
    if (missing.length)
      throw Object.assign(Error(missingText(index, missing, app.packageName)), {
        attention: "selection-changed"
      });
  }
  let t = await chooseTarget(app, index, available, opts.force ? { ...state, current: void 0 } : state);
  if (t.conflict)
    throw Object.assign(Error(t.reason), { attention: "no-compatible-version" });
  log(`Target version: ${t.target ?? "latest"} — ${t.reason}`);
  let attempt = (target) => writeJson(`${WORK}/attempt.json`, { key: attemptKey(target, available, index?.version, hash), version: target });
  if (attempt(t.target), opts.trigger === "schedule" && !opts.force && wouldDowngrade(state, t.target, hash, app.pin))
    throw Object.assign(Error(downgradeText(app.name, t.target, state, index?.name || "The source")), { attention: "no-compatible-version" });
  let dl = await sourceDownload(app, t.target);
  attempt(t.target || dl.version);
  let version = dl.version || t.target, same = state.current && version && (state.current.sourceVersion ?? state.current.version) === version && state.configHash === hash && (!index || state.patchVersion === index.version), p = {
    appId,
    version: version || null,
    reason: t.reason,
    download: { url: dl.url, fileName: dl.fileName, version: dl.version },
    configHash: hash,
    patchVersion: index?.version,
    bundleUrl: index?.bundleUrl,
    expectedSignatures: expectedSignatures(index, app.packageName),
    versionCode: version ? codeFor(index, app, version) : void 0,
    expectedFrom: index ? `${index.name} ${index.version}` : void 0,
    skip: Boolean(same && !opts.force),
    rebuild: needsRebuild(app),
    trigger: opts.trigger,
    startedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  if (writeJson(planPath(), p), p.skip)
    ok(`Already built ${version} with this configuration — nothing to do (use "Rebuild" to force)`);
  setOutput("skip", String(p.skip)), setOutput("rebuild", String(p.rebuild)), setOutput("customize", String(Boolean(app.customize?.name || app.customize?.packageName || app.customize?.icon))), setOutput("patch", String(app.tool !== "none")), await updateState(appId, (s) => {
    s.status = "building", s.targetVersion = version || void 0, s.history.unshift({ runId: RUN_ID, version: version || void 0, status: "running", at: p.startedAt, trigger: opts.trigger }), s.history = s.history.filter((h, i, arr) => arr.findIndex((x) => x.runId === h.runId) === i);
  }, `relevance: building ${app.name} ${version ?? ""}`.trim());
}
function zipEntries(file) {
  let buf = readFileSync3(file), eocd = -1;
  for (let i = buf.length - 22;i >= Math.max(0, buf.length - 66000); i--)
    if (buf.readUInt32LE(i) === 101010256) {
      eocd = i;
      break;
    }
  if (eocd < 0)
    return [];
  let cdSize = buf.readUInt32LE(eocd + 12), cdOff = buf.readUInt32LE(eocd + 16);
  if (cdOff === 4294967295) {
    let loc = eocd - 20;
    if (buf.readUInt32LE(loc) === 117853008) {
      let z64 = Number(buf.readBigUInt64LE(loc + 8));
      cdSize = Number(buf.readBigUInt64LE(z64 + 40)), cdOff = Number(buf.readBigUInt64LE(z64 + 48));
    }
  }
  let names = [], p = cdOff;
  while (p < cdOff + cdSize && buf.readUInt32LE(p) === 33639248) {
    let n = buf.readUInt16LE(p + 28), e = buf.readUInt16LE(p + 30), c = buf.readUInt16LE(p + 32);
    names.push(buf.toString("utf8", p + 46, p + 46 + n)), p += 46 + n + e + c;
  }
  return names;
}
async function fetchApk(appId) {
  let p = loadPlan(), cfg = loadConfig(), app = getApp(cfg, appId);
  if (!p.download)
    throw Error("Nothing to download");
  let raw = `${WORK}/download.bin`;
  if (p.download.url.startsWith("apkpure:")) {
    let [pkg, ver] = p.download.url.slice(8).split("@");
    renameSync(await apkpureDownload(pkg, ver, p.versionCode), raw);
  } else {
    info(`Fetching ${app.name} ${p.version ?? ""} from ${new URL(p.download.url).host}`);
    let headers = {};
    if (app.source.type === "upload" || p.download.url.includes(`github.com/${REPO}/`))
      headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
    await download(p.download.url, raw, headers);
  }
  let names = zipEntries(raw), looksApk = names.includes("AndroidManifest.xml"), isBundle = !looksApk && names.some((n) => /\.apk$/i.test(n)), input = `${WORK}/input.apk`, certs;
  if (looksApk)
    renameSync(raw, input), certs = await apkCerts(input);
  else if (isBundle) {
    let bundle = `${WORK}/bundle.xapk`;
    renameSync(raw, bundle);
    let splits = `${WORK}/splits`;
    rmSync2(splits, { recursive: !0, force: !0 }), mkdirSync4(splits, { recursive: !0 }), await run("python3", ["-c", `import zipfile,sys
z=zipfile.ZipFile(sys.argv[1])
for n in z.namelist():
  if n.endswith(".apk"): z.extract(n, sys.argv[2])`, bundle, splits], { quiet: !0 });
    let files = readdirSync(splits, { recursive: !0 }).map(String).filter((f) => f.endsWith(".apk"));
    if (!files.length)
      throw Error("The bundle contains no APKs");
    let sets = await Promise.all(files.map((f) => apkCerts(join2(splits, f))));
    if (certs = sets[0], sets.some((c) => !c.some((x) => certs.includes(x))))
      throw Error("The split APKs in this bundle are signed by different keys — refusing to use it");
    ok(`All ${files.length} split APKs carry valid signatures from the same key`), info("Split APK bundle detected — merging into a single APK with APKEditor");
    let ed = await fetchCli("apkeditor");
    await run("java", ["-jar", ed, "m", "-i", bundle, "-o", input, "-f"]);
  } else
    throw Error("The downloaded file is not an APK");
  let meta = await apkInfo(input);
  if (ok(`${meta.packageName} ${meta.versionName} (${meta.versionCode}), ${(statSync(input).size / 1048576).toFixed(1)} MB`), p.version && meta.versionName !== p.version) {
    if (app.source.type === "apkpure" || app.source.type === "fdroid")
      throw Error(`The source delivered version ${meta.versionName}, but ${p.version} was requested`);
    if (app.source.type !== "upload")
      log(`Note: release ${p.version} contains app version ${meta.versionName}`);
  }
  if (meta.packageName !== app.packageName)
    warn(`Package name ${meta.packageName} differs from the configured ${app.packageName}`);
  if (await checkOriginal(app, p, certs), writeJson(`${WORK}/input.json`, meta), copyFileSync2(input, `${WORK}/current.apk`), isBundle && !p.rebuild)
    info("A merged bundle has no valid signature — signing it with your key"), await sign(appId);
}
function optionArg(v) {
  if (v === null || v === void 0)
    return "";
  if (Array.isArray(v))
    return `[${v.map((x) => optionArg(x).replace(/,/g, "\\,")).join(",")}]`;
  if (typeof v === "string")
    return v.replace(/(["'])/g, "\\$1");
  return String(v);
}
function solidPng(size, hex) {
  let m = /^#?([0-9a-f]{6})$/i.exec(hex.trim()) || [, "ffffff"], [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)), row = Buffer.alloc(1 + size * 3);
  for (let x = 0;x < size; x++)
    row.set([r, g, b], 1 + x * 3);
  let raw = Buffer.concat(Array.from({ length: size }, () => row)), crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0;k < 8; k++)
      c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    return c >>> 0;
  }), crc = (buf) => {
    let c = 4294967295;
    for (let byte of buf)
      c = crcTable[(c ^ byte) & 255] ^ c >>> 8;
    return (c ^ 4294967295) >>> 0;
  }, chunk = (type, data) => {
    let len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    let td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4);
    return c.writeUInt32BE(crc(td)), Buffer.concat([len, td, c]);
  }, ihdr = Buffer.alloc(13);
  return ihdr.writeUInt32BE(size, 0), ihdr.writeUInt32BE(size, 4), ihdr.set([8, 2, 0, 0, 0], 8), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
var DENSITIES = [["mdpi", 108], ["hdpi", 162], ["xhdpi", 216], ["xxhdpi", 324], ["xxxhdpi", 432]];
async function resizePng(src, outs) {
  let file = `${WORK}/tools/Resize.java`;
  mkdirSync4(`${WORK}/tools`, { recursive: !0 }), writeFileSync2(file, `import java.awt.*; import java.awt.image.*; import javax.imageio.ImageIO; import java.io.File;
public class Resize { public static void main(String[] a) throws Exception {
  BufferedImage in = ImageIO.read(new File(a[0]));
  for (int i = 1; i + 1 < a.length; i += 2) {
    int s = Integer.parseInt(a[i + 1]);
    Image sc = in.getScaledInstance(s, s, Image.SCALE_AREA_AVERAGING);
    BufferedImage out = new BufferedImage(s, s, BufferedImage.TYPE_INT_ARGB);
    Graphics2D g = out.createGraphics(); g.drawImage(sc, 0, 0, null); g.dispose();
    ImageIO.write(out, "png", new File(a[i]));
  } } }`), await run("java", ["-Djava.awt.headless=true", file, src, ...outs], { quiet: !0 });
}
async function brandWithPatches(app, index, selected) {
  let c = app.customize || {}, done = { via: [] };
  if (!index || app.tool !== "morphe" && app.tool !== "revanced")
    return done;
  let prefix = app.tool, select = (name) => {
    let s = selected.find((x) => x.name === name);
    if (!s)
      selected.push(s = { name, options: {} });
    if (!done.via.includes(name))
      done.via.push(name);
    return s;
  }, brand = findPatch(index, "Custom branding", app.packageName), opts = brand?.options || [], nameKey = opts.find((o) => /name/i.test(o.key))?.key, iconKey = opts.find((o) => /custom ?icon/i.test(o.key))?.key, fg = c.icon?.path?.replace(/\.png$/, "-fg.png"), canIcon = Boolean(c.icon && iconKey && fg && existsSync3(fg)), chosen = selected.some((x) => x.name === "Custom branding"), appIconKey = opts.find((o) => /^appIcon$/i.test(o.key))?.key;
  if (brand && chosen && !canIcon && !appIconKey && !(c.name && nameKey))
    selected.splice(selected.findIndex((x) => x.name === "Custom branding"), 1), info("Skipping Custom branding: without a custom name or icon it would only replace the app icon"), chosen = !1;
  if (brand && chosen && !canIcon && !appIconKey)
    warn("Custom branding replaces the app icon with the patcher's own; set an icon under Name & icon to choose it yourself");
  if (brand && chosen && !canIcon && appIconKey) {
    let s = selected.find((x) => x.name === "Custom branding");
    if (s.options[appIconKey] === void 0 || s.options[appIconKey] === null || s.options[appIconKey] === "")
      s.options[appIconKey] = "original", info("Custom branding: keeping the original app icon");
  }
  if (brand && (chosen || canIcon || c.name && nameKey && appIconKey)) {
    if (!chosen && !canIcon && appIconKey)
      select("Custom branding").options[appIconKey] = "original";
    if (c.name && nameKey)
      select("Custom branding").options[nameKey] = c.name, done.name = !0;
    if (canIcon) {
      let dir = `${WORK}/branding`;
      rmSync2(dir, { recursive: !0, force: !0 });
      let bg = readJson(c.icon.path.replace(/\.png$/, ".json"), {}).background || "#FFFFFF", jobs = [];
      for (let [d, px] of DENSITIES)
        mkdirSync4(`${dir}/mipmap-${d}`, { recursive: !0 }), jobs.push(`${dir}/mipmap-${d}/${prefix}_adaptive_foreground_custom.png`, String(px)), writeFileSync2(`${dir}/mipmap-${d}/${prefix}_adaptive_background_custom.png`, solidPng(px, bg));
      await resizePng(fg, jobs);
      let s = select("Custom branding");
      if (s.options[iconKey] = resolve(dir), appIconKey)
        s.options[appIconKey] = "custom";
      done.icon = !0;
    }
  }
  let branded = selected.find((x) => x.name === "Custom branding"), label = readJson(`${WORK}/input.json`, {}).label;
  if (brand && branded && nameKey && !branded.options[nameKey] && label)
    branded.options[nameKey] = label, info(`Custom branding: keeping the original name "${label}"`);
  let pkgPatch = c.packageName && c.packageName !== app.packageName ? findPatch(index, app.tool === "morphe" ? "Clone app" : "Change package name", app.packageName) : null, pkgKey = pkgPatch?.options?.find((o) => /package/i.test(o.key))?.key;
  if (pkgPatch && pkgKey) {
    let s = select(pkgPatch.name);
    s.options[pkgKey] = c.packageName;
    for (let o of pkgPatch.options || [])
      if (/providers|permissions/i.test(o.key) && s.options[o.key] === void 0)
        s.options[o.key] = !0;
    done.packageName = !0;
  }
  if (done.name || done.icon || done.packageName) {
    let what = [done.name && "name", done.icon && "icon", done.packageName && "package name"].filter(Boolean).join(", ");
    info(`Applying your ${what} with ${done.via.join(" + ")} (no apktool round trip needed)`);
  }
  return done;
}
function patchArgs(tool, bundles) {
  let args = [];
  for (let b of bundles) {
    args.push("-p", b.file, ...tool === "revanced" ? ["-b"] : []);
    for (let p of b.patches) {
      args.push("-e", p.name);
      for (let [k, v] of Object.entries(p.options || {}))
        if (v !== void 0 && v !== "" && v !== null)
          args.push(`-O${k}=${optionArg(v)}`);
    }
  }
  return args;
}
function notApplied(tool, output, wanted) {
  let re = tool === "morphe" ? /^INFO: Applied: (.+?)\s*$/gm : /^INFO: "(.+)" succeeded\s*$/gm, done = new Set([...output.matchAll(re)].map((m) => m[1]));
  return [...new Set(wanted)].filter((n) => !done.has(n.trim()));
}
function blamesVersion(output) {
  if (/OutOfMemoryError|No space left on device|OptionException|option value (?:is required|\S+ is invalid)|AaptException|brut\./i.test(output))
    return !1;
  return /incompatible with|Failed to match|fingerprint|Required value was null|NoSuchElementException|IndexOutOfBoundsException|NullPointerException|could(?: not|n't) find|not found/i.test(output);
}
async function patch(appId) {
  let cfg = loadConfig(), app = getApp(cfg, appId), p = loadPlan(), input = `${WORK}/current.apk`, out = `${WORK}/patched.apk`;
  if (app.tool === "none")
    return log("No patching tool selected — skipping");
  let custom = app.customPatches.filter((c) => c.enabled);
  if (app.tool === "lspatch") {
    let jar = await fetchCli("lspatch"), ps = patchSourceFor(cfg, app), index = ps ? await loadIndex(ps) : null, mods = [], i = 0;
    for (let sel of app.patches) {
      let repo = findPatch(index, sel.name, app.packageName)?.module?.repo || sel.name;
      mods.push(await moduleApk(repo, `${WORK}/modules/m${i++}.apk`));
    }
    for (let c of custom)
      mods.push(await moduleApk(c.url, `${WORK}/modules/m${i++}.apk`));
    if (!mods.length)
      warn("No Xposed modules selected; LSPatch will only add the loader");
    let outDir = `${WORK}/lspatch-out`;
    rmSync2(outDir, { recursive: !0, force: !0 }), await run("java", ["-jar", jar, input, "-l", "2", "-f", "-o", outDir, ...mods.flatMap((m) => ["-m", m])]);
    let f = readdirSync(outDir).find((n) => n.endsWith(".apk"));
    if (!f)
      throw Error("LSPatch produced no output");
    renameSync(join2(outDir, f), out);
  } else {
    let ps = patchSourceFor(cfg, app);
    if (!ps)
      throw Error(`No ${app.tool} patch source configured`);
    let cli = await fetchCli(app.tool), main = await fetchBundle(ps, p.bundleUrl && p.patchVersion ? { url: p.bundleUrl, version: p.patchVersion } : void 0), bundles = [{ file: main.file, patches: [] }];
    for (let c of custom) {
      let { file } = await fetchBundle({ tool: app.tool, url: c.url, id: c.id }), b = bundles.find((x) => x.file === file);
      if (!b)
        bundles.push(b = { file, patches: [] });
      b.patches.push(...((c.patchNames?.length) ? c.patchNames : [c.name]).map((name) => ({ name })));
    }
    let index = await loadIndex(ps), selected = app.patches.map((x) => ({ name: findPatch(index, x.name, app.packageName)?.name ?? x.name, options: { ...x.options || {} } })), handled = await brandWithPatches(app, index, selected);
    bundles[0].patches.unshift(...selected), writeJson(`${WORK}/branding.json`, handled);
    let args = ["-jar", cli, "patch", ...patchArgs(app.tool, bundles), "--exclusive"], wanted = bundles.flatMap((b) => b.patches.map((x) => x.name)), listed = app.patches.every((x) => {
      let def = findPatch(index, x.name, app.packageName), v = def && versionsFor(def, app.packageName);
      return !v || p.version && v.includes(p.version);
    });
    if (app.pin || app.tool === "morphe" && listed)
      args.push("-f");
    if (app.tool === "morphe")
      args.push("--continue-on-error");
    args.push("-o", out, "-t", `${WORK}/tmp`, input), log(`Applying ${wanted.length} patches with ${ps.name} ${main.version}`);
    let output = await run("java", args).catch((e) => {
      if (/^(?:SEVERE|ERROR): (?:Failed: |".+" failed)/m.test(e.output || ""))
        return e.output;
      throw e;
    }), missing = notApplied(app.tool, output, wanted);
    if (missing.length) {
      let names = `${missing.length} of ${wanted.length} patches were not applied: ${missing.slice(0, 8).join(", ")}${missing.length > 8 ? ", …" : ""}`, version = blamesVersion(output);
      throw Object.assign(Error(version ? `${names}. They probably don't fit version ${p.version || "of the app"}` : names), { suspect: version ? "version" : "other" });
    }
    ok(`All ${wanted.length} patches applied`);
  }
  if (!existsSync3(out))
    throw Error("Patching produced no APK");
  let wish = app.customize?.packageName;
  if (wish && readJson(`${WORK}/branding.json`, {}).packageName) {
    let got = (await apkInfo(out)).packageName;
    if (got === app.packageName)
      throw Error(`The app is still called ${got}, not ${wish}`);
    if (got !== wish)
      info(`The package is called ${got}: the patches need it that way for the Google sign-in`);
  }
  ok(`Patched APK ready (${(statSync(out).size / 1048576).toFixed(1)} MB)`), copyFileSync2(out, `${WORK}/current.apk`), writeJson(`${WORK}/patched.json`, { patchVersion: p.patchVersion });
}
var xmlEscape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "\\'");
function rewriteManifest(xml, opts) {
  let m = xml;
  if (opts.label) {
    let label = xmlEscape(opts.label);
    m = m.replace(/<application\b[^>]*>/, (tag) => /android:label=/.test(tag) ? tag.replace(/android:label="[^"]*"/, `android:label="${label}"`) : tag.replace("<application", `<application android:label="${label}"`)), m = m.replace(/<(activity|activity-alias)\b([^>]*)>([\s\S]*?)<\/\1>/g, (whole, tag, attrs, body) => {
      if (!/android\.intent\.category\.LAUNCHER/.test(body))
        return whole;
      let a = /android:label=/.test(attrs) ? attrs.replace(/android:label="[^"]*"/, `android:label="${label}"`) : `${attrs} android:label="${label}"`;
      return `<${tag}${a}>${body}</${tag}>`;
    });
  }
  if (opts.icon) {
    let setIcon = (tag) => {
      let t = tag;
      return t = /android:icon=/.test(t) ? t.replace(/android:icon="[^"]*"/, 'android:icon="@mipmap/relevance_icon"') : t.replace(/^<(\S+)/, '<$1 android:icon="@mipmap/relevance_icon"'), t = /android:roundIcon=/.test(t) ? t.replace(/android:roundIcon="[^"]*"/, 'android:roundIcon="@mipmap/relevance_icon"') : t, t;
    };
    m = m.replace(/<application\b[^>]*>/, setIcon), m = m.replace(/<(activity|activity-alias)\b[^>]*android:icon="[^"]*"[^>]*>/g, setIcon);
  }
  if (opts.newPkg && opts.newPkg !== opts.oldPkg) {
    let { oldPkg: oldP, newPkg: newP } = opts;
    m = m.replace(/(<(?:activity|activity-alias|service|receiver|provider|application|instrumentation)\b[^>]*?android:(?:name|targetActivity|backupAgent)=")\.([^"]+)"/g, `$1${oldP}.$2"`), m = m.replace(/(<(?:activity|activity-alias|service|receiver|provider|application)\b[^>]*?android:(?:name|targetActivity)=")\.([^"]+)"/g, `$1${oldP}.$2"`), m = m.replace(/(<manifest\b[^>]*?\spackage=")[^"]+"/, `$1${newP}"`), m = m.replace(/android:authorities="([^"]*)"/g, (_, v) => `android:authorities="${v.split(";").map((a) => a.startsWith(oldP) ? newP + a.slice(oldP.length) : `${newP}.${a}`).join(";")}"`);
    let perms = [...m.matchAll(/<permission\b[^>]*android:name="([^"]+)"/g)].map((x) => x[1]);
    for (let perm of perms) {
      let np = perm.startsWith(oldP) ? newP + perm.slice(oldP.length) : `${newP}.${perm}`;
      m = m.split(`"${perm}"`).join(`"${np}"`);
    }
    m = m.replace(/android:taskAffinity="([^"]*)"/g, (_, v) => `android:taskAffinity="${v.startsWith(oldP) ? newP + v.slice(oldP.length) : v}"`);
  }
  return m;
}
function invalidQualifierDirs(resDir) {
  if (!existsSync3(resDir))
    return [];
  return readdirSync(resDir).filter((d) => d.split("-").slice(1).some((q) => /^(mcc|mnc)\d{4,}$/.test(q)));
}
function dropConfigs(resDir, dirs) {
  if (!dirs.length)
    return;
  for (let d of dirs)
    rmSync2(join2(resDir, d), { recursive: !0, force: !0 });
  warn(`Dropped ${dirs.length} resource folder${dirs.length === 1 ? "" : "s"} for configurations no device can have (${dirs.slice(0, 4).join(", ")}${dirs.length > 4 ? ", …" : ""})`);
}
async function editCompiled(change) {
  let apk = resolve(`${WORK}/current.apk`), tmp = `${WORK}/manifest-edit`;
  rmSync2(tmp, { recursive: !0, force: !0 }), mkdirSync4(tmp, { recursive: !0 }), await run("python3", ["-I", "-c", 'import sys,zipfile;open(sys.argv[2],"wb").write(zipfile.ZipFile(sys.argv[1]).read("AndroidManifest.xml"))', apk, `${tmp}/AndroidManifest.xml`], { quiet: !0 });
  let r = editManifest(readFileSync3(`${tmp}/AndroidManifest.xml`), change);
  if (writeFileSync2(`${tmp}/AndroidManifest.xml`, r.bytes), await run("zip", ["-q", apk, "AndroidManifest.xml"], { cwd: tmp, quiet: !0 }), change.packageName && change.packageName !== r.oldPackage) {
    let table = `${tmp}/resources.arsc`;
    await run("python3", ["-I", "-c", 'import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);n="resources.arsc";open(sys.argv[2],"wb").write(z.read(n) if n in z.namelist() else b"")', apk, table], { quiet: !0 });
    let renamed = statSync(table).size ? renameTable(readFileSync3(table), r.oldPackage, change.packageName) : null;
    if (renamed)
      writeFileSync2(table, renamed), await run("zip", ["-q", "-0", apk, "resources.arsc"], { cwd: tmp, quiet: !0 }), r.changes.push("resources moved to the new package name");
  }
  for (let ch of r.changes)
    ok(ch.charAt(0).toUpperCase() + ch.slice(1));
  return apkInfo(apk);
}
function lastBuild(appId, packageName) {
  let cur = loadState(appId).current;
  return cur?.apk.startsWith(`${packageName}_`) ? cur : null;
}
async function raiseVersionCode(appId) {
  let meta = await apkInfo(`${WORK}/current.apk`), { code } = nextVersionCode(meta.versionCode, meta.versionName, lastBuild(appId, meta.packageName));
  if (code === meta.versionCode)
    return;
  let after = await editCompiled({ versionCode: code });
  if (after.versionCode !== code)
    throw Error(`Manifest edit failed: version code is ${after.versionCode}, not ${code}`);
}
async function customize(appId) {
  let cfg = loadConfig(), app = getApp(cfg, appId), handled = readJson(`${WORK}/branding.json`, {}), all = app.customize || {}, c = { name: handled.name ? void 0 : all.name, packageName: handled.packageName ? void 0 : all.packageName, icon: handled.icon ? void 0 : all.icon };
  if (!c.name && !c.packageName && !c.icon) {
    if (handled.via?.length)
      return ok(`Name, icon and package were already applied by ${handled.via.join(" + ")} — nothing left to decompile`);
    return log("No basic modifications — skipping");
  }
  if (handled.via?.length)
    info(`${handled.via.join(" + ")} took care of part of it`);
  if (!c.icon) {
    info("Editing the compiled manifest (no decompile needed)");
    let after = await editCompiled({ packageName: c.packageName, label: c.name });
    if (c.packageName && after.packageName !== c.packageName)
      throw Error(`Manifest edit failed: package is ${after.packageName}`);
    return ok("Customized APK ready");
  }
  let apktool = await fetchCli("apktool"), dec = `${WORK}/decoded`;
  rmSync2(dec, { recursive: !0, force: !0 }), info("Decompiling resources (code stays untouched)"), await run("java", ["-jar", apktool, "d", "-f", "-s", "-o", dec, `${WORK}/current.apk`]);
  let meta = readJson(`${WORK}/input.json`, { packageName: app.packageName }), manifestPath = join2(dec, "AndroidManifest.xml"), xml = readFileSync3(manifestPath, "utf8"), curPkg = xml.match(/<manifest\b[^>]*package="([^"]+)"/)?.[1] || meta.packageName, resDir = join2(dec, "res");
  for (let d of existsSync3(resDir) ? readdirSync(resDir) : []) {
    let dir = join2(resDir, d);
    for (let f of readdirSync(dir))
      if (f.startsWith("relevance_icon"))
        rmSync2(join2(dir, f));
      else if (d.startsWith("values") && f.endsWith(".xml") && f !== "public.xml") {
        let t = readFileSync3(join2(dir, f), "utf8"), n = t.replace(/^\s*<(color|drawable|mipmap)\s+name="relevance_icon[^"]*"[^>]*(?:\/>|>[^<]*<\/\1>)\s*$/gm, "");
        if (n !== t)
          writeFileSync2(join2(dir, f), n);
      }
  }
  if (c.icon) {
    let iconFile = c.icon.path;
    if (!existsSync3(iconFile))
      throw Error(`Icon ${iconFile} not found in repository`);
    for (let d of ["mipmap-xxxhdpi", "mipmap-anydpi-v26", "values"])
      mkdirSync4(join2(dec, "res", d), { recursive: !0 });
    copyFileSync2(iconFile, join2(dec, "res/mipmap-xxxhdpi/relevance_icon_legacy.png"));
    let fg = iconFile.replace(/\.png$/, "-fg.png");
    if (existsSync3(fg)) {
      copyFileSync2(fg, join2(dec, "res/mipmap-xxxhdpi/relevance_icon_fg.png"));
      let bg = readJson(iconFile.replace(/\.png$/, ".json"), {}).background || "#FFFFFF";
      writeFileSync2(join2(dec, "res/values/relevance_icon.xml"), `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <color name="relevance_icon_bg">${bg}</color>
</resources>
`), writeFileSync2(join2(dec, "res/mipmap-anydpi-v26/relevance_icon.xml"), `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@color/relevance_icon_bg"/>
  <foreground android:drawable="@mipmap/relevance_icon_fg"/>
</adaptive-icon>
`), copyFileSync2(iconFile, join2(dec, "res/mipmap-xxxhdpi/relevance_icon.png")), rmSync2(join2(dec, "res/mipmap-xxxhdpi/relevance_icon_legacy.png"));
    } else
      renameSync(join2(dec, "res/mipmap-xxxhdpi/relevance_icon_legacy.png"), join2(dec, "res/mipmap-xxxhdpi/relevance_icon.png"));
    ok("Installed the new launcher icon");
  }
  let next = rewriteManifest(xml, { oldPkg: curPkg, newPkg: c.packageName, label: c.name, icon: Boolean(c.icon) });
  if (writeFileSync2(manifestPath, next), c.name)
    ok(`Renamed the app to "${c.name}"`);
  if (c.packageName && c.packageName !== curPkg)
    ok(`Package name ${curPkg} → ${c.packageName}`);
  info("Rebuilding APK"), dropConfigs(resDir, invalidQualifierDirs(resDir));
  try {
    await run("java", ["-jar", apktool, "b", "-o", `${WORK}/customized.apk`, dec]);
  } catch (e) {
    let bad = [...new Set([...String(e.output || "").matchAll(/res\/([^/\s]+)\/[^:\s]+: error: invalid configuration/g)].map((m) => m[1]))];
    if (!bad.length)
      throw e;
    dropConfigs(resDir, bad), info("Rebuilding APK again"), await run("java", ["-jar", apktool, "b", "-o", `${WORK}/customized.apk`, dec]);
  }
  if (copyFileSync2(`${WORK}/customized.apk`, `${WORK}/current.apk`), c.packageName && (await apkInfo(`${WORK}/current.apk`)).packageName !== c.packageName)
    await editCompiled({ packageName: c.packageName });
  ok("Customized APK ready");
}
async function sign(appId) {
  let bt = buildTools(), alias = loadConfig().settings.signing?.alias || env.RELEVANCE_KEY_ALIAS || "relevance", ks = `${WORK}/keystore.p12`;
  if (!env.RELEVANCE_KEYSTORE)
    throw Error("Signing key secret RELEVANCE_KEYSTORE is missing — open Relevance settings to set it up");
  writeFileSync2(ks, Buffer.from(env.RELEVANCE_KEYSTORE, "base64")), await raiseVersionCode(appId);
  let aligned = `${WORK}/aligned.apk`, signed = `${WORK}/signed.apk`;
  info("Aligning"), await run(join2(bt, "zipalign"), ["-p", "-f", "4", `${WORK}/current.apk`, aligned], { quiet: !0 }), info("Signing with your repository key (v1 + v2 + v3)"), await run(join2(bt, "apksigner"), [
    "sign",
    "--ks",
    ks,
    "--ks-type",
    "PKCS12",
    "--ks-pass",
    "env:RELEVANCE_KEYSTORE_PASSWORD",
    "--key-pass",
    "env:RELEVANCE_KEYSTORE_PASSWORD",
    "--ks-key-alias",
    alias,
    "--v1-signing-enabled",
    "true",
    "--v2-signing-enabled",
    "true",
    "--v3-signing-enabled",
    "true",
    "--out",
    signed,
    aligned
  ]);
  let fp = (await run(join2(bt, "apksigner"), ["verify", "--print-certs", signed], { quiet: !0 })).match(/SHA-256 digest: ([0-9a-f]+)/)?.[1];
  ok(`Signed${fp ? ` — certificate ${fp.slice(0, 16)}…` : ""}`), copyFileSync2(signed, `${WORK}/current.apk`), rmSync2(ks);
}
async function uploadAsset(uploadUrl, file, name) {
  let url = uploadUrl.replace(/\{.*\}$/, "") + `?name=${encodeURIComponent(name)}`, body = readFileSync3(file), r = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      "Content-Type": "application/vnd.android.package-archive",
      "Content-Length": String(body.length),
      Accept: "application/vnd.github+json"
    },
    body
  });
  if (!r.ok)
    throw Error(`Asset upload failed: ${r.status} ${await r.text()}`);
  return await r.json();
}
async function publish(appId) {
  let cfg = loadConfig(), app = getApp(cfg, appId), p = loadPlan(), file = `${WORK}/current.apk`, meta = await apkInfo(file), size = statSync(file).size, sha256 = createHash2("sha256").update(readFileSync3(file)).digest("hex"), tag = `${app.id}-${meta.versionName.replace(/[^\w.-]/g, "_")}-${p.configHash.slice(0, 6)}`, apkName = `${meta.packageName}_${meta.versionCode}_${p.configHash.slice(0, 6)}.apk`;
  info(`Publishing ${apkName} as release ${tag}`);
  let before = lastBuild(appId, meta.packageName), reinstall = Boolean(before?.versionCode && meta.versionCode < before.versionCode), patchList = app.tool === "none" ? [] : app.patches.map((x) => `- ${x.name}`), body = [
    `Built by Relevance from ${app.source.type} — ${app.tool === "none" ? "unmodified" : `patched with ${app.tool}`}.`,
    "",
    ...reinstall ? ["**Uninstall the app before you install this build.** Its version number is lower than the last one, so Android refuses it as an update.", ""] : [],
    ...patchList.length ? ["**Patches**", ...patchList, ""] : [],
    `SHA-256: \`${sha256}\``
  ].join(`
`), rel;
  try {
    rel = await ghApi(`/repos/${REPO}/releases/tags/${encodeURIComponent(tag)}`);
    for (let a of rel.assets)
      await ghApi(`/repos/${REPO}/releases/assets/${a.id}`, { method: "DELETE" });
    await ghApi(`/repos/${REPO}/releases/${rel.id}`, { method: "PATCH", body: JSON.stringify({ body }) });
  } catch {
    rel = await ghApi(`/repos/${REPO}/releases`, {
      method: "POST",
      body: JSON.stringify({
        tag_name: tag,
        name: `${app.customize?.name || app.name} ${meta.versionName}`,
        body,
        make_latest: "false"
      })
    });
  }
  let asset = await uploadAsset(rel.upload_url, file, apkName);
  ok(`Uploaded ${(size / 1048576).toFixed(1)} MB`);
  let entry = {
    version: meta.versionName,
    versionCode: meta.versionCode,
    tag,
    date: (/* @__PURE__ */ new Date()).toISOString(),
    size,
    sha256,
    apk: apkName,
    url: asset.browser_download_url,
    patches: app.tool === "none" ? [] : [...app.patches.map((x) => x.name), ...app.customPatches.filter((c) => c.enabled).map((c) => c.name)],
    tool: app.tool,
    patchVersion: p.patchVersion,
    sourceVersion: p.version || meta.versionName
  }, started = new Date(p.startedAt).getTime();
  return await updateState(appId, (s) => {
    s.status = "ok", s.current = entry, s.configHash = p.configHash, s.patchVersion = p.patchVersion, s.attention = null, delete s.notice, delete s.failed, s.releases = [entry, ...(s.releases || []).filter((r) => r.tag !== tag)];
    let h = s.history.find((x) => x.runId === RUN_ID);
    if (h)
      Object.assign(h, { status: "success", version: meta.versionName, durationMs: Date.now() - started });
  }, `relevance: published ${app.name} ${meta.versionName}`), ok(`${app.customize?.name || app.name} ${meta.versionName} is live`), { reinstall };
}
async function tellReinstall(appId) {
  let cfg = loadConfig(), app = getApp(cfg, appId), st = loadState(appId), name = app.customize?.name || app.name, message = `${name} ${st.current?.version} is published, but phones that have the last build can't update to it: that one had a higher version number. Uninstall ${name} once and install it again. Later updates install normally.`;
  await notify(cfg, app, { ...st, attention: { kind: "reinstall", message, at: (/* @__PURE__ */ new Date()).toISOString() } });
}
async function finishSkipped(appId) {
  await updateState(appId, (s) => {
    s.status = s.current ? "ok" : "never";
    let h = s.history.find((x) => x.runId === RUN_ID);
    if (h)
      h.status = "skipped";
  }, "relevance: nothing to build");
}
async function fail(appId, opts) {
  let cfg = loadConfig(), app = cfg.apps.find((a) => a.id === appId), p = loadPlan(), errFile = `${WORK}/error.json`, err = readJson(errFile, {}), message = opts.error || err.message || "The build failed — open the build log for details";
  if (opts.cancelled) {
    await updateState(appId, (s) => {
      s.status = s.current ? "ok" : "never";
      let h = s.history.find((x) => x.runId === RUN_ID);
      if (h)
        h.status = "cancelled";
    }, "relevance: build cancelled");
    return;
  }
  let kind = err.attention || "build-failed", attempt = readJson(`${WORK}/attempt.json`, {}), version = p?.version || attempt.version || void 0, notice = `${kind}:${version || ""}`, known = loadState(appId).notice === notice, st = await updateState(appId, (s) => {
    if (s.status = kind === "build-failed" ? "failed" : "needs-review", s.notice = notice, attempt.key)
      s.failed = { key: attempt.key, kind, count: (s.failed?.key === attempt.key ? s.failed.count : 0) + 1 };
    s.attention = {
      kind,
      message: kind === "build-failed" ? `Building ${version ? "version " + version : "the update"} failed${err.step ? ` during "${err.step}"` : ""}.${s.current ? " The last good build stays published." : ""}` : message,
      at: (/* @__PURE__ */ new Date()).toISOString(),
      version,
      details: [message],
      ...err.suspect ? { suspect: err.suspect } : {}
    };
    let h = s.history.find((x) => x.runId === RUN_ID);
    if (h)
      Object.assign(h, { status: "failure", error: message });
    else
      s.history.unshift({ runId: RUN_ID, status: "failure", at: (/* @__PURE__ */ new Date()).toISOString(), trigger: "manual", error: message, version });
  }, `relevance: ${app?.name || appId} needs attention`);
  if (app && !known)
    await notify(cfg, app, st);
}
function recordError(step, e) {
  let attention = e?.attention;
  writeJson(`${WORK}/error.json`, { step, message: shortErr(e), attention, suspect: e?.suspect });
}

// engine/check.ts
import { writeFileSync as writeFileSync3, mkdirSync as mkdirSync5 } from "node:fs";
async function indexCustomSources() {
  let cfg = loadConfig();
  for (let src of cfg.patchSources.filter((s) => !s.builtin))
    try {
      info(`Indexing ${src.name}`);
      let idx = await indexSource(src);
      await putFile(`.relevance/index/${src.id}.json`, () => JSON.stringify(idx, null, 1) + `
`, `relevance: index ${src.name} ${idx.version}`), mkdirSync5(".relevance/index", { recursive: !0 }), writeFileSync3(`.relevance/index/${src.id}.json`, JSON.stringify(idx)), ok(`${src.name}: ${idx.patches.length} patches (${idx.version})`);
    } catch (e) {
      warn(`Could not index ${src.name}: ${shortErr(e)}`);
    }
}
async function indexBuiltin(outDir) {
  mkdirSync5(outDir, { recursive: !0 });
  for (let src of BUILTIN_SOURCES)
    try {
      let idx = await indexSource(src);
      writeFileSync3(`${outDir}/${src.id}.json`, JSON.stringify(idx)), ok(`${src.name}: ${idx.patches.length} entries (${idx.version})`);
    } catch (e) {
      warn(`Could not index ${src.name}: ${shortErr(e)}`);
      let old = await fetch(`${INDEX_BASE}/${src.id}.json`).then((r) => r.ok ? r.text() : null).catch(() => null);
      if (old)
        writeFileSync3(`${outDir}/${src.id}.json`, old);
    }
}
var GIVE_UP_AFTER = 3, TELL_AFTER = 259200000;
async function hold(cfg, app, kind, what, message, details) {
  warn(`${app.name}: ${message}`);
  let notice = `${kind}:${what}`;
  if (loadState(app.id).notice === notice)
    return;
  let st = await updateState(app.id, (s) => {
    s.status = "needs-review", s.notice = notice, s.attention = { kind, message, at: (/* @__PURE__ */ new Date()).toISOString(), details };
  }, `relevance: ${app.name} needs attention`);
  await notify(cfg, app, st);
}
async function checkUpdates(only) {
  await indexCustomSources();
  let cfg = loadConfig(), toBuild = [];
  for (let app of cfg.apps) {
    if (only && app.id !== only)
      continue;
    if (!app.enabled)
      continue;
    let st = loadState(app.id), hash = await configHash(app);
    try {
      info(`Checking ${app.name}`);
      let ps = patchSourceFor(cfg, app), index = ps && app.tool !== "lspatch" ? await loadIndex(ps) : null;
      if (index) {
        let missing = app.patches.filter((p) => !findPatch(index, p.name, app.packageName)).map((p) => p.name);
        if (missing.length) {
          let msg = missingText(index, missing, app.packageName);
          await hold(cfg, app, "selection-changed", missing.join(", "), msg, missing);
          continue;
        }
      }
      let available = null, latest, auto = sourceAutoUpdates(app.source.type);
      if (auto) {
        let sv = await sourceVersions(app);
        available = sv.versions, latest = sv.latest;
      }
      let t = await chooseTarget(app, index, available, st), target = t.target;
      if (!target && auto)
        target = (await sourceDownload(app, null)).version || null;
      let changed = !st.current || st.configHash !== hash || index && st.patchVersion !== index.version || auto && target && target !== (st.current.sourceVersion ?? st.current.version);
      if (await updateState(app.id, (s) => {
        if (s.checkedAt = (/* @__PURE__ */ new Date()).toISOString(), s.latestAvailable = latest, s.targetVersion = target || void 0, delete s.checkFailingSince, s.attention && (!changed && !t.conflict || s.attention.kind === "check-failed"))
          s.attention = null, s.status = s.current ? "ok" : "never", delete s.notice;
      }, `relevance: checked ${app.name}`), st.attention && !changed && !t.conflict)
        await resolveIssues(app, "the app is up to date again");
      if (t.conflict) {
        await hold(cfg, app, "no-compatible-version", "conflict", `${t.reason}, so there is nothing to update to.`);
        continue;
      }
      if (changed && wouldDowngrade(st, target, hash, app.pin)) {
        await hold(cfg, app, "no-compatible-version", target, downgradeText(app.name, target, st, index?.name || "The source"));
        continue;
      }
      if (changed && target && available && !available.includes(target) && ["apkpure", "fdroid"].includes(app.source.type)) {
        await hold(cfg, app, "no-compatible-version", target, `${index?.name || "Your setup"} needs ${app.name} ${target}, which the source doesn't offer. The build starts by itself once it does.`);
        continue;
      }
      let f = st.failed, repeat = f?.key === attemptKey(target, available, index?.version, hash);
      if (changed && repeat && (f.kind !== "build-failed" || f.count >= GIVE_UP_AFTER))
        warn(`${app.name}: building ${target ?? "the latest version"} failed before and nothing changed since`);
      else if (changed)
        log(`→ ${app.name}: build ${target ?? "latest"} (current ${st.current?.version ?? "none"})${repeat ? ", trying again after a failed build" : ""}`), toBuild.push(app.id);
      else
        ok(`${app.name} is up to date (${st.current?.version ?? "—"})`);
    } catch (e) {
      warn(`${app.name}: ${shortErr(e)}`);
      let since = st.checkFailingSince || (/* @__PURE__ */ new Date()).toISOString();
      if (!st.checkFailingSince)
        await updateState(app.id, (s) => void (s.checkFailingSince = since), `relevance: could not check ${app.name}`);
      else if (Date.now() - Date.parse(since) >= TELL_AFTER)
        await hold(cfg, app, "check-failed", since, `Looking for updates has failed since ${since.slice(0, 10)}: ${shortErr(e)}`);
    }
  }
  for (let id of toBuild)
    await ghApi(`/repos/${REPO}/actions/workflows/relevance-build.yml/dispatches`, {
      method: "POST",
      body: JSON.stringify({ ref: env.GITHUB_REF_NAME || "main", inputs: { app: id, trigger: "schedule", force: "false" } })
    }), ok(`Queued a build for ${id}`);
  if (!toBuild.length)
    ok("Everything is up to date");
}

// shared/companions.ts
var GONE = /^https:\/\/raw\.githubusercontent\.com\/MorpheApp\/MicroG-RE\/.*\/ic_app\.png$/;
function sourceIcon(app) {
  if (app.iconUrl && !GONE.test(app.iconUrl))
    return app.iconUrl;
  if (/MorpheApp\/MicroG-RE/i.test(app.source.url))
    return "https://relevance.digga.pw/companions/microg-re.png";
  if (/ReVanced\/GmsCore/i.test(app.source.url))
    return "https://raw.githubusercontent.com/ReVanced/GmsCore/main/play-services-core/src/main/res/mipmap-xxxhdpi/ic_app.png";
  return;
}

// engine/site.ts
import { copyFileSync as copyFileSync3, existsSync as existsSync4, mkdirSync as mkdirSync6, readdirSync as readdirSync2, rmSync as rmSync3, statSync as statSync2, writeFileSync as writeFileSync4 } from "node:fs";
import { join as join3 } from "node:path";

// shared/store.ts
function storePath(repo, appId) {
  return `/store/${repo}${appId ? `/${encodeURIComponent(appId)}` : ""}`;
}
function pagesUrlFor(cfg, fullName) {
  let domain = cfg.settings.store?.domain;
  if (domain)
    return `https://${domain.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;
  let [owner, repo] = fullName.split("/");
  if (repo.toLowerCase() === `${owner.toLowerCase()}.github.io`)
    return `https://${repo.toLowerCase()}`;
  return `https://${owner.toLowerCase()}.github.io/${repo}`;
}
function finalPackage(app, st) {
  return st.current?.apk.match(/^(.+?)(?:_\d+_[0-9a-f]+)?\.apk$/)?.[1] || app.customize?.packageName || app.packageName;
}

// engine/site.ts
var OUT = "_site", KEEP_IN_FDROID = Number(env.RELEVANCE_FDROID_KEEP || 3), esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function redirect(to, title) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="robots" content="noindex"><link rel="canonical" href="${esc(to)}">
<meta http-equiv="refresh" content="0; url=${esc(to)}"></head>
<body style="font:16px system-ui;padding:40px;background:#fcf2e6;color:#3b281c"><p>This store has moved: <a href="${esc(to)}">${esc(to)}</a></p></body></html>
`;
}
function sanitizeHtml(html) {
  return html.replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "").replace(/\son\w+="[^"]*"/gi, "").replace(/javascript:/gi, "").replace(/<(?!\/?(p|br|b|strong|i|em|s|code|a|ul|ol|li|blockquote|h3|h4)\b)[^>]+>/gi, "");
}
function htmlToFdroid(html) {
  return sanitizeHtml(html).replace(/<\/?(h3|h4)>/g, (t) => t.startsWith("</") ? "</b></p>" : "<p><b>").replace(/<s>|<\/s>|<\/?code>/g, "");
}
function displayName(app) {
  return app.customize?.name || app.name;
}
async function buildSite() {
  let cfg = loadConfig(), url = pagesUrlFor(cfg, REPO);
  rmSync3(OUT, { recursive: !0, force: !0 }), mkdirSync6(OUT, { recursive: !0 });
  let fd = "fdroid-work";
  rmSync3(fd, { recursive: !0, force: !0 }), mkdirSync6(`${fd}/repo`, { recursive: !0 }), mkdirSync6(`${fd}/metadata`, { recursive: !0 });
  let apps = cfg.apps.map((a) => ({ app: a, st: loadState(a.id) })).filter(({ st }) => st.releases?.length);
  info(`Publishing ${apps.length} app(s) → ${url}`);
  for (let { app, st } of apps) {
    let pkg = finalPackage(app, st);
    for (let r of st.releases.slice(0, KEEP_IN_FDROID))
      try {
        await download(r.url, `${fd}/repo/${r.apk}`, REPO && env.GITHUB_TOKEN ? {} : {});
      } catch (e) {
        warn(`Skipping ${r.apk}: ${e.message}`);
      }
    let desc = (cfg.settings.notifications?.fdroid && st.attention ? `<p><b>⚠ ${esc(heldBackText(st.attention.kind))}</b></p>` : "") + htmlToFdroid(app.listing?.description || `<p>${esc(app.listing?.summary || app.name)}</p>`), patches = st.current?.patches?.length ? `<p><b>Patches applied</b></p><ul>${st.current.patches.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : "", yml = [
      "Categories:",
      `  - ${JSON.stringify(app.listing?.category || "System")}`,
      "License: Unknown",
      `Name: ${JSON.stringify(displayName(app))}`,
      `Summary: ${JSON.stringify((app.listing?.summary || displayName(app)).slice(0, 80))}`,
      `Description: ${JSON.stringify(desc + patches)}`,
      ...app.listing?.website ? [`WebSite: ${JSON.stringify(app.listing.website)}`] : [],
      `AuthorName: ${JSON.stringify(REPO.split("/")[0])}`,
      `AutoName: ${JSON.stringify(displayName(app))}`,
      ""
    ].join(`
`);
    writeFileSync4(`${fd}/metadata/${pkg}.yml`, yml);
    let loc = `${fd}/metadata/${pkg}/en-US`;
    mkdirSync6(`${loc}/phoneScreenshots`, { recursive: !0 }), await assetTo(app.customize?.icon?.path || sourceIcon(app), `${loc}/icon.png`);
    let i = 1;
    for (let s of app.listing?.screenshots || [])
      await assetTo(s, `${loc}/phoneScreenshots/${i++}.png`);
  }
  let ksB64 = env.RELEVANCE_KEYSTORE;
  if (ksB64) {
    writeFileSync4(`${fd}/keystore.p12`, Buffer.from(ksB64, "base64"));
    let title = cfg.settings.store?.title || `${REPO.split("/")[0]}'s apps`;
    if (await assetTo(`${cfg.settings.relevanceUrl}/icon-512.png`, `${fd}/repo/icons/icon.png`))
      copyFileSync3(`${fd}/repo/icons/icon.png`, `${fd}/icon.png`);
    else
      warn("Could not download the repository icon");
    writeFileSync4(`${fd}/config.yml`, [
      `repo_url: ${url}/fdroid/repo`,
      `repo_name: ${JSON.stringify(title)}`,
      "repo_icon: icon.png",
      `repo_description: ${JSON.stringify(cfg.settings.store?.description || "Apps built with Relevance.")}`,
      "archive_older: 0",
      "keystore: keystore.p12",
      `keystorepass: ${JSON.stringify(env.RELEVANCE_KEYSTORE_PASSWORD || "")}`,
      `keypass: ${JSON.stringify(env.RELEVANCE_KEYSTORE_PASSWORD || "")}`,
      `repo_keyalias: ${JSON.stringify(cfg.settings.signing?.alias || env.RELEVANCE_KEY_ALIAS || "relevance")}`,
      'keydname: "CN=Relevance"',
      "make_current_version_link: false",
      ""
    ].join(`
`));
    try {
      await run("fdroid", ["update", "--pretty", "--use-date-from-apk", "--create-metadata"], { cwd: fd }), rmSync3(`${fd}/keystore.p12`), mkdirSync6(`${OUT}/fdroid`, { recursive: !0 }), await run("cp", ["-r", `${fd}/repo`, `${OUT}/fdroid/repo`], { quiet: !0 }), ok("F-Droid repository index signed and generated");
    } catch (e) {
      warn(`F-Droid index generation failed: ${e.message}`);
    }
  } else
    warn("No signing key available — skipping the F-Droid repository");
  let store = `${cfg.settings.relevanceUrl.replace(/\/$/, "")}${storePath(REPO)}`;
  for (let { app } of apps)
    mkdirSync6(`${OUT}/apps/${app.id}`, { recursive: !0 }), writeFileSync4(`${OUT}/apps/${app.id}/index.html`, redirect(`${store}/${encodeURIComponent(app.id)}`, displayName(app)));
  let title = cfg.settings.store?.title || "My apps";
  writeFileSync4(`${OUT}/index.html`, redirect(store, title)), writeFileSync4(`${OUT}/404.html`, redirect(store, title)), writeFileSync4(`${OUT}/.nojekyll`, ""), log(`Store: ${store}`);
  let total = dirSize(OUT);
  ok(`F-Droid repository published (${formatBytes(total)})`);
}
function dirSize(d) {
  let n = 0;
  for (let f of readdirSync2(d, { withFileTypes: !0 })) {
    let p = join3(d, f.name);
    n += f.isDirectory() ? dirSize(p) : statSync2(p).size;
  }
  return n;
}
async function assetTo(src, dest) {
  if (!src)
    return !1;
  try {
    if (mkdirSync6(join3(dest, ".."), { recursive: !0 }), /^https?:/.test(src))
      await download(src, dest);
    else if (existsSync4(src))
      copyFileSync3(src, dest);
    else
      return !1;
    return !0;
  } catch {
    return !1;
  }
}

// engine/main.ts
var argv = process.argv.slice(2), cmd = argv[0], arg = (k, d = "") => {
  let i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] ?? "" : d;
}, flag = (k) => argv.includes(`--${k}`) && !["false", "0"].includes(arg(k, "true"));
async function main() {
  let relevanceUrl = process.env.RELEVANCE_URL;
  try {
    relevanceUrl ||= loadConfig().settings.relevanceUrl;
  } catch {}
  setRelay(relevanceUrl), setStep(cmd);
  let app = arg("app");
  log(`Relevance engine ${ENGINE_VERSION} · ${cmd}${app ? ` · ${app}` : ""}`), stepStatus("running");
  try {
    switch (cmd) {
      case "plan":
        await plan(app, { force: flag("force"), trigger: arg("trigger", "manual") || "manual" });
        break;
      case "fetch":
        await fetchApk(app);
        break;
      case "patch":
        await patch(app);
        break;
      case "customize":
        await customize(app);
        break;
      case "sign":
        await sign(app);
        break;
      case "publish": {
        let { reinstall } = await publish(app);
        if (await resolveIssues(loadConfig().apps.find((a) => a.id === app)), reinstall)
          await tellReinstall(app);
        break;
      }
      case "skipped":
        await finishSkipped(app);
        break;
      case "fail":
        await fail(app, { cancelled: arg("status") === "cancelled" });
        break;
      case "site":
        await buildSite();
        break;
      case "check":
        await checkUpdates(app || void 0);
        break;
      case "index":
        if (flag("builtin"))
          await indexBuiltin(arg("out", "index"));
        else
          await indexCustomSources();
        break;
      default:
        throw Error(`Unknown command ${cmd}`);
    }
    stepStatus("success"), await flush();
  } catch (e) {
    if (cmd !== "fail")
      recordError(cmd, e);
    if (log(`✗ ${e?.message || e}`), e?.stack)
      process.stdout.write(e.stack + `
`);
    stepStatus("failure", String(e?.message || e).slice(0, 200)), await flush(), process.exitCode = 1;
  }
}
process.on("unhandledRejection", (e) => warn(String(e)));
main();
