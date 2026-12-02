// ============ OPENING SPLASH SCREEN ============
const loaderQueue = [];
let loaderDone = false;
function afterLoader(fn) { loaderDone ? fn() : loaderQueue.push(fn); }
(function () {
  const preloader = document.getElementById("preloader");
  if (!preloader) { loaderDone = true; return; }
  document.body.classList.add("is-loading");
  const hold = 3000; // ms on screen
  function finish() {
    if (loaderDone) return;
    loaderDone = true;
    preloader.classList.add("hide");
    document.body.classList.remove("is-loading");
    loaderQueue.splice(0).forEach((fn) => fn());
    setTimeout(() => preloader.remove(), 900);
  }
  // Start counting once fonts are ready, without waiting for all images
  document.fonts.ready.then(() => requestAnimationFrame(() => setTimeout(finish, hold)));
  setTimeout(finish, 10000); // safety: never block the site
})();

// ============ ELEMENTS ============
const navbar = document.getElementById("navbar");
const menuToggle = document.getElementById("menuToggle");
const navMenu = document.getElementById("navMenu");
const backToTop = document.getElementById("backToTop");

// ============ SCROLL: navbar, back-to-top, progress bar (one throttled handler) ============
const progressBar = document.createElement("div");
progressBar.className = "scroll-progress";
document.body.appendChild(progressBar);

let scrollTicking = false;
function onScroll() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  navbar.classList.toggle("scrolled", y > 20);
  backToTop.classList.toggle("show", y > 500);
  progressBar.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
  scrollTicking = false;
}
window.addEventListener(
  "scroll",
  () => {
    if (!scrollTicking) {
      requestAnimationFrame(onScroll);
      scrollTicking = true;
    }
  },
  { passive: true }
);
onScroll();
backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

// ============ MOBILE MENU ============
function closeMenu() {
  navMenu.classList.remove("open");
  menuToggle.classList.remove("active");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open menu");
}
menuToggle.addEventListener("click", () => {
  const isOpen = navMenu.classList.toggle("open");
  menuToggle.classList.toggle("active", isOpen);
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
});
navMenu.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMenu();
});
window.addEventListener("resize", () => {
  if (window.innerWidth > 900) closeMenu();
});

// ============ ACTIVE NAV LINK (scroll spy) ============
const navLinks = document.querySelectorAll(".nav-link");
const sections = document.querySelectorAll("main section[id]");
const spy = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        const on = link.getAttribute("href") === "#" + entry.target.id;
        link.classList.toggle("active", on);
        if (on) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    });
  },
  { rootMargin: "-40% 0px -55% 0px" }
);
sections.forEach((s) => spy.observe(s));

// ============ HERO BACKGROUND (floating data nodes) ============
const canvas = document.getElementById("heroCanvas");
const ctx = canvas.getContext("2d");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hero = document.getElementById("home");

let nodes = [];
let width = 0;
let height = 0;
let heroVisible = true;

function resizeCanvas() {
  width = canvas.width = canvas.offsetWidth;
  height = canvas.height = canvas.offsetHeight;
  const count = Math.min(70, Math.floor((width * height) / 18000));
  nodes = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.35,
    vy: (Math.random() - 0.5) * 0.35,
    r: Math.random() * 1.6 + 0.8,
  }));
}

function drawFrame() {
  if (heroVisible && !document.hidden) {
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      if (!reduceMotion) {
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > width) a.vx *= -1;
        if (a.y < 0 || a.y > height) a.vy *= -1;
      }
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(34, 211, 238, 0.8)";
      ctx.fill();

      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < 120) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(59, 130, 246, ${0.25 * (1 - dist / 120)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }
  }
  if (!reduceMotion) requestAnimationFrame(drawFrame);
}

new IntersectionObserver((entries) => {
  heroVisible = entries[0].isIntersecting;
}).observe(hero);

resizeCanvas();
drawFrame();
window.addEventListener("resize", resizeCanvas);

// ============ SCROLL REVEAL (staggered inside groups) ============
document
  .querySelectorAll(".skills-grid, .projects-grid, .edu-grid, .about-cards, .timeline")
  .forEach((group) => {
    [...group.children].forEach((child, i) => child.style.setProperty("--d", (i % 3) * 0.12 + "s"));
  });

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.1 }
);
document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

// ============ CARD SPOTLIGHT (glow follows the mouse) ============
document
  .querySelectorAll(".info-card, .skill-card, .project-card, .timeline-item")
  .forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", e.clientX - r.left + "px");
      card.style.setProperty("--my", e.clientY - r.top + "px");
    });
  });

