// ============================================================
// Types
// ============================================================

interface Course {
  code: string;
  name: string;
}

interface Student {
  id: string;
  name: string;
  enrolled: Course[];
  waitlisted: Course[];
}

interface TradeRequest {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  give: Course;     // what the requester gives up (enrolled course)
  receive: Course;  // what the requester receives (waitlisted course they want)
  status: "pending" | "accepted" | "declined";
  timestamp: number;
}

interface TradeMatch {
  student: Student;
  give: Course;
  receive: Course;
}

// ============================================================
// Data
// ============================================================

const COURSE_CATALOG: Course[] = [
  { code: "MATH 1000", name: "Calculus I" },
  { code: "MATH 2000", name: "Calculus II" },
  { code: "MATH 3000", name: "Linear Algebra" },
  { code: "PHYS 1000", name: "Physics I" },
  { code: "PHYS 2000", name: "Physics II" },
  { code: "CS 1000",   name: "Intro to Computer Science" },
  { code: "CS 2000",   name: "Data Structures" },
  { code: "CS 3000",   name: "Algorithms" },
  { code: "CHEM 1000", name: "General Chemistry I" },
  { code: "CHEM 2000", name: "General Chemistry II" },
  { code: "BIO 1000",  name: "Biology I" },
  { code: "BIO 2000",  name: "Biology II" },
  { code: "ENG 1000",  name: "English Composition" },
  { code: "HIST 1000", name: "World History" },
  { code: "ECON 1000", name: "Microeconomics" },
  { code: "ECON 2000", name: "Macroeconomics" },
  { code: "PSY 1000",  name: "Intro to Psychology" },
  { code: "SOC 1000",  name: "Intro to Sociology" },
  { code: "STAT 1000", name: "Statistics I" },
  { code: "PHIL 1000", name: "Intro to Philosophy" },
];

const MOCK_STUDENTS: Student[] = [
  {
    id: "mock-alice",
    name: "Alice Chen",
    enrolled:   [{ code: "MATH 1000", name: "Calculus I" },       { code: "ENG 1000",  name: "English Composition" }],
    waitlisted: [{ code: "PHYS 1000", name: "Physics I" },         { code: "CS 2000",   name: "Data Structures" }],
  },
  {
    id: "mock-bob",
    name: "Bob Martinez",
    enrolled:   [{ code: "PHYS 1000", name: "Physics I" },         { code: "HIST 1000", name: "World History" }],
    waitlisted: [{ code: "MATH 1000", name: "Calculus I" },        { code: "ECON 1000", name: "Microeconomics" }],
  },
  {
    id: "mock-carol",
    name: "Carol Kim",
    enrolled:   [{ code: "CS 2000",   name: "Data Structures" },   { code: "STAT 1000", name: "Statistics I" }],
    waitlisted: [{ code: "PHYS 2000", name: "Physics II" },        { code: "MATH 2000", name: "Calculus II" }],
  },
  {
    id: "mock-dave",
    name: "Dave Wilson",
    enrolled:   [{ code: "ECON 1000", name: "Microeconomics" },    { code: "PSY 1000",  name: "Intro to Psychology" }],
    waitlisted: [{ code: "HIST 1000", name: "World History" },     { code: "CS 1000",   name: "Intro to Computer Science" }],
  },
  {
    id: "mock-emma",
    name: "Emma Johnson",
    enrolled:   [{ code: "CS 3000",   name: "Algorithms" },        { code: "MATH 3000", name: "Linear Algebra" }],
    waitlisted: [{ code: "CS 2000",   name: "Data Structures" },   { code: "STAT 1000", name: "Statistics I" }],
  },
  {
    id: "mock-frank",
    name: "Frank Nguyen",
    enrolled:   [{ code: "CHEM 1000", name: "General Chemistry I" }, { code: "BIO 1000", name: "Biology I" }],
    waitlisted: [{ code: "PHYS 1000", name: "Physics I" },           { code: "MATH 1000", name: "Calculus I" }],
  },
];

