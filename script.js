function showMessage() {
    alert("Welcome to CyberScope!");
}

const CYBER_NEWS_API_URL = "https://www.chyp.ai/api/v1/news?limit=6";
const MAX_FEED_ITEMS = 6;

const themeToggleBtn = document.getElementById("theme-toggle");
const exploreThreatsBtn = document.getElementById("explore-threats-btn");
const learnSecurityBtn = document.getElementById("learn-security-btn");
const threatsSection = document.getElementById("threats");
const navToggle = document.querySelector(".navbar-toggler");
const primaryNav = document.querySelector("#primary-nav");

const feedGrid = document.getElementById("feed-grid");
const feedStatus = document.getElementById("feed-status");
const refreshFeedBtn = document.getElementById("refresh-feed-btn");

let isFetchingFeed = false;

if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
        const isDarkTheme = document.body.classList.toggle("dark-theme");
        document.documentElement.setAttribute("data-bs-theme", isDarkTheme ? "dark" : "light");
        themeToggleBtn.textContent = isDarkTheme
            ? "Switch to Light Mode"
            : "Switch to Dark Mode";
        themeToggleBtn.setAttribute("aria-pressed", String(isDarkTheme));
    });
}

if (exploreThreatsBtn && threatsSection) {
    exploreThreatsBtn.addEventListener("click", () => {
        const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        threatsSection.scrollIntoView({
            behavior: prefersReducedMotion ? "auto" : "smooth",
        });
    });
}

if (learnSecurityBtn) {
    learnSecurityBtn.addEventListener("click", showMessage);
}

if (navToggle && primaryNav) {
    const closeMenu = () => {
        if (!primaryNav.classList.contains("show")) {
            return;
        }
        if (window.bootstrap && typeof window.bootstrap.Collapse === "function") {
            window.bootstrap.Collapse.getOrCreateInstance(primaryNav).hide();
        } else {
            primaryNav.classList.remove("show");
            navToggle.setAttribute("aria-expanded", "false");
        }
    };

    primaryNav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && primaryNav.classList.contains("show")) {
            closeMenu();
            navToggle.focus();
        }
    });
}

// Validate external URLs strictly so only HTTPS publisher links are clickable.
function getSafeHttpsUrl(rawUrl) {
    if (typeof rawUrl !== "string" || !rawUrl.trim()) {
        return null;
    }

    try {
        const parsedUrl = new URL(rawUrl.trim());
        return parsedUrl.protocol === "https:" ? parsedUrl.href : null;
    } catch {
        return null;
    }
}

function setFeedStatus(message, stateClass = "") {
    if (!feedStatus) {
        return;
    }

    feedStatus.textContent = message;
    feedStatus.className = stateClass ? `feed-status ${stateClass}` : "feed-status";
}

function createFeedCard(article) {
    const col = document.createElement("div");
    col.className = "col";

    const card = document.createElement("article");
    card.className = "card h-100 feed-card";

    const cardBody = document.createElement("div");
    cardBody.className = "card-body p-4 d-flex flex-column justify-content-between gap-3";

    const content = document.createElement("div");

    const meta = document.createElement("div");
    meta.className = "d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2";

    const categoryBadge = document.createElement("span");
    categoryBadge.className = "feed-category";
    const categoryText = typeof article?.category === "string" && article.category.trim()
        ? article.category.trim()
        : "General";
    categoryBadge.textContent = categoryText;

    const sourceLabel = document.createElement("span");
    sourceLabel.className = "feed-source";
    const sourceText = typeof article?.source === "string" && article.source.trim()
        ? article.source.trim()
        : "Unknown Source";
    sourceLabel.textContent = sourceText;

    meta.appendChild(categoryBadge);
    meta.appendChild(sourceLabel);

    const title = document.createElement("h3");
    title.className = "feed-title mb-0";
    const titleText = typeof article?.title === "string" && article.title.trim()
        ? article.title.trim()
        : "Untitled Security Headline";
    title.textContent = titleText;

    content.appendChild(meta);
    content.appendChild(title);
    cardBody.appendChild(content);

    const safeUrl = getSafeHttpsUrl(article?.url);
    if (safeUrl) {
        const link = document.createElement("a");
        link.className = "feed-link";
        link.href = safeUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Read Article \u2192";
        cardBody.appendChild(link);
    } else {
        const unavailable = document.createElement("span");
        unavailable.className = "feed-link-unavailable";
        unavailable.textContent = "Original article link unavailable";
        cardBody.appendChild(unavailable);
    }

    card.appendChild(cardBody);
    col.appendChild(card);
    return col;
}

function renderFeedArticles(articles) {
    if (!feedGrid) {
        return;
    }

    feedGrid.replaceChildren();
    const fragment = document.createDocumentFragment();
    articles.slice(0, MAX_FEED_ITEMS).forEach((article) => {
        fragment.appendChild(createFeedCard(article));
    });
    feedGrid.appendChild(fragment);
}