// ============ PROJECT FILTERS ============
const filterButtons = document.querySelectorAll(".filter-btn");
const projectCards = document.querySelectorAll(".project-card");

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => {
      b.classList.remove("active");
      b.setAttribute("aria-pressed", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-pressed", "true");

    const filter = btn.dataset.filter;
    projectCards.forEach((card) => {
      const match = filter === "all" || card.dataset.category.split(" ").includes(filter);
      card.classList.toggle("hide", !match);
      if (match) {
        card.classList.remove("pop");
        void card.offsetWidth; // restart the animation
        card.classList.add("pop");
      }
    });
  });
});

// ============ CASE STUDIES ============
// Any line written like "[Add ...]" is treated as a placeholder and is hidden in the popup.
const caseStudies = {

  "sql-analysis": {
    title: "Advanced SQL Business Analysis",
    github: "https://github.com/DaneshSP/advanced-sql-business-analysis",
    demo: "",
    images: ["assets/projects/sql-1.png"],
    overview: "SQL analysis of an e-commerce dataset with 1,500 customers and 9,000 orders, using MySQL 8.0, to answer practical business questions about products, customers, sales and customer inactivity.",
    problem: "Find out which products and categories perform best and worst, who the most valuable customers are, when sales peak, and which customers have stopped buying.",
    objectives: [
      "Identify the highest-revenue product and the lowest-selling category",
      "Rank the top 10 customers by spend",
      "Find the month with the highest sales",
      "Identify customers who have not purchased recently"
    ],
    dataset: "A synthetic e-commerce dataset (1,500 customers, 9,000 orders) generated with a Python script (generate_data.py) and loaded into MySQL 8.0.",
    tools: ["MySQL 8.0", "SQL", "Python"],
    workflow: [
      "Created the database and tables from a schema script",
      "Loaded the dataset into MySQL",
      "Wrote analysis queries using JOINs, CTEs, window functions (LAG, ROW_NUMBER) and aggregations",
      "Documented findings and recommendations in a business analysis report"
    ],
    decisions: [
      "Used CTEs and window functions to keep complex queries readable and to rank and compare periods"
    ],
    challenges: [
      "Identifying the actual highest-sales month in a dataset covering multiple years. Grouping sales by calendar month combined data from different years and gave a misleading comparison."
    ],
    solutions: [
      "Used MySQL DATE_FORMAT() to group revenue by year and month, and the LAG() window function to calculate month-over-month growth and compare sales trends accurately."
    ],
    findings: [
      "Highest-revenue product: Smart Watch ($127,559)",
      "Top customer: Arjun Kim ($39,943)",
      "Highest sales month: December 2025 ($100,237)",
      "Lowest-selling category: Books ($23,637)",
      "440 lapsed customers and 275 customers who never purchased"
    ],
    lessons: [
      "The importance of correct date grouping",
      "How SQL window functions work",
      "Validating aggregated results before drawing business conclusions"
    ],
    future: [
      "Integrate a real-world e-commerce dataset instead of synthetic data to validate business insights using realistic customer and sales information."
    ]
  },

  "netflix": {
    title: "Netflix Movies Analytics Dashboard",
    github: "https://github.com/DaneshSP/Netflix-Movies-Power-BI-Dashboard",
    demo: "",
    images: ["assets/projects/netflix-1.png"],
    overview: "An interactive, Netflix-themed Power BI dashboard exploring a catalog of Netflix movies released between 2010 and 2025: where the content comes from, which genres dominate, how ratings are distributed, and how output changes over time.",
    problem: "Understand the makeup of the movie catalog by country, genre, score and release year, using a dataset with many missing and multi-value fields.",
    objectives: [
      "Clean and transform a raw movie dataset in Power Query",
      "Build a correct data model and DAX measures",
      "Design an interactive dashboard with slicers that filter every visual"
    ],
    dataset: "About 16,000 movie records and 18 columns (title, director, cast, country, genres, language, release year, TMDB score, popularity, vote count, budget, revenue). The dataset contains movies only, with no TV shows.",
    tools: ["Power BI Desktop", "Power Query", "DAX"],
    workflow: [
      "Cleaning (Power Query): removed duplicate titles, dropped unusable columns, trimmed text, replaced blanks with 'Unknown' or 'Not Specified', fixed data types, removed corrupted rows",
      "Transformation: added release_decade, content_age, primary_genre, added_year, score_category and primary_country",
      "Modeling: built a separate Genres Table (one genre per row) and a YearTable bridge between the date table and movies",
      "Dashboard: 9 KPI cards, world map, top 10 countries, titles by year, genre distribution, score donut chart and slicers"
    ],
    decisions: [
      "Renamed 'rating' to tmdb_score, because it is a numeric TMDB score (0 to 10), not an age rating",
      "Treated 0 values in budget and revenue as missing, so no financial KPIs are shown",
      "Used a YearTable to avoid a many-to-many relationship between the date table and the movies table",
      "Built a Genres Table so every genre of a movie is counted correctly"
    ],
    challenges: [
      "The duration column was completely empty",
      "About 70% of budget and 65% of revenue values were 0",
      "Country and genres held several comma-separated values per movie"
    ],
    solutions: [
      "Removed the empty duration column",
      "Treated zero budget and revenue as missing and left out financial analysis",
      "Created primary_country and primary_genre columns, plus a separate Genres Table"
    ],
    findings: [
      "About 16K movies across 114 countries and 39 genres",
      "Drama is the most common genre and the United States is the top country by title count",
      "Average TMDB score is 5.96",
      "Scores split into Average 62.3%, High 24.4% and Low 13.3%",
      "3,461 movies have a TMDB score above 7",
      "The catalog covers 74 languages"
    ],
    lessons: [
      "Inspect a dataset's columns before assuming what they mean",
      "A good data model matters as much as the visuals"
    ],
    future: [
      "Include TV shows for a Movies vs TV Shows comparison",
      "Add financial analysis if reliable budget and revenue data is found"
    ]
  },

  "coding-mentor": {
    title: "AI Coding Mentor Platform",
    github: "https://github.com/DaneshSP/ai-coding-mentor",
    demo: "",
    images: [
      "assets/projects/coding-mentor-0.jpeg",
      "assets/projects/coding-mentor-1.jpeg",
      "assets/projects/coding-mentor-2.jpeg",
      "assets/projects/coding-mentor-3.jpeg",
      "assets/projects/coding-mentor-4.jpeg"
    ],
    overview: "An AI-powered coding mentor platform for beginners. Learners study structured courses, solve practice problems, run code in the browser, get hints from an AI mentor, and take a proctored quiz that issues verifiable certificates. Built as a team project with friends.",
    problem: "Beginners often get stuck on coding problems and either give up or copy full answers. The platform guides them with progressive hints instead of complete solutions.",
    objectives: [
      "Provide structured courses and practice problems in one place",
      "Give hint-first AI help instead of full answers",
      "Let users write and run code in the browser",
      "Verify learning through a proctored quiz and certificates"
    ],
    dataset: "Starter content created automatically on first run: 25 practice problems, 12 courses with 149 lesson topics, and quiz questions. Users submit code, questions and quiz answers.",
    tools: ["Python", "Flask", "Flask-SQLAlchemy", "Flask-Login", "Google Gemini", "Mistral Codestral", "HTML", "CSS", "JavaScript", "CodeMirror", "MediaPipe", "Gunicorn"],
    workflow: [
      "Users sign up with an email verification code (passwords are hashed)",
      "They follow courses, solve problems and run code in Python, Java, C, C++ or R",
      "The AI mentor gives progressive hints, error explanations and optimization tips",
      "A proctored quiz uses camera, microphone and tab-switch checks, then issues a certificate with a unique ID and QR code",
      "Progress is tracked with streaks, skill level, accuracy, badges and an activity heatmap"
    ],
    decisions: [
      "Designed the AI mentor to give hints first rather than full answers",
      "Used a public verification page so anyone can check a certificate through its QR code",
      "Used different execution methods per language: multiprocessing for Python, subprocess for C/C++, and the Wandbox API for Java and R"
    ],
    challenges: [
      "Detecting rule violations during the quiz (extra faces, background noise, tab switching)",
      "Running user code safely on the server"
    ],
    solutions: [
      "Combined MediaPipe face detection, the Web Audio API and the Page Visibility API to trigger warnings, with repeated violations ending the quiz and locking it for 5 hours"
    ],
    findings: [
      "25 practice problems (Easy, Medium, Hard) and 12 courses with 149 lesson topics",
      "Code runner supports 5 languages",
      "Includes AI mock interviews, 8 badges, two learning games and certificate verification",
      "Python code currently runs directly on the application server and should be moved to a sandbox before public use"
    ],
    lessons: [
      "Working with a team through branches and pull requests",
      "Keeping secrets such as API keys out of Git using .env and .gitignore"
    ],
    future: [
      "Store the 5-hour quiz lock on the server, because the browser-based lock can be bypassed by clearing browser data",
      "Move Python code execution into a sandbox"
    ]
  },

  "ecommerce": {
    title: "E-Commerce Sales & Customer Analytics",
    github: "https://github.com/DaneshSP/ecommerce-sales-customer-analytics",
    demo: "",
    images: ["assets/projects/ecommerce-1.png", "assets/projects/ecommerce-2.png", "assets/projects/ecommerce-3.png"],
    overview: "An end-to-end analytics project on the Olist Brazilian e-commerce dataset. Raw CSV files were cleaned with Python and Pandas, loaded into a SQL database, analysed with SQL, and presented in a 3-page Power BI dashboard.",
    problem: "Understand how revenue and orders trend over time, which categories and states drive revenue, who the customers are, how many return, and which customer segments are most valuable.",
    objectives: [
      "Analyse revenue and order trends over time",
      "Identify top product categories and states by revenue",
      "Measure repeat purchases and segment customers using RFM",
      "Present the findings in an interactive Power BI dashboard"
    ],
    dataset: "Olist Brazilian E-Commerce Public Dataset (Kaggle, CC BY-NC-SA 4.0). Data covers September 2016 to August 2018; amounts are in Brazilian reais (BRL).",
    tools: ["Python", "Pandas", "SQLAlchemy", "Matplotlib", "SQLite", "SQL", "Power BI", "DAX"],
    workflow: [
      "Cleaning (Python, Pandas): converted date columns, filled missing product categories with 'unknown', saved cleaned tables",
      "Database (SQLite, SQLAlchemy): loaded 8 cleaned tables and joined them with SQL",
      "Analysis (SQL, Pandas): monthly revenue, top categories, RFM customer segmentation",
      "Dashboard (Power BI): built a data model, DAX measures and 3 report pages"
    ],
    decisions: [
      "Used customer_unique_id instead of customer_id for all customer metrics, because customer_id is regenerated for every order",
      "Left out a cohort retention table because repeat purchases were too rare for it to be meaningful"
    ],
    challenges: [
      "Grouping by customer_id hid every repeat buyer in the first customer analysis"
    ],
    solutions: [
      "Redid the customer analysis using customer_unique_id, which identifies the real person"
    ],
    findings: [
      "Revenue: 13.22M BRL from 96.48K delivered orders, average order value 137.04 BRL",
      "Monthly orders rose through 2017, peaked in November 2017, and stayed roughly flat through 2018",
      "The top 5 categories bring in about 40% of revenue",
      "Sao Paulo generates about 38% of revenue; Sao Paulo, Rio de Janeiro and Minas Gerais together about 63%",
      "Only 3.0% of 93,358 customers ordered more than once",
      "Champions spend about 264 BRL per customer, against 47 BRL for Lost/Low Value customers"
    ],
    lessons: [
      "Check what an ID actually identifies before grouping by it",
      "A weak metric (3% repeat rate) can be a finding in itself"
    ],
    future: [
      "Add a customer lifetime value estimate",
      "Include delivery time and review score analysis"
    ]
  },

  "retail": {
    title: "Retail Sales & Inventory Analysis",
    github: "https://github.com/DaneshSP/Retail-Sales-Inventory-Analysis",
    demo: "",
    images: ["assets/projects/retail-1.jpeg"],
    overview: "End-to-end analysis of retail sales and inventory data using MySQL, Power Query and Power BI to evaluate product performance, stock levels and sales trends across stores and regions.",
    problem: "Find out which categories, stores and regions generate the most revenue, how sales trend over time, which products move fast or slow, where inventory is too low or too high, and whether discounts increase units sold.",
    objectives: [
      "Compare revenue across categories, stores and regions",
      "Analyse monthly sales trends",
      "Rank products as fast-moving or slow-moving",
      "Identify stockout risk and overstock",
      "Test whether discounts affect units sold"
    ],
    dataset: "Kaggle 'Retail Store Inventory Forecasting Dataset' (synthetic data): 73,100 rows and 15 columns, covering 5 stores, 20 products, 4 regions and 5 categories from 2022-01-01 to 2024-01-01. No missing values and no duplicate rows.",
    tools: ["MySQL 8.0", "SQL", "Power Query", "Power BI"],
    workflow: [
      "Created the database and table, then imported the CSV into MySQL",
      "Validated row count and totals with check queries",
      "Wrote SQL queries for sales by category, store, region and month, product ranking, stock levels and discount effect",
      "Loaded the data into Power BI, validated data types in Power Query, and built KPIs, visuals and slicers"
    ],
    decisions: [
      "Treated category and region as per-row attributes, because the same Product ID appears under different categories and regions",
      "Excluded January 2024 from the monthly trend chart, because it has only one day of data",
      "Defined low stock as inventory below 100 and overstock as inventory above 400"
    ],
    challenges: [
      "The same Product ID appeared under different categories and regions in different rows"
    ],
    solutions: [
      "Analysed category and region at row level instead of per product"
    ],
    findings: [
      "Total revenue 550.23M and 9.98M units sold; average inventory level 274.47",
      "Furniture has the highest revenue (111.5M), but all five categories are within about 3% of each other",
      "Store S005 has the highest revenue (111.71M); S003 sold the most units",
      "East region leads with 138.71M; all regions are within about 2% of each other",
      "Monthly sales are stable, with small dips each February",
      "8,036 low-stock records and 16,147 overstock records; overstock is about twice as common",
      "Average units sold stays around 136 at every discount level, so discounts show almost no effect in this dataset"
    ],
    lessons: [
      "Synthetic data can show very small differences, so a flat result is still a valid finding",
      "Checking data quality before analysis prevents wrong conclusions"
    ],
    future: [
      "Test the analysis on real retail data",
      "Build a demand forecast using the date and sales history"
    ]
  },

  "image-video": {
    title: "AI-Powered Image & Video Analysis Platform",
    github: "https://github.com/DaneshSP",
    demo: "",
    overview: "An academic project that runs AI-based image and video analysis on a Raspberry Pi, using Python, OpenCV and TensorFlow Lite, with results shown on a cloud dashboard.",
    problem: "Monitoring images and videos manually to find objects, faces and unusual activity is slow. This project uses AI to analyse visual data and automatically detect and monitor objects, faces and unusual activities, so important events are identified automatically.",
    objectives: [
      "Detect objects in images and video",
      "Recognise faces",
      "Detect anomalies",
      "Show results on a cloud dashboard"
    ],
    dataset: "[Add input information: camera feed, images, model used.]",
    tools: ["Python", "OpenCV", "TensorFlow Lite", "Raspberry Pi"],
    workflow: [
      "The camera captures images or live video",
      "The Raspberry Pi receives the captured visual data",
      "OpenCV processes the images or video frames",
      "TensorFlow Lite detects objects, recognises faces and identifies unusual activities",
      "The detection results are sent to a cloud dashboard for monitoring"
    ],
    decisions: ["[Add an important technical decision]"],
    challenges: ["[Add a real challenge]"],
    solutions: ["[Add how you solved it]"],
    findings: ["Object detection, face recognition and anomaly detection, with a cloud dashboard"],
    lessons: [
      "How to work with Raspberry Pi, Python, OpenCV and TensorFlow Lite",
      "A better understanding of real-time image processing, object detection and face recognition",
      "How to integrate AI results with a dashboard"
    ],
    future: ["[Add planned improvements]"]
  }
};