// ============================================================
// State
// ============================================================

let currentUser: Student | null = null;
let tradeRequests: TradeRequest[] = [];
let activeTab: "schedule" | "trades" | "requests" = "schedule";
let addingTo: "enrolled" | "waitlisted" | null = null;

// ============================================================
// Persistence
// ============================================================

function loadState(): void {
  const u = localStorage.getItem("cs_user");
  const r = localStorage.getItem("cs_requests");
  if (u) currentUser = JSON.parse(u);
  if (r) tradeRequests = JSON.parse(r);
}

function saveUser(): void {
  localStorage.setItem("cs_user", JSON.stringify(currentUser));
}

function saveRequests(): void {
  localStorage.setItem("cs_requests", JSON.stringify(tradeRequests));
}

// ============================================================
// Matching logic
// ============================================================

function findMatches(): TradeMatch[] {
  if (!currentUser) return [];
  const matches: TradeMatch[] = [];

  for (const student of MOCK_STUDENTS) {
    for (const myEnrolled of currentUser.enrolled) {
      const theyWantIt = student.waitlisted.some(c => c.code === myEnrolled.code);
      if (!theyWantIt) continue;

      for (const myWaitlisted of currentUser.waitlisted) {
        const theyHaveIt = student.enrolled.some(c => c.code === myWaitlisted.code);
        if (theyHaveIt) {
          matches.push({ student, give: myEnrolled, receive: myWaitlisted });
        }
      }
    }
  }

  return matches;
}

// ============================================================
// DOM helpers
// ============================================================

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  html?: string
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map(w => w[0])
    .join("")
    .toUpperCase();
}

// ============================================================
// Setup screen
// ============================================================

function renderSetup(): HTMLElement {
  const screen = el("div", "setup-screen");
  screen.innerHTML = `
    <div class="setup-card">
      <div class="brand setup-brand">
        <div class="brand-icon">⇄</div>
        <div class="brand-name">ClassSwap</div>
      </div>
      <p class="setup-tagline">Trade your waitlisted spot into the class you actually need.</p>
      <div class="setup-form">
        <label class="form-label" for="setup-name">Your name</label>
        <input class="input" id="setup-name" type="text" placeholder="e.g. Jordan Smith" autocomplete="off" />
        <button class="btn btn-primary btn-lg" id="setup-submit">Get Started →</button>
      </div>
      <p class="setup-note">Everything is stored locally — no account required.</p>
    </div>
  `;

  const submit = () => {
    const input = screen.querySelector<HTMLInputElement>("#setup-name")!;
    const name = input.value.trim();
    if (!name) {
      input.classList.add("input-error");
      input.focus();
      return;
    }
    currentUser = { id: `user-${Date.now()}`, name, enrolled: [], waitlisted: [] };
    saveUser();
    activeTab = "schedule";
    render();
  };

  screen.querySelector("#setup-submit")!.addEventListener("click", submit);
  screen.querySelector("#setup-name")!.addEventListener("keydown", (e) => {
    if ((e as KeyboardEvent).key === "Enter") submit();
  });

  setTimeout(() => screen.querySelector<HTMLInputElement>("#setup-name")?.focus(), 0);
  return screen;
}

// ============================================================
// Header
// ============================================================

function renderHeader(): HTMLElement {
  const header = el("header", "header");
  header.innerHTML = `
    <div class="header-inner">
      <div class="brand">
        <div class="brand-icon">⇄</div>
        <div class="brand-name">ClassSwap</div>
      </div>
      <div class="header-user">
        <div class="avatar">${initials(currentUser!.name)}</div>
        <span class="header-username">${currentUser!.name}</span>
        <button class="btn-ghost" id="reset-btn">Reset profile</button>
      </div>
    </div>
  `;

  header.querySelector("#reset-btn")!.addEventListener("click", () => {
    if (confirm("Clear your profile and all saved data?")) {
      localStorage.clear();
      currentUser = null;
      tradeRequests = [];
      activeTab = "schedule";
      render();
    }
  });

  return header;
}

