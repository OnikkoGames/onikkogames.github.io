(function () {
  "use strict";

  /* ---------- ユーティリティ ---------- */
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function nl2br(str) {
    return escapeHtml(str).replace(/\r?\n/g, "<br>");
  }

  // Pages CMSが "/images/..." のように先頭スラッシュ付きで保存しても相対パスに正規化
  function normalizePath(path) {
    if (!path) return "";
    if (/^https?:\/\//i.test(path)) return path;
    return String(path).replace(/^\/+/, "");
  }

  // "2026-05-17" -> "2026.05.17"
  function formatDate(dateStr) {
    return String(dateStr ?? "").replace(/-/g, ".");
  }

  async function fetchJson(url) {
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
    return res.json();
  }

  /* ---------- 1. ヘッダーのGAMESサブメニュー ---------- */
  function renderSubmenu(games) {
    const submenu = document.querySelector('[data-cms="games-submenu"]');
    if (!submenu) return;

    const isGamesPage = location.pathname.endsWith("games.html");
    const prefix = isGamesPage ? "" : "games.html";

    submenu.innerHTML = games
      .map(
        (g) =>
          `<li><a href="${prefix}#game-${escapeHtml(g.id)}">${escapeHtml(g.title)}</a></li>`
      )
      .join("");

    // 動的追加したリンククリック時にもSPメニューを閉じる
    const nav = document.querySelector(".nav");
    const siteHeader = document.querySelector(".site-header");
    submenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        if (nav) nav.classList.remove("open");
        if (siteHeader) siteHeader.classList.remove("menu-open");
      });
    });
  }

  /* ---------- 2. TOP ヒーロー背景 & 固定背景 ---------- */
  function initHeroSlider(games) {
    const slides = games
      .map((g) => ({
        image: normalizePath(g.heroImage || g.thumbnail),
        subtitle: g.subtitleHero || `( ${g.title} )`,
      }))
      .filter((s) => s.image);

    if (!slides.length) return;

    // image-hole-section 用の固定背景と表示切り替え
    const fixedBg = document.querySelector(".fixed-bg");
    const holeSection = document.querySelector(".image-hole-section");
    if (fixedBg && holeSection && "IntersectionObserver" in window) {
      fixedBg.style.backgroundImage = `url("${slides[0].image}")`;
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            fixedBg.style.opacity = entry.isIntersecting ? "1" : "0";
          });
        },
        { threshold: 0 }
      );
      observer.observe(holeSection);
    } else if (fixedBg) {
      fixedBg.style.backgroundImage = `url("${slides[0].image}")`;
    }

    const front = document.querySelector(".hero-bg--front");
    const back = document.querySelector(".hero-bg--back");
    const subtitle = document.querySelector(".hero-subtitle");
    if (!front || !back || !subtitle) return;

    let index = 0;
    let isFrontActive = true;

    front.style.backgroundImage = `url("${slides[0].image}")`;
    front.classList.add("is-active");
    back.classList.remove("is-active");
    subtitle.textContent = slides[0].subtitle;

    if (slides.length <= 1) return;

    setInterval(() => {
      index = (index + 1) % slides.length;
      const active = isFrontActive ? front : back;
      const next = isFrontActive ? back : front;

      next.style.backgroundImage = `url("${slides[index].image}")`;
      next.classList.add("is-active");
      active.classList.remove("is-active");
      subtitle.textContent = slides[index].subtitle;

      isFrontActive = !isFrontActive;
    }, 4000);
  }
  /* ---------- 3. TOP ゲームカード一覧 ---------- */
  function renderTopGames(games) {
    const container = document.querySelector('[data-cms="top-games"]');
    if (!container) return;

    container.innerHTML = games
      .map((g, i) => {
        const thumb = normalizePath(g.thumbnail);
        const bgStyle = thumb ? ` style="background-image: url('${escapeHtml(thumb)}');"` : "";
        return `
          <article class="game-card">
            <a href="games.html#game-${escapeHtml(g.id)}">
              <div class="game-thumb game-thumb--${i + 1}"${bgStyle}>
                <div class="game-thumb game-thumb--overlay"${bgStyle}>
                  <span class="thumb-icon material-symbols-outlined">arrow_forward</span>
                </div>
              </div>
              <div class="game-body">
                <div class="game-meta"></div>
                <h3 class="game-title">${escapeHtml(g.title)}</h3>
                <p class="game-desc">${nl2br(g.description)}</p>
                ${g.tag ? `<span class="game-tag">${escapeHtml(g.tag)}</span>` : ""}
              </div>
            </a>
          </article>
        `;
      })
      .join("");
  }

  /* ---------- 4. TOP お知らせ (NEWS) ---------- */
  function renderNews(newsItems) {
    const container = document.querySelector('[data-cms="news-list"]');
    if (!container) return;

    const sorted = [...newsItems].sort((a, b) =>
      String(b.date || "").localeCompare(String(a.date || ""))
    );

    container.innerHTML = sorted
      .map((item) => {
        const hasUrl = Boolean(item.url && item.url.trim());
        const href = hasUrl ? escapeHtml(item.url.trim()) : "#news";
        const linkAttrs = hasUrl
          ? ' target="_blank" rel="noopener noreferrer"'
          : ' data-no-link="true"';

        return `
          <li class="news-item">
            <a href="${href}"${linkAttrs}>
              <span class="news-date">${escapeHtml(formatDate(item.date))}</span>
              <div class="news-body">
                <span class="news-title">${escapeHtml(item.title)}</span>
                <p class="news-text">${nl2br(item.text)}</p>
              </div>
            </a>
          </li>
        `;
      })
      .join("");

    container.querySelectorAll('a[data-no-link="true"]').forEach((a) => {
      a.addEventListener("click", (e) => e.preventDefault());
    });
  }

  /* ---------- 5. games.html ゲーム詳細カード ---------- */
  function renderGamesPage(games) {
    const container = document.querySelector('[data-cms="games-page-list"]');
    if (!container) return;

    container.innerHTML = games
      .map((g) => {
        const thumb = normalizePath(g.thumbnail);
        const titleInner = `
          <span class="gl-arrow material-symbols-outlined">arrow_forward_ios</span>
          ${escapeHtml(g.title)}
        `;
        const titleHtml = g.detailUrl
          ? `<a href="${escapeHtml(g.detailUrl)}" class="gl-title-link">${titleInner}</a>`
          : `<span class="gl-title-link">${titleInner}</span>`;

        const metaRows = [
          g.price ? `<p>価格：${escapeHtml(g.price)}</p>` : "",
          g.genre ? `<p>ジャンル：${escapeHtml(g.genre)}</p>` : "",
          g.playTime ? `<p>プレイ時間：${escapeHtml(g.playTime)}</p>` : "",
          g.releaseDate ? `<p>配信日：${escapeHtml(g.releaseDate)}</p>` : "",
        ]
          .filter(Boolean)
          .join("");

        const creditLines = String(g.credits || "")
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => `<p>${escapeHtml(line)}</p>`)
          .join("");

        const storeButtons = [];
        if (g.googlePlayUrl) {
          storeButtons.push(`
            <div class="gl-links">
              <a href="${escapeHtml(g.googlePlayUrl)}" class="store-link" target="_blank" rel="noopener noreferrer">
                <img src="images/GetItOnGooglePlay_Badge_Web_color_Japanese.png" alt="Google Playで見る">
              </a>
            </div>
          `);
        }
        if (g.appStoreUrl) {
          storeButtons.push(`
            <div class="gl-links">
              <a href="${escapeHtml(g.appStoreUrl)}" class="store-link" target="_blank" rel="noopener noreferrer">
                <img src="images/Download_on_the_App_Store_Badge_JP_RGB_wht_100317.svg" alt="App Storeで見る">
              </a>
            </div>
          `);
        }

        return `
          <div class="gl-card" id="game-${escapeHtml(g.id)}">
            <div class="gl-thumb">
              ${thumb ? `<img src="${escapeHtml(thumb)}" alt="${escapeHtml(g.title)}">` : ""}
            </div>
            <div class="gl-content">
              <h3 class="gl-title">${titleHtml}</h3>
              <p class="gl-desc">${nl2br(g.description)}</p>
              <div class="gl-meta">${metaRows}</div>
              ${
                creditLines
                  ? `
                <div class="accordion">
                  <button class="accordion-header" type="button">
                    <span>クレジット</span>
                    <span class="material-icons accordion-icon">add</span>
                  </button>
                  <div class="accordion-content">
                    ${creditLines}
                  </div>
                </div>
              `
                  : ""
              }
              ${storeButtons.length ? `<div class="linksGroup">${storeButtons.join("")}</div>` : ""}
            </div>
          </div>
        `;
      })
      .join("");

    // クレジットアコーディオン開閉（複数作品でもID重複しないイベント委譲）
    container.addEventListener("click", (e) => {
      const btn = e.target.closest(".accordion-header");
      if (!btn) return;
      const content = btn.nextElementSibling;
      const icon = btn.querySelector(".accordion-icon");
      if (!content) return;
      const isOpen = content.classList.toggle("open");
      if (icon) icon.textContent = isOpen ? "remove" : "add";
    });
  }

  /* ---------- 6. privacy-policy.html ポリシー自動生成 ---------- */
  function renderPrivacyPolicies(games) {
    const container = document.querySelector('[data-cms="privacy-list"]');
    if (!container) return;

    const adMobGames = games.filter((g) => g.usesAdMob !== false);

    container.innerHTML = adMobGames
      .map(
        (g) => `
        <div class="policy-content">
          <h2>${escapeHtml(g.title)}</h2>
          <div class="policy_ditails">
            <h3>個人情報の収集</h3>
            <p>本アプリは、広告配信のためにGoogle 広告、Google AdMobを使用しています。</p>
            <h3>広告について</h3>
            <p>本アプリでは、広告配信を目的として以下の広告配信事業者がご利用者の情報を自動取得する場合がございます。
            取得する情報、利用目的、第三者への提供等につきましては、以下の広告配信事業者のアプリケーション・プライバシーポリシーのリンクよりご確認ください。</p>
            <ul>
              <a href="https://www.google.com/intl/ja/policies/technologies/ads/" target="_blank" rel="noopener noreferrer" class="gl-title-link">
                <span class="gl-arrow material-symbols-outlined">arrow_forward_ios</span>
                AdMob（Google Inc.）
              </a>
              <a href="https://policies.google.com/technologies/ads?hl=ja" target="_blank" rel="noopener noreferrer" class="gl-title-link">
                <span class="gl-arrow material-symbols-outlined">arrow_forward_ios</span>
                Google 広告に関するポリシー
              </a>
            </ul>
          </div>
        </div>
        ${
          g.titleEn
            ? `
          <div class="policy-content">
            <h2>${escapeHtml(g.titleEn)}</h2>
            <div class="policy_ditails">
              <h3>About Advertisements</h3>
              <p>This application uses Google Ads and Google AdMob for the purpose of delivering advertisements.</p>
              <h3>Collection of Personal Information</h3>
              <p>In this application, the following ad delivery companies may automatically collect user information for the purpose of delivering advertisements. For information on what data is collected, the purpose of use, and the provision to third parties, please refer to the application privacy policies of the ad delivery companies listed below:</p>
              <ul>
                <a href="https://www.google.com/intl/en/policies/technologies/ads/" target="_blank" rel="noopener noreferrer" class="gl-title-link">
                  <span class="gl-arrow material-symbols-outlined">arrow_forward_ios</span>
                  AdMob Privacy Policy
                </a>
                <a href="https://policies.google.com/technologies/ads?hl=en" target="_blank" rel="noopener noreferrer" class="gl-title-link">
                  <span class="gl-arrow material-symbols-outlined">arrow_forward_ios</span>
                  Google Ads Privacy Policy
                </a>
              </ul>
            </div>
          </div>
        `
            : ""
        }
      `
      )
      .join("");
  }

  /* ---------- 初期化 ---------- */
  async function init() {
    try {
      const [gamesData, newsData] = await Promise.all([
        fetchJson("data/games.json"),
        document.querySelector('[data-cms="news-list"]')
          ? fetchJson("data/news.json")
          : Promise.resolve({ items: [] }),
      ]);

      const publishedGames = (gamesData.items || []).filter(
        (g) => g.published !== false
      );
      const publishedNews = (newsData.items || []).filter(
        (n) => n.published !== false
      );

      renderSubmenu(publishedGames);
      initHeroSlider(publishedGames);
      renderTopGames(publishedGames);
      renderNews(publishedNews);
      renderGamesPage(publishedGames);
      renderPrivacyPolicies(publishedGames);

      // URLハッシュ（例: games.html#game-1room-desert）がある場合は描画後にスクロール
      if (location.hash) {
        const target = document.querySelector(location.hash);
        if (target) target.scrollIntoView();
      }
    } catch (err) {
      console.error("[CMS] データの読み込みに失敗しました:", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