// ============ CASE STUDY POPUP ============
const caseModal = document.getElementById("caseModal");
const caseContent = document.getElementById("caseContent");

const isPlaceholder = (s) => /^\[.*\]$/.test(String(s || "").trim());
const realItems = (list) => (list || []).filter((s) => !isPlaceholder(s));

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function addHeading(text) {
  caseContent.appendChild(make("h3", "", text));
}
function addText(heading, text) {
  if (!text || isPlaceholder(text)) return;
  addHeading(heading);
  caseContent.appendChild(make("p", "", text));
}
function addList(heading, items) {
  const list = realItems(items);
  if (!list.length) return;
  addHeading(heading);
  const ul = make("ul", "plain");
  list.forEach((item) => ul.appendChild(make("li", "", item)));
  caseContent.appendChild(ul);
}
function addGallery(title, images) {
  if (!images || !images.length) return;
  addHeading("Screenshots & Visual Results");
  const gallery = make("div", "case-gallery");
  images.forEach((src, i) => {
    const img = make("img");
    img.src = src;
    img.alt = title + " screenshot " + (i + 1);
    img.loading = "lazy";
    img.decoding = "async";
    img.addEventListener("error", () => img.remove());
    gallery.appendChild(img);
  });
  caseContent.appendChild(gallery);
}