// ============================================================
// Nav
// ============================================================

function renderNav(): HTMLElement {
  const matches = findMatches();
  const incomingCount = tradeRequests.filter(
    r => r.toId === currentUser!.id && r.status === "pending"
  ).length;

  const nav = el("nav", "nav");

  const tabs: { id: typeof activeTab; label: string; badge?: number }[] = [
    { id: "schedule", label: "My Schedule" },
    { id: "trades",   label: "Find Trades",  badge: matches.length || undefined },
    { id: "requests", label: "Requests",      badge: incomingCount || undefined },
  ];

  for (const tab of tabs) {
    const btn = el("button", `nav-tab${activeTab === tab.id ? " active" : ""}`);
    const labelSpan = el("span");
    labelSpan.textContent = tab.label;
    btn.appendChild(labelSpan);
    if (tab.badge) {
      const badge = el("span", "nav-badge");
      badge.textContent = String(tab.badge);
      btn.appendChild(badge);
    }
    btn.addEventListener("click", () => {
      activeTab = tab.id;
      render();
    });
    nav.appendChild(btn);
  }

  return nav;
}

// ============================================================
// Course chip
// ============================================================

function makeCourseChip(
  course: Course,
  variant: "enrolled" | "waitlisted",
  onRemove?: () => void
): HTMLElement {
  const chip = el("div", `course-chip chip-${variant}`);
  const text = el("div", "chip-text");
  text.innerHTML = `<span class="chip-code">${course.code}</span><span class="chip-name">${course.name}</span>`;
  chip.appendChild(text);
  if (onRemove) {
    const rmBtn = el("button", "chip-remove");
    rmBtn.textContent = "×";
    rmBtn.title = "Remove";
    rmBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      onRemove();
    });
    chip.appendChild(rmBtn);
  }
  return chip;
}

// ============================================================
// Schedule tab
// ============================================================

function renderSchedule(): HTMLElement {
  const div = el("div", "tab-content");

  const buildSection = (
    title: string,
    desc: string,
    variant: "enrolled" | "waitlisted",
    courses: Course[],
    onAdd: () => void,
    onRemove: (i: number) => void
  ) => {
    const section = el("section", "class-section");

    const hdr = el("div", "section-header");
    const hdrLeft = el("div");
    hdrLeft.innerHTML = `<h2 class="section-title">${title}</h2><p class="section-desc">${desc}</p>`;
    const addBtn = el("button", "btn btn-outline");
    addBtn.textContent = "+ Add Class";
    addBtn.addEventListener("click", onAdd);
    hdr.appendChild(hdrLeft);
    hdr.appendChild(addBtn);
    section.appendChild(hdr);

    if (courses.length === 0) {
      const empty = el("p", "empty-list");
      empty.textContent =
        variant === "enrolled"
          ? "No enrolled classes yet. Add classes you're currently in."
          : "No waitlisted classes yet. Add classes you're trying to get into.";
      section.appendChild(empty);
    } else {
      const list = el("div", "course-list");
      courses.forEach((course, i) => {
        list.appendChild(makeCourseChip(course, variant, () => {
          courses.splice(i, 1);
          saveUser();
          render();
        }));
      });
      section.appendChild(list);
    }

    return section;
  };

  div.appendChild(buildSection(
    "Enrolled Classes",
    "Classes you're currently registered in",
    "enrolled",
    currentUser!.enrolled,
    () => { addingTo = "enrolled"; render(); },
    (i) => { currentUser!.enrolled.splice(i, 1); saveUser(); render(); }
  ));

  div.appendChild(buildSection(
    "Waitlisted Classes",
    "Classes you want but can't get into",
    "waitlisted",
    currentUser!.waitlisted,
    () => { addingTo = "waitlisted"; render(); },
    (i) => { currentUser!.waitlisted.splice(i, 1); saveUser(); render(); }
  ));

  // Prompt toward Find Trades if both lists are non-empty
  if (currentUser!.enrolled.length > 0 && currentUser!.waitlisted.length > 0) {
    const hint = el("div", "find-trades-hint");
    const matches = findMatches();
    if (matches.length > 0) {
      hint.innerHTML = `
        <div class="hint-icon">🎉</div>
        <div>
          <strong>${matches.length} potential trade match${matches.length !== 1 ? "es" : ""} found!</strong>
          <p>Head to <em>Find Trades</em> to see who you can swap with.</p>
        </div>
      `;
    } else {
      hint.innerHTML = `
        <div class="hint-icon">🔍</div>
        <div>
          <strong>No matches yet</strong>
          <p>We'll surface matches as more students add their schedules.</p>
        </div>
      `;
    }
    div.appendChild(hint);
  }

  return div;
}

