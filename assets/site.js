const page = document.documentElement;
const themeButton = document.querySelector(".theme-toggle");
const navigation = document.querySelector(".main-nav");
const navIndicator = navigation.querySelector(".nav-indicator");
const navLinks = [...navigation.querySelectorAll("a")];
const sections = navLinks
  .map((link) => ({ link, target: document.querySelector(link.hash) }))
  .sort((first, second) => first.target.compareDocumentPosition(second.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
const progress = document.querySelector(".reading-progress");
const backToTop = document.querySelector(".back-to-top");

function applyTheme(theme) {
  const dark = theme === "dark";
  page.dataset.theme = theme;
  themeButton.setAttribute("aria-pressed", String(dark));
  themeButton.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
}

const themeStorageKey = "liyongheng-site-theme";
try {
  if (localStorage.getItem(themeStorageKey) === "dark") applyTheme("dark");
} catch {
  // The theme control also works when local storage is disabled.
}
page.classList.add("theme-enabled");

themeButton.addEventListener("click", () => {
  const theme = page.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(theme);
  try {
    localStorage.setItem(themeStorageKey, theme);
  } catch {
    // The current theme stays active until the page is reloaded.
  }
});

let frame;
function updateScroll() {
  frame = undefined;
  const scrollLimit = page.scrollHeight - window.innerHeight;
  const ratio = scrollLimit > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollLimit)) : 0;
  progress.style.transform = "scaleX(" + ratio + ")";
  backToTop.hidden = window.scrollY < 420;

  const anchorOffset = parseFloat(getComputedStyle(page).getPropertyValue("--anchor-offset"));
  const explicitSection = sections.find(({ link, target }) => {
    return location.hash === link.hash &&
      target.getBoundingClientRect().top < (ratio >= .995 ? window.innerHeight * .55 : anchorOffset + 24);
  });
  let active = sections[0];
  for (const section of sections) {
    if (section.target.getBoundingClientRect().top <= anchorOffset + 24) active = section;
  }
  if (explicitSection && explicitSection.target.getBoundingClientRect().top >= 0) active = explicitSection;

  for (const { link } of sections) {
    if (link === active.link) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  navIndicator.style.width = active.link.offsetWidth + "px";
  navIndicator.style.transform = "translateX(" + active.link.offsetLeft + "px)";
  navigation.classList.add("is-ready");
}

function scheduleScrollUpdate() {
  if (frame === undefined) frame = requestAnimationFrame(updateScroll);
}

window.addEventListener("scroll", scheduleScrollUpdate, { passive: true });
window.addEventListener("resize", scheduleScrollUpdate);
window.addEventListener("load", scheduleScrollUpdate);
window.addEventListener("hashchange", scheduleScrollUpdate);
document.fonts?.ready.then(scheduleScrollUpdate);
scheduleScrollUpdate();

const filterGroup = document.querySelector(".paper-filters");
const filterButtons = [...filterGroup.querySelectorAll("button")];
const papers = [...document.querySelectorAll(".publication-list .paper-row")];
const paperStatus = document.getElementById("paper-status");

function filterPapers(topic) {
  for (const button of filterButtons) button.setAttribute("aria-pressed", String(button.dataset.filter === topic));
  for (const paper of papers) paper.hidden = topic !== "all" && paper.dataset.topic !== topic;
  const visible = papers.filter((paper) => !paper.hidden).length;
  paperStatus.textContent = visible === 1 ? "1 publication shown" : visible + " publications shown";
  scheduleScrollUpdate();
}

function revealLinkedPaper(hash) {
  const paper = papers.find((entry) => "#" + entry.id === hash);
  if (paper?.hidden) filterPapers("all");
}

filterGroup.hidden = false;
for (const button of filterButtons) {
  button.addEventListener("click", () => filterPapers(button.dataset.filter));
}
for (const link of document.querySelectorAll("[data-show-paper]")) {
  link.addEventListener("click", () => revealLinkedPaper(link.hash));
}
window.addEventListener("hashchange", () => revealLinkedPaper(location.hash));

const figureDialog = document.querySelector(".figure-dialog");
const dialogImage = figureDialog.querySelector("img");
const dialogTitle = document.getElementById("figure-title");
const dialogOriginal = figureDialog.querySelector(".figure-original");
if (typeof figureDialog.showModal === "function") {
  for (const link of document.querySelectorAll("[data-figure]")) {
    link.addEventListener("click", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      dialogImage.src = link.href;
      dialogImage.alt = link.querySelector("img").alt;
      dialogTitle.textContent = link.dataset.figureTitle;
      dialogOriginal.href = link.href;
      figureDialog.showModal();
    });
  }
  figureDialog.addEventListener("click", (event) => {
    if (event.target === figureDialog) {
      const bounds = figureDialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) figureDialog.close();
    }
  });
}

if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  for (const row of document.querySelectorAll(".hover-row")) {
    row.addEventListener("pointermove", (event) => {
      const bounds = row.getBoundingClientRect();
      row.style.setProperty("--pointer-x", event.clientX - bounds.left + "px");
      row.style.setProperty("--pointer-y", event.clientY - bounds.top + "px");
    });
  }
}