function addChips(heading, items) {
  const list = realItems(items);
  if (!list.length) return;
  addHeading(heading);
  const ul = make("ul", "tag-list");
  list.forEach((item) => ul.appendChild(make("li", "", item)));
  caseContent.appendChild(ul);
}
function addFindings(heading, items) {
  const list = realItems(items);
  if (!list.length) return;
  addHeading(heading);
  const ul = make("ul", "findings");
  list.forEach((item) => ul.appendChild(make("li", "", item)));
  caseContent.appendChild(ul);
}
function addCaseNav(id) {
  const ids = [...document.querySelectorAll("[data-case]")].map((b) => b.dataset.case);
  const i = ids.indexOf(id);
  if (i < 0) return;
  const nav = make("div", "case-nav");
  [["Previous project", ids[i - 1]], ["Next project", ids[i + 1]]].forEach(([label, target], k) => {
    if (!target || !caseStudies[target]) { nav.appendChild(make("span")); return; }
    const b = make("button", "case-nav-btn" + (k ? " next" : ""));
    b.type = "button";
    b.appendChild(make("small", "", label));
    b.appendChild(make("span", "", caseStudies[target].title));
    b.addEventListener("click", () => openCase(target));
    nav.appendChild(b);
  });
  caseContent.appendChild(nav);
}

