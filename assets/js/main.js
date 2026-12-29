(function () {
  const body = document.body;
  const navToggle = document.querySelector("[data-nav-toggle]");
  const nav = document.querySelector("[data-nav]");
  const gallery = document.querySelector("[data-gallery]");
  const exhibitionsTarget = document.querySelector("[data-exhibitions]");
  const publicationsTarget = document.querySelector("[data-publications]");
  const filterButtons = document.querySelectorAll("[data-filter]");
  const portfolioFilters = document.querySelector("[data-portfolio-filters]");
  const viewFullPortfolio = document.querySelector("[data-view-full-portfolio]");
  const loadMore = document.querySelector("[data-load-more]");
  const portfolioTitleEn = document.querySelector("[data-portfolio-title-en]");
  const portfolioTitleZh = document.querySelector("[data-portfolio-title-zh]");
  const yearTargets = document.querySelectorAll("[data-year]");
  const lightbox = document.querySelector("[data-lightbox]");
  const lightboxImage = document.querySelector("[data-lightbox-image]");
  const lightboxCaption = document.querySelector("[data-lightbox-caption]");
  const lightboxRecord = document.querySelector("[data-lightbox-record]");
  const lightboxClose = document.querySelector("[data-lightbox-close]");
  const expandToggleButtons = document.querySelectorAll("[data-expand-toggle]");

  const featuredArtworkIds = [
    "KXW-G-002",
    "KXW-W-022",
    "KXW-W-011",
    "KXW-W-026",
    "KXW-W-027",
    "KXW-W-005",
    "KXW-W-010",
    "KW-O-XXX"
  ];
  let practiceArtworkIds = window.CHER_WANG_WORK_CLASSIFICATIONS || {};
  let classificationReady = Object.keys(practiceArtworkIds).length > 0;
  const portfolioBatchSize = 12;

  function portfolioStateFromHash() {
    const match = window.location.hash.match(/^#works-(transforming-fields|matter-and-trace|living-presence|open-painting)$/);
    if (match) return { mode: "full", filter: match[1] };
    if (window.location.hash === "#full-portfolio") return { mode: "full", filter: "all" };
    return { mode: "featured", filter: "all" };
  }
  const initialPortfolioState = portfolioStateFromHash();
  let portfolioMode = initialPortfolioState.mode;
  let currentFilter = initialPortfolioState.filter;
  let visibleArtworkCount = portfolioBatchSize;
  let activeArtwork = null;

  filterButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.filter === currentFilter);
  });

  yearTargets.forEach((target) => {
    target.textContent = new Date().getFullYear();
  });

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function protectedHtml(value) {
    return escapeHtml(value)
      .replace(/KAIXUAN WANG/g, '<span translate="no" class="notranslate">KAIXUAN WANG</span>')
      .replace(/王凯萱/g, '<span translate="no" class="notranslate">王凯萱</span>');
  }

  function protectNamesInHtml(value) {
    return String(value)
      .replace(/KAIXUAN WANG/g, '<span translate="no" class="notranslate">KAIXUAN WANG</span>')
      .replace(/王凯萱/g, '<span translate="no" class="notranslate">王凯萱</span>');
  }

  function categoryLabel(category) {
    const labels = {
      watercolor: "Watercolor / 水彩",
      oil: "Oil Painting / 油画",
      printmaking: "Printmaking / 版画",
      pastel: "Pastel / 色粉",
      other: "Other / 其他"
    };
    return labels[category] || category;
  }

  function bilingualText(en, zh) {
    en = en || "";
    zh = zh || "";
    if (!en && !zh) {
      return "";
    }

    if (en === zh) {
      return `<span>${protectedHtml(en)}</span>`;
    }

    return `
      <span data-i18n="en">${protectedHtml(en)}</span>
      <span data-i18n="zh">${protectedHtml(zh)}</span>
    `;
  }

  function joinParts(parts) {
    return protectNamesInHtml(parts.filter(Boolean).map(escapeHtml).join(" · "));
  }

  function currentLanguage() {
    return window.CHER_WANG_LANGUAGE ? window.CHER_WANG_LANGUAGE.get() : "en";
  }

  function containsChinese(value) {
    return /[\u3400-\u9fff]/.test(String(value || ""));
  }

  function localizedArtworkValue(value) {
    const language = currentLanguage();
    const text = String(value || "").trim();

    if (!text) {
      return "";
    }

    const translations = {
      "Watercolor on Paper": "纸本水彩",
      "Oil on Canvas": "布面油画",
      "Black-and-White Woodcut": "黑白木刻",
      "Black-and-white Woodcut Print": "黑白木刻",
      "Gouache on Paper": "纸本水粉",
      "Pastel on Paper": "纸本色粉",
      "Year": "年代",
      "Medium": "媒介",
      "Series": "系列",
      "Size": "尺寸"
    };

    const parenthetical = text.match(/^(.+?)(?:（([^）]+)）|\(([^)]+)\))$/);
    const parentheticalTranslation = parenthetical && (parenthetical[2] || parenthetical[3]);
    if (parenthetical && containsChinese(parentheticalTranslation)) {
      return language === "zh" ? parentheticalTranslation : parenthetical[1].trim();
    }

    const parts = text.split(/\s+\/\s+/).map((part) => part.trim()).filter(Boolean);
    if (parts.length > 1) {
      const matchingPart = parts.find((part) => language === "zh" ? containsChinese(part) : !containsChinese(part));
      if (matchingPart) {
        return matchingPart;
      }
    }

    if (language === "zh" && translations[text]) {
      return translations[text];
    }

    if (language === "en") {
      const english = Object.keys(translations).find((key) => translations[key] === text);
      if (english) {
        return english;
      }
    }

    return text;
  }

  function localizedArtworkTitle(artwork) {
    const title = currentLanguage() === "zh" ? artwork.titleZh : artwork.titleEn;

    if (currentLanguage() === "en") {
      return String(title || "").replace(/（[^）]*[\u3400-\u9fff][^）]*）/g, "").trim();
    }

    return String(title || "");
  }

  function localizedTaggedText(value) {
    const language = currentLanguage();
    const text = String(value || "").trim();

    if (!text) {
      return "";
    }

    const markers = [
      { language: "zh", match: /(?:中文|CN)[：:]\s*/g },
      { language: "en", match: /(?:English|EN)[：:]\s*/g }
    ];
    const positions = [];

    markers.forEach((marker) => {
      marker.match.lastIndex = 0;
      let result = marker.match.exec(text);
      while (result) {
        positions.push({ language: marker.language, start: result.index, contentStart: marker.match.lastIndex });
        result = marker.match.exec(text);
      }
    });

    positions.sort((a, b) => a.start - b.start);
    const selected = positions.find((position) => position.language === language);
    if (selected) {
      const selectedIndex = positions.indexOf(selected);
      const next = positions[selectedIndex + 1];
      return text.slice(selected.contentStart, next ? next.start : text.length).trim();
    }

    if (language === "en" && containsChinese(text)) {
      return "";
    }

    if (language === "zh" && !containsChinese(text)) {
      return "";
    }

    return text;
  }

  function localizedJoinParts(parts) {
    return joinParts(parts.map(localizedArtworkValue));
  }

  const ARTWORK_IMAGE_DIMENSIONS = {
    "assets/images/artworks-web/kw-o-000026.jpg": { width: 1070, height: 1536 },
    "assets/images/artworks-web/kw-p-000003-clean.jpg": { width: 1275, height: 1536 },
    "assets/images/artworks-web/kw-w-000039-clean.jpg": { width: 1536, height: 1160 },
    "assets/images/artworks-web/kw-o-000009.jpg": { width: 1049, height: 1536 },
    "assets/images/artworks-web/kw-o-000023.jpg": { width: 1082, height: 1536 },
    "assets/images/artworks-web/kw-o-000008.jpg": { width: 1536, height: 1104 },
    "assets/images/artworks-web/catalogue-raisonne/KW-O-XXX-1200.jpg": { width: 1058, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KW-O-XXX-2000.jpg": { width: 1763, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KW-P-005-1200.jpg": { width: 1200, height: 917 },
    "assets/images/artworks-web/catalogue-raisonne/KW-P-005-2000.jpg": { width: 2000, height: 1529 },
    "assets/images/artworks-web/catalogue-raisonne/KW-W-005-1200.jpg": { width: 1200, height: 817 },
    "assets/images/artworks-web/catalogue-raisonne/KW-W-005-2000.jpg": { width: 2000, height: 1362 },
    "assets/images/artworks-web/catalogue-raisonne/KW-W-006-1200.jpg": { width: 1200, height: 689 },
    "assets/images/artworks-web/catalogue-raisonne/KW-W-006-2000.jpg": { width: 2000, height: 1149 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-001-1200.jpg": { width: 1200, height: 929 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-001-2000.jpg": { width: 2000, height: 1549 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-002-1200.jpg": { width: 1200, height: 839 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-002-2000.jpg": { width: 2000, height: 1399 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-003-1200.jpg": { width: 875, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-003-2000.jpg": { width: 1459, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-007-1200.jpg": { width: 1200, height: 924 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-007-2000.jpg": { width: 2000, height: 1541 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-008-1200.jpg": { width: 885, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-008-2000.jpg": { width: 1476, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-009-1200.jpg": { width: 858, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-009-2000.jpg": { width: 1431, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-010-1200.jpg": { width: 876, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-010-2000.jpg": { width: 1461, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-012-1200.jpg": { width: 1200, height: 831 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-012-2000.jpg": { width: 2000, height: 1386 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-013-1200.jpg": { width: 872, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-013-2000.jpg": { width: 1453, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-014-1200.jpg": { width: 1200, height: 809 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-014-2000.jpg": { width: 2000, height: 1349 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-015-1200.jpg": { width: 884, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-015-2000.jpg": { width: 1474, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-016-1200.jpg": { width: 1200, height: 869 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-016-2000.jpg": { width: 2000, height: 1449 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-017-1200.jpg": { width: 1200, height: 886 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-017-2000.jpg": { width: 2000, height: 1477 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-018-1200.jpg": { width: 1200, height: 704 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-018-2000.jpg": { width: 2000, height: 1174 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-020-1200.jpg": { width: 1200, height: 744 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-020-2000.jpg": { width: 2000, height: 1241 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-021-1200.jpg": { width: 1200, height: 528 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-021-2000.jpg": { width: 2000, height: 881 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-022-1200.jpg": { width: 1200, height: 879 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-022-2000.jpg": { width: 2000, height: 1465 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-023-1200.jpg": { width: 1200, height: 808 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-023-2000.jpg": { width: 2000, height: 1347 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-025-1200.jpg": { width: 1200, height: 800 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-025-2000.jpg": { width: 2000, height: 1333 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-026-1200.jpg": { width: 713, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-026-2000.jpg": { width: 1188, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-027-1200.jpg": { width: 800, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-027-2000.jpg": { width: 1333, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-028-1200.jpg": { width: 800, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-028-2000.jpg": { width: 1333, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-031-1200.jpg": { width: 948, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-031-2000.jpg": { width: 1581, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-032-1200.jpg": { width: 807, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-032-2000.jpg": { width: 1346, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-033-1200.jpg": { width: 779, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-033-2000.jpg": { width: 1299, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-034-1200.jpg": { width: 1200, height: 917 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-034-2000.jpg": { width: 2000, height: 1528 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-035-1200.jpg": { width: 1200, height: 775 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-035-2000.jpg": { width: 2000, height: 1292 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-036-1200.jpg": { width: 1200, height: 889 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-036-2000.jpg": { width: 2000, height: 1482 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-037-1200.jpg": { width: 1200, height: 844 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-037-2000.jpg": { width: 2000, height: 1407 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-038-1200.jpg": { width: 907, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-038-2000.jpg": { width: 1512, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-042-1200.jpg": { width: 1200, height: 848 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-042-2000.jpg": { width: 2000, height: 1414 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-044-1200.jpg": { width: 1200, height: 934 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-044-2000.jpg": { width: 2000, height: 1557 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-046-1200.jpg": { width: 1185, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-046-2000.jpg": { width: 1975, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-047-1200.jpg": { width: 902, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-047-2000.jpg": { width: 1504, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-048-1200.jpg": { width: 1034, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-048-2000.jpg": { width: 1723, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-049-1200.jpg": { width: 1200, height: 970 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-049-2000.jpg": { width: 2000, height: 1617 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-050-1200.jpg": { width: 1169, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-050-2000.jpg": { width: 1949, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-055-1200.jpg": { width: 1200, height: 981 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-055-2000.jpg": { width: 2000, height: 1636 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-056-1200.jpg": { width: 839, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-056-2000.jpg": { width: 1398, height: 2000 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-W-004-1200.jpg": { width: 1200, height: 789 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-W-004-2000.jpg": { width: 2000, height: 1316 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-W-011-1200.jpg": { width: 1200, height: 654 },
    "assets/images/artworks-web/catalogue-raisonne/KXW-W-011-2000.jpg": { width: 2000, height: 1091 },
    "assets/images/artworks-web/catalogue-raisonne/拂晓-1200.jpg": { width: 1200, height: 917 },
    "assets/images/artworks-web/catalogue-raisonne/拂晓-2000.jpg": { width: 2000, height: 1529 },
    "assets/images/artworks-web/catalogue-raisonne/曼珠沙华-1200.jpg": { width: 1200, height: 983 },
    "assets/images/artworks-web/catalogue-raisonne/曼珠沙华-2000.jpg": { width: 2000, height: 1639 },
    "assets/images/artworks-web/catalogue-raisonne/苗家女-1200.jpg": { width: 939, height: 1200 },
    "assets/images/artworks-web/catalogue-raisonne/苗家女-2000.jpg": { width: 1565, height: 2000 }
  };

  function imageDimensions(path) {
    return ARTWORK_IMAGE_DIMENSIONS[path] || { width: 1200, height: 1200 };
  }

  function artworkThumbnail(artwork) {
    if (artwork.thumbnail) return artwork.thumbnail;
    const src = artwork.image.replace(/-2000\.jpg$/, "-1200.jpg");
    return { src, ...imageDimensions(src) };
  }

  function recordBlock(labelEn, labelZh, value) {
    if (!value) {
      return "";
    }

    const label = currentLanguage() === "zh" ? labelZh : labelEn;

    return `
      <section class="record-section">
        <h4>${escapeHtml(label)}</h4>
        <p>${protectNamesInHtml(escapeHtml(value).replace(/\n/g, "<br>"))}</p>
      </section>
    `;
  }

  function artworkCardMarkup(artwork, artworks, index) {
    const image = artworkThumbnail(artwork);
    const title = localizedArtworkTitle(artwork);
    const primaryMeta = localizedJoinParts([artwork.year, artwork.medium]);
    const secondaryMeta = localizedJoinParts([artwork.dimensions, artwork.series]);

    return `
      <button class="art-card" type="button" data-art-index="${artworks.indexOf(artwork)}">
        <img
          src="${escapeHtml(image.src)}"
          width="${image.width}"
          height="${image.height}"
          alt="${escapeHtml(title)}"
          loading="${artwork.thumbnail || index < 6 ? "eager" : "lazy"}"
          decoding="async">
        <div class="art-card-body">
          <h3>${protectedHtml(title)}</h3>
          ${primaryMeta ? `<p class="meta-line">${primaryMeta}</p>` : ""}
          ${priceLine(artwork)}
          ${secondaryMeta ? `<p class="meta-line">${secondaryMeta}</p>` : ""}
        </div>
      </button>
    `;
  }

  function filteredArtworks(artworks) {
    if (currentFilter !== "all" && !classificationReady) return artworks;
    return currentFilter === "all"
      ? artworks
      : artworks.filter((artwork) => (practiceArtworkIds[currentFilter] || []).includes(artwork.artworkId));
  }

  function featuredArtworks(artworks) {
    const artworksById = new Map(artworks.map((artwork) => [artwork.artworkId, artwork]));
    return featuredArtworkIds.map((id) => artworksById.get(id)).filter(Boolean);
  }

  function renderGallery() {
    const artworks = window.CHER_WANG_ARTWORKS || [];
    const availableArtworks = portfolioMode === "featured"
      ? filteredArtworks(featuredArtworks(artworks))
      : filteredArtworks(artworks);
    const visibleArtworks = availableArtworks;

    gallery.classList.toggle("is-featured", portfolioMode === "featured");
    gallery.innerHTML = visibleArtworks
      .map((artwork, index) => artworkCardMarkup(artwork, artworks, index))
      .join("");

    portfolioFilters.hidden = portfolioMode === "featured";
    viewFullPortfolio.hidden = portfolioMode !== "featured";
    loadMore.hidden = true;
    const titles = {"transforming-fields":["Transforming Fields","变化中的场域"],"matter-and-trace":["Matter & Trace","物质与痕迹"],"living-presence":["Living Presence","生命在场"],"open-painting":["Open Painting","开放的绘画"]};
    const title = portfolioMode === "featured" ? ["Selected Works", "精选作品"] : (titles[currentFilter] || ["All Works", "全部作品"]);
    portfolioTitleEn.textContent = title[0]; portfolioTitleZh.textContent = title[1];
  }

  function renderExhibitions() {
    const groups = (window.CHER_WANG_EXHIBITIONS || []).filter((group) => (group.items || []).length);
    exhibitionsTarget.innerHTML = groups.map((group) => {
      const items = group.items || [];
      const body = items.map((item) => `
        <article class="cv-item">
          <div class="cv-year">${escapeHtml(item.year)}</div>
          <div>
            <p class="cv-title">
              <span data-i18n="en">${protectedHtml(item.titleEn)}</span>
              <span data-i18n="zh">${protectedHtml(item.titleZh)}</span>
            </p>
            <p class="cv-location">
              <span data-i18n="en">${protectedHtml(item.locationEn)}</span>
              <span data-i18n="zh">${protectedHtml(item.locationZh)}</span>
            </p>
          </div>
        </article>
      `).join("");

      return `
        <section class="cv-group">
          <h3>
            <span data-i18n="en">${protectedHtml(group.headingEn)}</span>
            <span data-i18n="zh">${protectedHtml(group.headingZh)}</span>
          </h3>
          <div class="cv-list">${body}</div>
        </section>
      `;
    }).join("");
  }

  function renderPublications() {
    const publications = window.CHER_WANG_PUBLICATIONS || [];
    const language = currentLanguage();
    publicationsTarget.innerHTML = publications.map((item) => `
      <a class="publication-card" href="${escapeHtml(item.href || "books.html")}">
        <img src="${escapeHtml(item.image)}" width="1625" height="2050" loading="lazy" alt="${escapeHtml(item.alt || (language === "zh" ? item.titleZh : `${item.titleEn} cover`))}">
        <div class="publication-card-body">
          <h3>
            ${bilingualText(item.titleEn, item.titleZh)}
          </h3>
          ${item.year ? `<p class="meta-line">${escapeHtml(item.year)}</p>` : ""}
          <p class="meta-line">
            <span data-i18n="en">${protectedHtml(item.typeEn)}</span>
            <span data-i18n="zh">${protectedHtml(item.typeZh)}</span>
          </p>
        </div>
      </a>
    `).join("");
  }

  function localizedRecordText(artwork) {
    const language = currentLanguage();
    const labels = language === "zh"
      ? { heading: "作品档案", id: "作品编号", title: "作品名称", year: "年代", medium: "媒介", dimensions: "尺寸", series: "系列" }
      : { heading: "Artwork Record", id: "Artwork ID", title: "Title", year: "Year", medium: "Medium", dimensions: "Dimensions", series: "Series" };
    const title = localizedArtworkTitle(artwork);

    return [
      labels.heading,
      `${labels.title}: ${title || ""}`,
      artwork.year ? `${labels.year}: ${localizedArtworkValue(artwork.year)}` : "",
      artwork.medium ? `${labels.medium}: ${localizedArtworkValue(artwork.medium)}` : "",
      artwork.dimensions ? `${labels.dimensions}: ${localizedArtworkValue(artwork.dimensions)}` : "",
      artwork.series ? `${labels.series}: ${localizedArtworkValue(artwork.series)}` : ""
    ].filter(Boolean).join("\n");
  }

  function renderLightboxContent(artwork) {
    const language = currentLanguage();
    const title = localizedArtworkTitle(artwork);
    const meta = localizedJoinParts([artwork.year, artwork.medium]);
    const statement = language === "zh"
      ? String(artwork.statementZh || "")
      : String(artwork.statementEn || "").split(/\n[一二三四五六七八九十]+、/)[0].trim();
    const keywords = localizedTaggedText(artwork.keywords);
    const exhibitionHistory = localizedTaggedText(artwork.exhibitionHistory);
    const awards = localizedTaggedText(artwork.awards);
    const collection = localizedTaggedText(artwork.collection);
    const publication = localizedTaggedText(artwork.publication);
    const workNote = language === "zh"
      ? String(artwork.workNoteZh || artwork.workNote || "")
      : String(artwork.workNoteEn || artwork.workNote || "");
    const detailMeta = localizedJoinParts([artwork.year, artwork.medium, artwork.dimensions, artwork.series]);

    lightboxImage.alt = title || "";
    lightboxCaption.innerHTML = `
      <span>${protectedHtml(title)}<br>${meta}</span>
    `;
    lightboxRecord.innerHTML = `
      <div class="record-head">
        <h3>${protectedHtml(title)}</h3>
        ${priceLine(artwork, true)}
        ${detailMeta ? `<p class="meta-line">${detailMeta}</p>` : ""}
      </div>
      ${recordBlock("Work Note", "作品说明", workNote)}
      ${recordBlock("Keywords", "关键词", keywords)}
      ${recordBlock("Artwork Statement", "作品阐述", statement)}
      ${recordBlock("Exhibition History", "展览经历", exhibitionHistory)}
      ${recordBlock("Awards", "荣誉", awards)}
      ${recordBlock("Collection", "收藏", collection)}
      ${recordBlock("Publication", "出版发表", publication)}
      <section class="record-section">
        <h4>${language === "zh" ? "完整作品档案" : "Complete Artwork Record"}</h4>
        <pre>${protectNamesInHtml(escapeHtml(localizedRecordText(artwork)))}</pre>
        ${artwork.recordUrl ? `<p><a href="${escapeHtml(artwork.recordUrl)}">${language === "zh" ? "查看作品专页" : "View artwork page"}</a></p>` : ""}
      </section>
    `;
  }

  function openLightbox(artwork) {
    activeArtwork = artwork;
    lightboxImage.src = artwork.image;
    lightboxImage.width = imageDimensions(artwork.image).width;
    lightboxImage.height = imageDimensions(artwork.image).height;
    renderLightboxContent(artwork);
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    lightboxImage.removeAttribute("src");
    lightboxImage.removeAttribute("width");
    lightboxImage.removeAttribute("height");
    lightboxRecord.innerHTML = "";
    activeArtwork = null;
    body.style.overflow = "";
  }

  function resetPortfolioFilter() {
    currentFilter = "all";
    filterButtons.forEach((button) => {
      button.classList.toggle("is-active", button.dataset.filter === "all");
    });
  }

  function setPortfolioMode(mode) {
    portfolioMode = mode;
    visibleArtworkCount = portfolioBatchSize;
    resetPortfolioFilter();
    renderGallery();
  }

  function syncPortfolioModeFromLocation() {
    const state = portfolioStateFromHash();
    if (state.mode === portfolioMode && state.filter === currentFilter) {
      return;
    }

    if (lightbox.classList.contains("is-open")) {
      closeLightbox();
    }

    portfolioMode = state.mode; currentFilter = state.filter; visibleArtworkCount = portfolioBatchSize;
    filterButtons.forEach((button) => button.classList.toggle("is-active", button.dataset.filter === currentFilter));
    renderGallery();
  }

  function updateExpandToggle(button, expanded) {
    button.setAttribute("aria-expanded", String(expanded));
    button.querySelectorAll("[data-expand-open]").forEach((label) => {
      label.hidden = expanded;
    });
    button.querySelectorAll("[data-expand-close]").forEach((label) => {
      label.hidden = !expanded;
    });
  }

  function setExpandableState(button, expanded) {
    const content = document.getElementById(button.getAttribute("aria-controls"));
    if (!content) {
      return;
    }

    if (button.expandAnimation) {
      button.expandAnimation.cancel();
    }

    updateExpandToggle(button, expanded);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || typeof content.animate !== "function") {
      content.hidden = !expanded;
      return;
    }

    if (expanded) {
      content.hidden = false;
    }

    const startHeight = expanded ? 0 : content.getBoundingClientRect().height;
    const endHeight = expanded ? content.scrollHeight : 0;
    content.style.overflow = "hidden";
    const animation = content.animate([
      { height: `${startHeight}px`, opacity: expanded ? 0 : 1 },
      { height: `${endHeight}px`, opacity: expanded ? 1 : 0 }
    ], {
      duration: 260,
      easing: "ease",
      fill: "both"
    });
    button.expandAnimation = animation;

    animation.addEventListener("finish", () => {
      if (button.getAttribute("aria-expanded") === "false") {
        content.hidden = true;
      }
      content.style.removeProperty("overflow");
      button.expandAnimation = null;
      animation.cancel();
    }, { once: true });
  }

  window.addEventListener("site-language-change", () => {
    renderGallery();
    renderExhibitions();
    renderPublications();

    if (activeArtwork && lightbox.classList.contains("is-open")) {
      renderLightboxContent(activeArtwork);
    }
  });

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      currentFilter = button.dataset.filter;
      visibleArtworkCount = portfolioBatchSize;
      filterButtons.forEach((item) => item.classList.toggle("is-active", item === button));
      window.history.pushState({}, "", currentFilter === "all" ? "#full-portfolio" : `#works-${currentFilter}`);
      renderGallery();
    });
  });

  document.querySelectorAll("[data-practice-link]").forEach((link) => {
    link.addEventListener("click", () => setTimeout(syncPortfolioModeFromLocation, 0));
  });

  gallery.addEventListener("click", (event) => {
    const card = event.target.closest("[data-art-index]");

    if (!card || !gallery.contains(card)) {
      return;
    }

    const artworks = window.CHER_WANG_ARTWORKS || [];
    const artwork = artworks[Number(card.dataset.artIndex)];

    if (artwork) {
      openLightbox(artwork);
    }
  });

  viewFullPortfolio.addEventListener("click", () => {
    window.history.pushState({ portfolioMode: "full" }, "", "#full-portfolio");
    setPortfolioMode("full");
    document.querySelector("#portfolio").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  loadMore.addEventListener("click", () => {
    visibleArtworkCount += portfolioBatchSize;
    renderGallery();
  });

  window.addEventListener("popstate", syncPortfolioModeFromLocation);
  window.addEventListener("hashchange", syncPortfolioModeFromLocation);

  expandToggleButtons.forEach((button) => {
    updateExpandToggle(button, false);
    button.addEventListener("click", () => {
      setExpandableState(button, button.getAttribute("aria-expanded") !== "true");
    });
  });

  if (navToggle) {
    navToggle.addEventListener("click", () => {
      const isOpen = body.classList.toggle("nav-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  if (nav) {
    nav.addEventListener("click", (event) => {
      if (event.target.matches("a")) {
        body.classList.remove("nav-open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) {
      closeLightbox();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && lightbox.classList.contains("is-open")) {
      closeLightbox();
    }
  });

  if (!classificationReady) {
    fetch("data/works-classification-map.json").then((response) => {
      if (!response.ok) throw new Error(`Classification map unavailable (${response.status})`);
      return response.json();
    }).then((classification) => {
      practiceArtworkIds = Object.fromEntries(Object.entries(classification.groups || {}).filter(([key]) => key !== "pending-review").map(([key, entries]) => [key, entries.map((entry) => entry.artworkId)]));
      classificationReady = true;
      renderGallery();
    }).catch((error) => { console.error(error); currentFilter = "all"; portfolioMode = "full"; renderGallery(); });
  }
  // Both public sites read the same, public-only edition of the studio catalogue.
  const archive = (window.CHER_WANG_ARTWORKS || []).filter(a => a.artworkId !== 'KW-O-000027');
  window.CHER_WANG_ARTWORKS = archive;
  const galleryRoot = 'https://participantgallery.com/';
  let refreshing = false, lastEdition = '';
  function priceLine(a, detail = false) {
    if (!a.galleryUrl) return '';
    const zh = currentLanguage() === 'zh';
    const amount = a.usd ? 'USD ' + a.usd.toLocaleString('en-US', { maximumFractionDigits: 2 }) :
      a.displayOnly ? (zh ? '仅展示' : 'Display only') : (zh ? '价格请询' : 'Price on request');
    const link = detail ? ' · <a href="' + escapeHtml(a.galleryUrl) + '">' +
      (a.displayOnly ? (zh ? '美术馆' : 'Gallery') : (zh ? '询藏与库存确认' : 'Inquire about availability')) + '</a>' : '';
    return '<p class="meta-line">' + amount + link + '</p>';
  }
  function mergeCatalog(data) {
    const byId = new Map(archive.map(a => [a.artworkId, a]));
    const extra = [];
    for (const d of data) {
      if (!/^[A-Z0-9_-]+$/.test(d.id) || !/^[\w-]+(\.html)?$/.test(d.url) || !/^[\w./-]+$/.test(d.img) ||
          d.img.startsWith('/') || d.img.includes('..') || d.artistId === 'KW-O-000027' || d.id === 'M17') continue;
      const artworkId = d.artistId || 'PG-' + d.id;
      const old = byId.get(artworkId);
      const a = {...old, artworkId, galleryUrl: galleryRoot + d.url.replace(/\.html$/, '') + '?src=portfolio',
        usd: d.price_status === 'listed' && Number.isFinite(d.usd) && d.usd > 0 ? d.usd : null,
        displayOnly: d.price_status === 'planned'};
      if (!old || d.version) {
        const medium = {oil:'Oil on Canvas / 油画', watercolor:'Watercolor on Paper / 水彩', woodcut:'Woodcut / 木刻', gouache:'Gouache on Paper / 水粉'};
        Object.assign(a, { titleZh: d.zh, titleEn: d.en || d.zh, year: d.year || a.year || '',
          medium: medium[d.medium] || d.medium || a.medium, series: d.series || a.series,
          dimensions: d.width && d.height ? (d.format === 'round' ? 'Ø ' + d.width : d.height + ' × ' + d.width) + ' cm' : a.dimensions,
          workNoteZh: d.desc || a.workNoteZh, workNoteEn: d.descEn || a.workNoteEn });
      }
      if (!old || d.confirmedPhoto) {
        a.image = galleryRoot + d.img;
        const ratio = +d.width / +d.height;
        const dims = {width:1200, height:ratio > 0 && isFinite(ratio) ? Math.round(1200 / ratio) : 1200};
        ARTWORK_IMAGE_DIMENSIONS[a.image] = dims;
        a.thumbnail = {src:a.image, ...dims};
      }
      if (!old) extra.unshift(a);
      byId.set(artworkId, a);
    }
    return extra.concat(archive.map(a => byId.get(a.artworkId)));
  }
  async function refreshEdition() {
    if (refreshing || document.hidden) return;
    refreshing = true;
    try {
      const response = await fetch(galleryRoot + 'api/works', {cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)});
      if (!response.ok) throw Error('Unavailable');
      const data = await response.json();
      if (!Array.isArray(data) || !data.length) throw Error('Empty catalog');
      const snapshot = JSON.stringify(data);
      if (snapshot === lastEdition) return;
      window.CHER_WANG_ARTWORKS = mergeCatalog(data);
      lastEdition = snapshot;
    } catch {
      if (!lastEdition) return;
      lastEdition = '';
      window.CHER_WANG_ARTWORKS = window.CHER_WANG_ARTWORKS.map(a => ({...a, usd:null, galleryUrl:null}));
    } finally { refreshing = false; }
    renderGallery();
    if (activeArtwork) {
      const updated = window.CHER_WANG_ARTWORKS.find(a => a.artworkId === activeArtwork.artworkId);
      if (updated) openLightbox(updated); else closeLightbox();
    }
  }
  refreshEdition();
  window.addEventListener('pageshow', refreshEdition);
  document.addEventListener('visibilitychange', refreshEdition);
  window.setInterval(refreshEdition, 60000);
  renderGallery();
  renderExhibitions();
  renderPublications();
})();