// ============================================================
// Find Trades tab
// ============================================================

function renderFindTrades(): HTMLElement {
  const div = el("div", "tab-content");

  if (currentUser!.enrolled.length === 0 || currentUser!.waitlisted.length === 0) {
    const empty = el("div", "empty-screen");
    empty.innerHTML = `
      <div class="empty-icon">📋</div>
      <h3>Set up your schedule first</h3>
      <p>Add your enrolled and waitlisted classes in <strong>My Schedule</strong> so we can find compatible trade partners.</p>
    `;
    div.appendChild(empty);
    return div;
  }

  const matches = findMatches();

  const pageHdr = el("div", "page-header");
  pageHdr.innerHTML = `
    <h2 class="page-title">Trade Matches</h2>
    <p class="page-desc">
      ${matches.length === 0
        ? "No matches found right now."
        : `${matches.length} potential trade${matches.length !== 1 ? "s" : ""} — both sides benefit equally.`}
    </p>
  `;
  div.appendChild(pageHdr);

  if (matches.length === 0) {
    const empty = el("div", "empty-screen");
    empty.innerHTML = `
      <div class="empty-icon">😕</div>
      <h3>No matches yet</h3>
      <p>Nobody in the current pool has a complementary schedule. Check back later as more students join.</p>
    `;
    div.appendChild(empty);
    return div;
  }

  for (const match of matches) {
    const sentRequest = tradeRequests.find(
      r =>
        r.fromId === currentUser!.id &&
        r.toId   === match.student.id &&
        r.give.code    === match.give.code &&
        r.receive.code === match.receive.code
    );

    const card = el("div", "trade-card");

    const cardHdr = el("div", "trade-card-header");
    cardHdr.innerHTML = `
      <div class="avatar avatar-md">${initials(match.student.name)}</div>
      <div class="trade-card-identity">
        <div class="trade-student-name">${match.student.name}</div>
        <div class="trade-student-sub">Open to trading</div>
      </div>
      ${sentRequest
        ? `<span class="status-pill pill-${sentRequest.status}">${capitalize(sentRequest.status)}</span>`
        : ""}
    `;
    card.appendChild(cardHdr);

    const exchange = el("div", "trade-exchange");
    exchange.innerHTML = `
      <div class="trade-leg">
        <div class="leg-label">You give up</div>
        <div class="leg-course chip-enrolled-display">
          <span class="leg-code">${match.give.code}</span>
          <span class="leg-name">${match.give.name}</span>
        </div>
      </div>
      <div class="trade-arrow">⇄</div>
      <div class="trade-leg">
        <div class="leg-label">You receive</div>
        <div class="leg-course chip-waitlisted-display">
          <span class="leg-code">${match.receive.code}</span>
          <span class="leg-name">${match.receive.name}</span>
        </div>
      </div>
    `;
    card.appendChild(exchange);

    if (!sentRequest) {
      const requestBtn = el("button", "btn btn-primary");
      requestBtn.textContent = "Request Trade";
      requestBtn.addEventListener("click", () => {
        const req: TradeRequest = {
          id:        `req-${Date.now()}`,
          fromId:    currentUser!.id,
          fromName:  currentUser!.name,
          toId:      match.student.id,
          toName:    match.student.name,
          give:      match.give,
          receive:   match.receive,
          status:    "pending",
          timestamp: Date.now(),
        };
        tradeRequests.push(req);
        saveRequests();
        render();
      });
      card.appendChild(requestBtn);
    } else if (sentRequest.status === "accepted") {
      const banner = el("div", "next-steps-banner");
      banner.innerHTML = `
        <strong>✅ Trade accepted!</strong> You and ${match.student.name} should now coordinate:
        drop your respective classes at the same time so each of you moves off the waitlist.
      `;
      card.appendChild(banner);
    }

    div.appendChild(card);
  }

  return div;
}