function closeDialog(dlg) {
  if (!dlg.open) return;
  if (reduceMotion) { dlg.close(); return; }
  dlg.classList.add("closing");
  dlg.addEventListener("animationend", (e) => {
    if (e.target !== dlg) return;
    dlg.classList.remove("closing");
    dlg.close();
  }, { once: true });
}
function clickedOutside(dlg, e) {
  const r = dlg.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
}

function openCase(id) {
  const c = caseStudies[id];
  if (!c) return;
  caseContent.textContent = "";

  const title = make("h2", "", c.title);
  title.id = "caseTitle";
  caseContent.appendChild(title);

  addText("Project Overview", c.overview);
  addText("Problem Being Addressed", c.problem);
  addList("Objectives", c.objectives);
  addText("Dataset / Input Information", c.dataset);
  addChips("Tools & Technologies", c.tools);
  addList("Implementation Workflow", c.workflow);
  addList("Important Technical Decisions", c.decisions);
  addList("Challenges Encountered", c.challenges);
  addList("Solutions Implemented", c.solutions);
  addGallery(c.title, c.images);
  addFindings("Key Findings / Outcomes", c.findings);
  addList("Lessons Learned", c.lessons);
  addList("Future Improvements", c.future);

  const links = make("div", "case-links");
  const gh = make("a", "btn btn-primary btn-sm", "Source Code");
  gh.href = c.github;
  gh.target = "_blank";
  gh.rel = "noopener noreferrer";
  links.appendChild(gh);
  if (c.demo) {
    const demo = make("a", "btn btn-outline btn-sm", "Live Demo");
    demo.href = c.demo;
    demo.target = "_blank";
    demo.rel = "noopener noreferrer";
    links.appendChild(demo);
  }
  caseContent.appendChild(links);
  addCaseNav(id);

  document.body.style.overflow = "hidden";
  if (!caseModal.open) caseModal.showModal();
  caseModal.scrollTop = 0;
}

