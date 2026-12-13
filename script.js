/* ----------- HEADER ----------- */
const header = document.querySelector(".site-header");
const hero = document.querySelector(".hero");
const hamburger = document.querySelector(".hamburger");
const nav = document.querySelector(".nav");
const icon = document.querySelector(".hamburger-icon");

/* ----------- 下層ページは最初からscrolled ----------- */
if (header && !hero) {
  header.classList.add("scrolled");
}

/* ----------- スクロールでヘッダー色変更 ----------- */
window.addEventListener("scroll", () => {
  if (!hero || !header) return;
  header.classList.toggle("scrolled", window.scrollY > hero.offsetHeight);
});

/* ----------- ハンバーガーメニュー ----------- */
if (hamburger && nav && icon && header) {
  hamburger.addEventListener("click", () => {
    nav.classList.toggle("open");
    header.classList.toggle("menu-open");
  });
}

/* ----------- SP時の.games開閉 ----------- */
const games = document.querySelector(".games");
const toggleBtn = document.querySelector(".accordion-toggle");
const toggleIcon = document.querySelector(".toggle-icon");

if (games && toggleBtn && toggleIcon) {
  toggleBtn.addEventListener("click", function (e) {
    e.preventDefault();
    games.classList.toggle("open");
    toggleIcon.textContent = games.classList.contains("open") ? "remove" : "add";
  });
}

function updateArrowIcon() {
  const arrows = document.querySelectorAll(".arrow");
  arrows.forEach((arrow) => {
    if (window.innerWidth <= 768) {
      arrow.textContent = "chevron_right";
    } else {
      arrow.textContent = "expand_more";
    }
  });
}

updateArrowIcon();
window.addEventListener("resize", updateArrowIcon);

const siteHeader = document.querySelector(".site-header");
const menuLinks = document.querySelectorAll(".menu a");

menuLinks.forEach((link) => {
  link.addEventListener("click", () => {
    if (nav) nav.classList.remove("open");
    if (siteHeader) siteHeader.classList.remove("menu-open");
  });
});