// ============================================================
// Requests tab
// ============================================================

function renderRequests(): HTMLElement {
  const div = el("div", "tab-content");

  const sent     = tradeRequests.filter(r => r.fromId === currentUser!.id);
  const received = tradeRequests.filter(r => r.toId   === currentUser!.id);

  const pageHdr = el("div", "page-header");
  pageHdr.innerHTML = `<h2 class="page-title">Trade Requests</h2>`;
  div.appendChild(pageHdr);

  // ---- Received ----
  const receivedSection = el("div", "requests-section");
  receivedSection.innerHTML = `
    <h3 class="req-section-title">
      Received
      ${received.length ? `<span class="req-count">${received.length}</span>` : ""}
    </h3>
  `;

  if (received.length === 0) {
    receivedSection.innerHTML += `<p class="empty-list">No incoming requests yet. When another student requests a trade with you, it will appear here.</p>`;
  } else {
    for (const req of received) {
      receivedSection.appendChild(makeRequestCard(req, "received"));
    }
  }

  // ---- Sent ----
  const sentSection = el("div", "requests-section");
  sentSection.innerHTML = `
    <h3 class="req-section-title">
      Sent
      ${sent.length ? `<span class="req-count">${sent.length}</span>` : ""}
    </h3>
  `;

  if (sent.length === 0) {
    sentSection.innerHTML += `<p class="empty-list">No sent requests yet. Find a match in <em>Find Trades</em> and request a swap.</p>`;
  } else {
    for (const req of sent) {
      sentSection.appendChild(makeRequestCard(req, "sent"));
    }
  }

  div.appendChild(receivedSection);
  div.appendChild(sentSection);
  return div;
}

function makeRequestCard(req: TradeRequest, perspective: "sent" | "received"): HTMLElement {
  const card = el("div", `request-card req-${req.status}`);

  const other = perspective === "sent" ? req.toName : req.fromName;

  const hdr = el("div", "request-card-header");
  hdr.innerHTML = `
    <div class="avatar avatar-sm">${initials(other)}</div>
    <div class="request-card-meta">
      <div class="request-other">
        ${perspective === "sent" ? `Request to <strong>${other}</strong>` : `<strong>${other}</strong> wants to trade`}
      </div>
      <div class="request-date">${new Date(req.timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</div>
    </div>
    <span class="status-pill pill-${req.status}">${capitalize(req.status)}</span>
  `;
  card.appendChild(hdr);

  const courses = el("div", "request-courses");
  courses.innerHTML = `
    <div class="req-course">
      <span class="req-label">You give up</span>
      <span class="req-code chip-enrolled-tag">${req.give.code}</span>
      <span class="req-course-name">${req.give.name}</span>
    </div>
    <div class="req-course">
      <span class="req-label">You receive</span>
      <span class="req-code chip-waitlisted-tag">${req.receive.code}</span>
      <span class="req-course-name">${req.receive.name}</span>
    </div>
  `;
  card.appendChild(courses);

  if (req.status === "accepted") {
    const banner = el("div", "next-steps-banner");
    banner.innerHTML = `<strong>✅ Trade confirmed!</strong> Coordinate with ${other} to drop your classes simultaneously so you both get off the waitlist.`;
    card.appendChild(banner);
  }

  if (req.status === "pending" && perspective === "received") {
    const actions = el("div", "request-actions");
    const acceptBtn = el("button", "btn btn-primary");
    acceptBtn.textContent = "Accept";
    acceptBtn.addEventListener("click", () => { req.status = "accepted"; saveRequests(); render(); });
    const declineBtn = el("button", "btn btn-outline");
    declineBtn.textContent = "Decline";
    declineBtn.addEventListener("click", () => { req.status = "declined"; saveRequests(); render(); });
    actions.appendChild(acceptBtn);
    actions.appendChild(declineBtn);
    card.appendChild(actions);
  }

  if (req.status === "pending" && perspective === "sent") {
    const cancelBtn = el("button", "btn btn-ghost-small");
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", () => {
      tradeRequests = tradeRequests.filter(r => r.id !== req.id);
      saveRequests();
      render();
    });
    card.appendChild(cancelBtn);
  }

  return card;
}