document.querySelectorAll("[data-case]").forEach((btn) => {
  btn.addEventListener("click", () => openCase(btn.dataset.case));
});
document.getElementById("caseClose").addEventListener("click", () => closeDialog(caseModal));
caseModal.addEventListener("click", (e) => {
  if (e.target === caseModal && clickedOutside(caseModal, e)) closeDialog(caseModal);
});
caseModal.addEventListener("cancel", (e) => {
  e.preventDefault();
  closeDialog(caseModal);
});
caseModal.addEventListener("close", () => {
  document.body.style.overflow = "";
});

// ============ FOOTER YEAR ============
document.getElementById("year").textContent = new Date().getFullYear();

// ============ CONTACT FORM ============
// Paste your Formspree URL here (e.g. "https://formspree.io/f/abcd1234").
// While this is empty, the form validates but will NOT send, and says so honestly.
const FORM_ENDPOINT = "https://formspree.io/f/your-form-id";

const contactForm = document.getElementById("contactForm");
const formStatus = document.getElementById("formStatus");

function setError(id, message) {
  const input = document.getElementById(id);
  document.getElementById(id + "Error").textContent = message;
  input.parentElement.classList.toggle("invalid", Boolean(message));
  input.setAttribute("aria-invalid", message ? "true" : "false");
}

function validateForm() {
  const f = contactForm.elements;
  const name = f["name"].value.trim();
  const email = f["email"].value.trim();
  const subject = f["subject"].value.trim();
  const message = f["message"].value.trim();

  setError("name", name.length < 2 ? "Please enter your name." : "");
  setError("email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "" : "Please enter a valid email.");
  setError("subject", subject.length < 3 ? "Please enter a subject." : "");
  setError("message", message.length < 10 ? "Message should be at least 10 characters." : "");

  return ["name", "email", "subject", "message"].every(
    (id) => !document.getElementById(id + "Error").textContent
  );
}

contactForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  formStatus.className = "form-status";
  formStatus.textContent = "";

  if (!validateForm()) return;

  if (!FORM_ENDPOINT) {
    formStatus.classList.add("fail");
    formStatus.textContent =
      "Message not sent: the form isn't connected yet. Please email me at daneshsp71@gmail.com.";
    return;
  }

  try {
    const response = await fetch(FORM_ENDPOINT, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new FormData(contactForm),
    });
    if (!response.ok) throw new Error("Request failed");
    formStatus.classList.add("success");
    formStatus.textContent = "Thanks! Your message has been sent.";
    contactForm.reset();
  } catch (err) {
    formStatus.classList.add("fail");
    formStatus.textContent = "Something went wrong. Please email me at daneshsp71@gmail.com.";
  }
});

// ============ PROJECT CARDS: 3D tilt + "view case study" cue ============
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