async function loadCyberNews() {
    if (!feedGrid || !feedStatus || isFetchingFeed) {
        return;
    }

    isFetchingFeed = true;
    feedGrid.setAttribute("aria-busy", "true");
    if (refreshFeedBtn) {
        refreshFeedBtn.disabled = true;
    }

    setFeedStatus("Loading latest cybersecurity headlines...", "is-loading");
    feedGrid.replaceChildren();

    try {
        const response = await fetch(CYBER_NEWS_API_URL);
        if (!response.ok) {
            throw new Error(`API request failed with status ${response.status}`);
        }

        const payload = await response.json();
        if (!payload || payload.ok === false || !Array.isArray(payload.data)) {
            throw new Error("Unexpected response structure from news API.");
        }

        const articles = payload.data.slice(0, MAX_FEED_ITEMS);
        if (articles.length === 0) {
            renderFeedArticles([]);
            setFeedStatus(
                "No cybersecurity headlines are currently available. Please try Refresh Updates again shortly.",
                "is-empty"
            );
            return;
        }

        renderFeedArticles(articles);
        setFeedStatus(`Showing ${articles.length} latest cybersecurity headlines.`);
    } catch (error) {
        renderFeedArticles([]);
        setFeedStatus(
            "Unable to load cybersecurity headlines right now. Please check your connection and click Refresh Updates to try again.",
            "is-error"
        );
        console.error("Failed to fetch CyberScope news feed:", error);
    } finally {
        isFetchingFeed = false;
        feedGrid.removeAttribute("aria-busy");
        if (refreshFeedBtn) {
            refreshFeedBtn.disabled = false;
        }
    }
}

if (refreshFeedBtn) {
    refreshFeedBtn.addEventListener("click", loadCyberNews);
}

if (feedGrid && feedStatus) {
    loadCyberNews();
}

const contactForm = document.getElementById("contact-form");
const nameInput = document.getElementById("contact-name");
const emailInput = document.getElementById("contact-email");
const subjectSelect = document.getElementById("contact-subject");
const messageInput = document.getElementById("contact-message");

const nameError = document.getElementById("name-error");
const emailError = document.getElementById("email-error");
const subjectError = document.getElementById("subject-error");
const messageError = document.getElementById("message-error");
const messageCounter = document.getElementById("message-counter");
const formFeedback = document.getElementById("form-feedback");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function setFieldState(fieldEl, errorEl, errorMessage) {
    if (!fieldEl || !errorEl) {
        return false;
    }

    if (errorMessage) {
        fieldEl.classList.add("is-invalid");
        fieldEl.setAttribute("aria-invalid", "true");
        errorEl.textContent = errorMessage;
        return false;
    }

    fieldEl.classList.remove("is-invalid");
    fieldEl.removeAttribute("aria-invalid");
    errorEl.textContent = "";
    return true;
}

function setFormFeedback(message, stateClass = "") {
    if (!formFeedback) {
        return;
    }

    formFeedback.textContent = message;
    formFeedback.className = stateClass ? `form-feedback ${stateClass}` : "form-feedback";
}

function updateMessageCounter() {
    if (!messageInput || !messageCounter) {
        return;
    }

    const trimmedLength = messageInput.value.trim().length;
    messageCounter.textContent = `${trimmedLength} characters (min. 10)`;
    messageCounter.classList.toggle("is-ready", trimmedLength >= 10);
}

if (contactForm && nameInput && emailInput && subjectSelect && messageInput) {
    const fieldRules = [
        {
            field: nameInput,
            errorEl: nameError,
            eventName: "input",
            validate: (value) => {
                if (!value) {
                    return "Please enter your full name.";
                }
                if (value.length < 3) {
                    return "Full name must be at least 3 characters long.";
                }
                return "";
            },
        },
        {
            field: emailInput,
            errorEl: emailError,
            eventName: "input",
            validate: (value) => {
                if (!value) {
                    return "Please enter your email address.";
                }
                if (!EMAIL_PATTERN.test(value)) {
                    return "Please enter a valid email address (for example, name@example.com).";
                }
                return "";
            },
        },
        {
            field: subjectSelect,
            errorEl: subjectError,
            eventName: "change",
            validate: (value) => (!value ? "Please select a subject." : ""),
        },
        {
            field: messageInput,
            errorEl: messageError,
            eventName: "input",
            validate: (value) => {
                if (!value) {
                    return "Please enter a message.";
                }
                if (value.length < 10) {
                    return "Message must be at least 10 characters long.";
                }
                return "";
            },
        },
    ];

    const runFieldValidation = (rule) => {
        const errorMessage = rule.validate(rule.field.value.trim());
        return setFieldState(rule.field, rule.errorEl, errorMessage);
    };

    fieldRules.forEach((rule) => {
        rule.field.addEventListener(rule.eventName, () => {
            if (formFeedback && formFeedback.textContent) {
                setFormFeedback("");
            }
            if (rule.field.classList.contains("is-invalid")) {
                runFieldValidation(rule);
            }
        });
    });

    messageInput.addEventListener("input", updateMessageCounter);
    updateMessageCounter();

    contactForm.addEventListener("submit", (event) => {
        event.preventDefault();
        setFormFeedback("");

        let firstInvalidField = null;
        fieldRules.forEach((rule) => {
            const isValid = runFieldValidation(rule);
            if (!isValid && !firstInvalidField) {
                firstInvalidField = rule.field;
            }
        });

        if (firstInvalidField) {
            setFormFeedback("Please correct the highlighted fields above before continuing.", "is-error");
            firstInvalidField.focus();
            return;
        }

        contactForm.reset();
        fieldRules.forEach((rule) => setFieldState(rule.field, rule.errorEl, ""));
        updateMessageCounter();
        setFormFeedback(
            "All fields passed validation! (Note: This educational demo checks inputs locally in your browser and does not send emails or store messages on a server.)",
            "is-success"
        );
    });
}