// ============================================================
// Add-class modal
// ============================================================

function renderModal(): HTMLElement {
  const overlay = el("div", "modal-overlay");
  const modal   = el("div", "modal");

  const existing = addingTo === "enrolled"
    ? currentUser!.enrolled.map(c => c.code)
    : currentUser!.waitlisted.map(c => c.code);

  // Don't let user add a course they're already enrolled in to waitlist and vice versa
  const crossList = addingTo === "enrolled"
    ? currentUser!.waitlisted.map(c => c.code)
    : currentUser!.enrolled.map(c => c.code);

  const label = addingTo === "enrolled" ? "Enrolled" : "Waitlisted";

  modal.innerHTML = `
    <div class="modal-header">
      <h3 class="modal-title">Add ${label} Class</h3>
      <button class="modal-close" id="modal-close">×</button>
    </div>
    <div class="modal-search">
      <input class="input" id="course-search" type="text" placeholder="Search by code or name…" autocomplete="off" />
    </div>
    <div class="course-picker" id="course-picker"></div>
  `;

  const buildList = (filter: string) => {
    const picker = modal.querySelector("#course-picker")!;
    picker.innerHTML = "";
    const results = COURSE_CATALOG
      .filter(c => !existing.includes(c.code) && !crossList.includes(c.code))
      .filter(c => {
        if (!filter) return true;
        const q = filter.toLowerCase();
        return c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q);
      });

    if (results.length === 0) {
      picker.innerHTML = `<p class="picker-empty">No courses match your search.</p>`;
      return;
    }

    for (const course of results) {
      const item = el("div", "picker-item");
      item.innerHTML = `<span class="picker-code">${course.code}</span><span class="picker-name">${course.name}</span>`;
      item.addEventListener("click", () => {
        if (addingTo === "enrolled") {
          currentUser!.enrolled.push(course);
        } else {
          currentUser!.waitlisted.push(course);
        }
        saveUser();
        addingTo = null;
        render();
      });
      picker.appendChild(item);
    }
  };

  buildList("");

  const close = () => { addingTo = null; render(); };
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  modal.querySelector("#modal-close")!.addEventListener("click", close);

  setTimeout(() => {
    const searchInput = modal.querySelector<HTMLInputElement>("#course-search");
    searchInput?.focus();
    searchInput?.addEventListener("input", () => buildList(searchInput.value));
  }, 0);

  overlay.appendChild(modal);
  return overlay;
}

// ============================================================
// Utilities
// ============================================================

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ============================================================
// Root render
// ============================================================

function render(): void {
  const app = document.getElementById("app");
  if (!app) return;
  app.innerHTML = "";

  if (!currentUser) {
    app.appendChild(renderSetup());
    return;
  }

  app.appendChild(renderHeader());
  app.appendChild(renderNav());

  const content = el("div", "content");
  if      (activeTab === "schedule")  content.appendChild(renderSchedule());
  else if (activeTab === "trades")    content.appendChild(renderFindTrades());
  else                                content.appendChild(renderRequests());
  app.appendChild(content);

  if (addingTo) app.appendChild(renderModal());
}

loadState();
render();