document.querySelectorAll(".project-card").forEach((card) => {
  const thumb = card.querySelector(".project-thumb");
  const trigger = card.querySelector("[data-case]");
  if (thumb && trigger) {
    const cue = make("span", "thumb-cta", "View case study");
    cue.setAttribute("aria-hidden", "true");
    thumb.appendChild(cue);
    thumb.classList.add("is-clickable");
    thumb.addEventListener("click", () => openCase(trigger.dataset.case));
  }
  if (!finePointer || reduceMotion) return;
  card.addEventListener("mousemove", (e) => {
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    card.style.setProperty("--rx", (-py * 5).toFixed(2) + "deg");
    card.style.setProperty("--ry", (px * 7).toFixed(2) + "deg");
  });
  card.addEventListener("mouseleave", () => {
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
  });
});

// ============ HERO STATS: count up ============
afterLoader(() => document.querySelectorAll(".hero-stats dd").forEach((el) => {
  const target = parseInt(el.textContent, 10);
  if (reduceMotion || Number.isNaN(target)) return;
  const start = performance.now() + 900;
  const duration = 1100;
  el.textContent = "0";
  (function tick(now) {
    const t = Math.min(Math.max((now - start) / duration, 0), 1);
    el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(tick);
  })(performance.now());
}));

// ============ IMAGE VIEWER (certificates and case study screenshots) ============
const lightbox = document.getElementById("lightbox");
const lbImg = document.getElementById("lbImg");
const lbCap = document.getElementById("lbCap");
const lbPrev = document.getElementById("lbPrev");
const lbNext = document.getElementById("lbNext");
let lbGroup = [];
let lbIndex = 0;

function showLightboxImage(i) {
  lbIndex = (i + lbGroup.length) % lbGroup.length;
  const img = lbGroup[lbIndex];
  lbImg.src = img.currentSrc || img.src;
  lbImg.alt = img.alt;
  const fig = img.closest("figure");
  const caption = fig && fig.querySelector("figcaption");
  lbCap.textContent = caption ? caption.textContent : img.alt;
  const many = lbGroup.length > 1;
  lbPrev.hidden = lbNext.hidden = !many;
}
function openLightbox(img) {
  const scope = img.closest(".case-gallery, .cert-gallery");
  lbGroup = scope ? [...scope.querySelectorAll("img")] : [img];
  showLightboxImage(lbGroup.indexOf(img));
  document.body.style.overflow = "hidden";
  lightbox.showModal();
}

document.querySelectorAll(".cert-item img").forEach((img) => {
  img.tabIndex = 0;
  img.setAttribute("role", "button");
  img.addEventListener("click", () => openLightbox(img));
  img.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(img); }
  });
});
caseContent.addEventListener("click", (e) => {
  if (e.target.matches(".case-gallery img")) openLightbox(e.target);
});

document.getElementById("lbClose").addEventListener("click", () => closeDialog(lightbox));
lbPrev.addEventListener("click", () => showLightboxImage(lbIndex - 1));
lbNext.addEventListener("click", () => showLightboxImage(lbIndex + 1));
lightbox.addEventListener("click", (e) => {
  if (!e.target.closest("img, .lb-btn")) closeDialog(lightbox);
});
lightbox.addEventListener("cancel", (e) => {
  e.preventDefault();
  closeDialog(lightbox);
});
lightbox.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" && lbGroup.length > 1) showLightboxImage(lbIndex - 1);
  if (e.key === "ArrowRight" && lbGroup.length > 1) showLightboxImage(lbIndex + 1);
});
lightbox.addEventListener("close", () => {
  if (!caseModal.open) document.body.style.overflow = "";
});

// ============ PROJECTS LIGHTING ============
afterLoader(function () {
  const section = document.getElementById("projects");
  if (!section) return;

  const lights = make("div", "projects-lights");
  lights.setAttribute("aria-hidden", "true");
  ["orb orb-1", "orb orb-2", "orb orb-3", "spot"].forEach((cls) => lights.appendChild(make("div", cls)));
  section.prepend(lights);

  // Only animate while the section is on screen
  new IntersectionObserver((entries) => {
    lights.classList.toggle("live", entries[0].isIntersecting);
  }).observe(section);

  if (!finePointer || reduceMotion) return;

  let ticking = false;
  let px = 0;
  let py = 0;
  section.addEventListener("mousemove", (e) => {
    const r = section.getBoundingClientRect();
    px = e.clientX - r.left;
    py = e.clientY - r.top;
    section.classList.add("lit");
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => {
        section.style.setProperty("--sx", px + "px");
        section.style.setProperty("--sy", py + "px");
        ticking = false;
      });
    }
  });
  section.addEventListener("mouseleave", () => section.classList.remove("lit"));
});

// ============ CONTACT FORM: loading state + live error clearing ============
(function () {
  const submitBtn = contactForm.querySelector('button[type="submit"]');
  const idleLabel = submitBtn.textContent;
  let watcher = null;
  let fallback = null;

  function finish() {
    submitBtn.classList.remove("is-loading");
    submitBtn.disabled = false;
    submitBtn.textContent = idleLabel;
    if (watcher) watcher.disconnect();
    clearTimeout(fallback);
  }

  // Runs after the original submit handler has validated the form
  contactForm.addEventListener("submit", () => {
    if (contactForm.querySelector(".invalid")) return;   // validation failed
    if (formStatus.textContent) return;                  // already answered
    submitBtn.classList.add("is-loading");
    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";
    watcher = new MutationObserver(finish);
    watcher.observe(formStatus, { childList: true, characterData: true, subtree: true });
    fallback = setTimeout(finish, 15000);
  });

  // Clear a field's error as soon as the visitor starts fixing it
  contactForm.addEventListener("input", (e) => {
    const group = e.target.closest(".form-group");
    if (group && group.classList.contains("invalid") && e.target.value.trim()) {
      setError(e.target.id, "");
    }
  });
})();

// ============ HERO HEADLINE: typing animation (types your existing text once) ============
(function () {
  const el = document.querySelector(".hero-headline");
  if (!el || reduceMotion) return;
  const full = el.textContent.trim();
  el.setAttribute("aria-label", full);
  el.style.minHeight = el.offsetHeight + "px";      // reserve space so nothing jumps
  const text = make("span");
  text.setAttribute("aria-hidden", "true");
  const cursor = make("span", "type-cursor");
  cursor.setAttribute("aria-hidden", "true");
  el.textContent = "";
  el.append(text, cursor);
  let i = 0;
  (function step() {
    text.textContent = full.slice(0, ++i);
    if (i < full.length) setTimeout(step, 36 + Math.random() * 28);
    else setTimeout(() => cursor.classList.add("done"), 1800);
  })();
})();

// ============ SKILL CARDS: category icons (inline SVG, no libraries) ============
(function () {
  const svg = (inner) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const icons = [
    ["program", svg('<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>')],
    ["visual", svg('<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>')],
    ["analysis", svg('<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>')],
    ["database", svg('<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>')],
    ["tool", svg('<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>')],
  ];
  document.querySelectorAll(".skill-card h3").forEach((h) => {
    if (h.querySelector(".skill-icon")) return;
    const name = h.textContent.toLowerCase();
    const match = icons.find(([key]) => name.includes(key));
    if (!match) return;
    const badge = make("span", "skill-icon");
    badge.innerHTML = match[1];
    h.prepend(badge);
  });
})();


// ============ SCROLL-LINKED SLOW FADE (first time only) ============
(function () {
  let items = [...document.querySelectorAll(".reveal")].map((el) => {
    el.classList.add("scroll-fade");
    el.style.opacity = 0;
    el.style.translate = "0 70px";
    return { el, shown: 0 };
  });

  function update() {
    const screen = window.innerHeight;
    const atEnd = window.scrollY + screen >= document.documentElement.scrollHeight - 5;
    items = items.filter((item) => {
      const box = item.el.getBoundingClientRect();
      if (!box.height) return true; // hidden by project filter
      const top = box.top - (1 - item.shown) * 70;
      let goal = Math.min(Math.max((screen - top) / (screen * 0.4), 0), 1);
      if (atEnd && top < screen) goal = 1;
      if (goal > item.shown) item.shown = Math.min(goal, item.shown + (goal - item.shown) * 0.04 + 0.002);
      item.el.style.opacity = item.shown;
      item.el.style.translate = "0 " + (1 - item.shown) * 70 + "px";
      if (item.shown < 1) return true;
      item.el.style.opacity = 1; // finished: stays visible
      item.el.style.translate = "";
      return false;
    });
    if (items.length) requestAnimationFrame(update);
  }
  afterLoader(update);
})();

// ============ HOW I WORK: card changes color when it reaches the middle of the screen ============
(function () {
  const steps = document.querySelectorAll(".process .step");
  if (!steps.length) return;
  let waiting = false;
  function update() {
    waiting = false;
    let best = null;
    let bestDist = Infinity;
    steps.forEach((s) => {
      const r = s.getBoundingClientRect();
      const dist = Math.abs(r.top + r.height / 2 - window.innerHeight / 2);
      if (dist < bestDist) { bestDist = dist; best = s; }
    });
    steps.forEach((s) => s.classList.toggle("active", s === best && bestDist < window.innerHeight * 0.4));
  }
  const queue = () => { if (!waiting) { waiting = true; requestAnimationFrame(update); } };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  update();
})();