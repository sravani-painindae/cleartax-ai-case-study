
(function () {
  const data = window.CLEAR_TAX_DATA;
  const state = {
    role: "preparer",
    section: "Work queue",
    selectedFieldId: "interest",
    selectedThreadId: 1,
    taskFilter: "All",
    docQuery: "",
    docStatus: "All",
    onboardingComplete: false,
    approved: {},
    aiDrawerOpen: false,
    activity: [
      "AI extracted taxable interest from Summit Bank 1099-INT.",
      "Jordan Lee opened Maya Patel's return.",
      "Avery Chen added an internal note."
    ]
  };

  const app = document.getElementById("app");

  const icons = {
    dashboard:"▦", return:"▤", docs:"▥", message:"◫", tasks:"☷", search:"⌕",
    ai:"✦", next:"›", check:"✓", warning:"!", clock:"◷", user:"●", eye:"◉",
    edit:"✎", lock:"◈", link:"↗", filter:"≡", back:"←", close:"×", send:"➤",
    help:"?", team:"♟", settings:"⚙", upload:"⇧", list:"☑"
  };

  function icon(name, extra="") {
    return `<span class="icon ${extra}">${icons[name] || "•"}</span>`;
  }

  function esc(value) {
    return String(value).replace(/[&<>"']/g, s => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
    }[s]));
  }

  function currentRole() {
    return data.roles[state.role];
  }

  function selectedField() {
    return data.returnFields.find(x => x.id === state.selectedFieldId) || data.returnFields[0];
  }

  function selectedThread() {
    return data.threads.find(x => x.id === state.selectedThreadId) || data.threads[0];
  }

  function badge(text) {
    const low = text.toLowerCase();
    let tone = "blue";
    if (low.includes("verified") || low.includes("processed") || low.includes("ready") || low.includes("complete")) tone = "green";
    else if (low.includes("waiting") || low.includes("needs") || low.includes("review")) tone = "amber";
    else if (low.includes("blocked") || low.includes("missing")) tone = "red";
    return `<span class="pill ${tone}">${esc(text)}</span>`;
  }

  function stateBadge(field) {
    const appliedState = state.approved[field.id] ? "verified" : field.state;
    const labels = {
      verified: `${icon("check")} Verified`,
      approval: `${icon("clock")} Needs approval`,
      ai: `${icon("ai")} AI extracted`,
      locked: `${icon("lock")} Calculated · locked`
    };
    return `<span class="state-badge ${appliedState}">${labels[appliedState]}</span>`;
  }

  function navIcon(item) {
    if (/home|queue|overview/i.test(item)) return "dashboard";
    if (/return|exception/i.test(item)) return "return";
    if (/document/i.test(item)) return "docs";
    if (/message/i.test(item)) return "message";
    if (/request|question/i.test(item)) return "tasks";
    if (/people|team/i.test(item)) return "team";
    if (/settings/i.test(item)) return "settings";
    return "list";
  }

  function renderShell() {
    const role = currentRole();
    app.innerHTML = `
      <div class="app-shell">
        <aside class="sidebar">
          <div class="brand">
            <div class="brand-mark">C</div>
            <div><strong>ClearTax</strong><span>AI Workspace</span></div>
          </div>

          <div class="context-label">WORKING AS</div>
          <select id="roleSelect" class="role-select">
            ${Object.entries(data.roles).map(([key, value]) =>
              `<option value="${key}" ${state.role===key?"selected":""}>${esc(value.label)}</option>`
            ).join("")}
          </select>

          <nav class="side-nav">
            ${role.nav.map(item => `
              <button class="nav-item ${state.section===item?"active":""}" data-section="${esc(item)}">
                ${icon(navIcon(item))}
                <span>${esc(item)}</span>
                ${item==="Requests" ? `<em>3</em>` : ""}
              </button>
            `).join("")}
          </nav>

          <div class="sidebar-bottom">
            <button class="nav-item">${icon("help")}<span>Help center</span></button>
            <button class="nav-item">${icon("settings")}<span>Settings</span></button>
            <div class="user-card">
              <div class="avatar">${role.name.split(" ").map(x=>x[0]).join("")}</div>
              <div><strong>${esc(role.name)}</strong><span>${esc(role.subtitle)}</span></div>
            </div>
          </div>
        </aside>

        <main class="main-area">
          <header class="topbar">
            <div class="breadcrumbs">
              <span>2025 Tax Year</span><b>›</b><strong>${esc(state.section)}</strong>
            </div>
            <div class="top-actions">
              <button class="icon-button" id="globalSearch">${icon("search")}</button>
              <button class="secondary-button" id="activityButton">${icon("ai")} AI activity</button>
            </div>
          </header>
          <div class="page-content" id="pageContent"></div>
        </main>

        <div id="overlayRoot"></div>
      </div>
    `;
    bindShellEvents();
    renderPage();
  }

  function bindShellEvents() {
    document.getElementById("roleSelect").addEventListener("change", e => {
      state.role = e.target.value;
      state.section = data.roles[state.role].nav[0];
      renderShell();
    });

    document.querySelectorAll(".nav-item[data-section]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.section = btn.dataset.section;
        renderShell();
      });
    });

    document.getElementById("activityButton").addEventListener("click", openActivity);
    document.getElementById("globalSearch").addEventListener("click", openGlobalSearch);
  }

  function renderPage() {
    const mount = document.getElementById("pageContent");

    if (state.role === "client" && state.section === "Home" && !state.onboardingComplete) {
      mount.innerHTML = onboardingPage();
      bindOnboarding();
      return;
    }

    if (["Work queue","Review queue","Firm overview","Home"].includes(state.section)) {
      mount.innerHTML = dashboardPage();
      bindDashboard();
      return;
    }

    if (["My return","Returns","Exceptions"].includes(state.section)) {
      mount.innerHTML = returnReviewPage();
      bindReturnReview();
      return;
    }

    if (["Messages","Requests","Questions"].includes(state.section)) {
      mount.innerHTML = collaborationPage();
      bindCollaboration();
      return;
    }

    if (state.section === "Documents") {
      mount.innerHTML = documentsPage();
      bindDocuments();
      return;
    }

    mount.innerHTML = placeholderPage();
  }

  function pageHeader(kicker, title, subtitle, action="") {
    return `
      <section class="page-header">
        <div>
          <span class="eyebrow">${esc(kicker)}</span>
          <h1>${esc(title)}</h1>
          <p>${esc(subtitle)}</p>
        </div>
        ${action}
      </section>
    `;
  }

  function dashboardPage() {
    const isClient = state.role === "client";

    if (isClient) {
      return `
        ${pageHeader("WELCOME BACK", "Your return is moving forward", "One item needs your input before your tax team can continue.")}
        <section class="next-action-card">
          <div class="next-action-icon">${icon("warning")}</div>
          <div>
            <span class="eyebrow">YOUR NEXT ACTION · ABOUT 2 MINUTES</span>
            <h2>Confirm one charitable donation</h2>
            <p>We found a receipt that may include membership benefits. Confirm the deductible amount so your preparer can continue.</p>
            <button class="primary-button" id="reviewDonation">Review donation ${icon("next")}</button>
          </div>
          <div class="due-box">${icon("clock")}<span>Requested by</span><strong>Aug 7</strong></div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <div><h2>Your return progress</h2><p>Plain-language status with the next owner shown.</p></div>
            <strong class="progress-number">42%</strong>
          </div>
          <div class="progress-wrap"><div class="progress-bar" style="width:42%"></div></div>
          <div class="timeline">
            ${data.workflow.map((w,i)=>`
              <div class="timeline-item ${w.state}">
                <span class="timeline-dot">${w.state==="done"?icon("check"):i+1}</span>
                <div><strong>${esc(w.label)}</strong><small>${esc(w.client)}</small></div>
              </div>
            `).join("")}
          </div>
        </section>
      `;
    }

    const tasks = data.tasks.filter(t => state.taskFilter === "All" || t.risk === state.taskFilter);
    return `
      ${pageHeader(
        "WEDNESDAY, AUGUST 5",
        "What needs attention now",
        "Ranked by deadline, blocking impact, risk, and review age.",
        `<button class="primary-button" id="openTopPriority">Open top priority ${icon("next")}</button>`
      )}

      <div class="command-bar">
        <strong>QUICK VIEWS</strong>
        <button class="command-chip">My blocked work</button>
        <button class="command-chip">Due in 48 hours</button>
        <button class="command-chip">High-risk review</button>
        <button class="command-chip">Recently changed</button>
      </div>

      <div class="hero-strip">
        <section class="hero-card">
          <span class="eyebrow" style="color:#bfe4d3">AI WORKLOAD BRIEF</span>
          <h2>Three returns are likely to miss target dates</h2>
          <p>The ranking model found one client blocker, one high-risk foreign income review, and one review queue bottleneck requiring action today.</p>
          <div class="hero-actions">
            <button class="primary-button" id="reviewRisk">Review highest risk</button>
            <button class="secondary-button" id="openActivityFromHero">${icon("ai")} Explain prioritization</button>
          </div>
        </section>
        <aside class="insight-card">
          <h3>Team signal</h3>
          <div class="insight-list">
            <div class="insight-item"><span>${icon("warning")}</span><div><strong>8 blocked returns</strong><small>3 older than five days</small></div></div>
            <div class="insight-item"><span>${icon("check")}</span><div><strong>17 ready for review</strong><small>Reviewer capacity available today</small></div></div>
          </div>
          <div class="mini-chart" aria-label="Weekly workload trend">
            ${[34,52,44,61,68,59,74].map((h,i)=>`<span style="height:${h}% ;animation-delay:${i*.05}s"></span>`).join("")}
          </div>
        </aside>
      </div>

      <div class="metrics-grid">
        ${metric("Needs action today","12","+3 since yesterday","danger")}
        ${metric("Blocked by client","8","Oldest: 6 days","warning")}
        ${metric("Ready for review","17","4 high-risk","success")}
        ${metric("Due this week","31","Across 84 returns","")}
      </div>

      <div class="workbench-grid">
      <section class="panel">
        <div class="panel-header">
          <div><h2>Prioritized work queue</h2><p>Every row explains why it is ranked.</p></div>
          <div class="segmented">
            ${["All","High","Medium","Low"].map(x =>
              `<button data-filter="${x}" class="${state.taskFilter===x?"selected":""}">${x}</button>`
            ).join("")}
          </div>
        </div>

        <div class="task-table">
          <div class="task-row task-head">
            <span>Priority</span><span>Client & action</span><span>Stage</span><span>Owner</span><span>Due</span><span></span>
          </div>
          ${tasks.map((t,idx)=>`
            <div class="task-row">
              <span><strong class="rank">${idx+1}</strong><small>Score ${t.score}</small></span>
              <span><strong>${esc(t.client)}</strong><small>${esc(t.title)}</small><em>${t.blocker?"Blocks workflow · ":""}${esc(t.risk)} risk</em></span>
              <span>${badge(t.stage)}</span>
              <span>${esc(t.owner)}</span>
              <span><strong>${esc(t.due)}</strong></span>
              <button class="row-button open-return" data-field="charity">${icon("next")}</button>
            </div>
          `).join("")}
        </div>
      </section>

      <aside class="panel" style="padding:18px">
        <div class="panel-header" style="padding:0 0 14px;border:0">
          <div><h2>Why this queue order?</h2><p>Transparent prioritization signals.</p></div>
        </div>
        <div class="priority-summary">
          <div class="priority-card"><strong>Deadline pressure</strong><span>Tasks due today receive the highest time weight.</span><div class="priority-meter"><i style="width:92%"></i></div></div>
          <div class="priority-card"><strong>Blocking impact</strong><span>Items preventing downstream review are promoted.</span><div class="priority-meter"><i style="width:84%"></i></div></div>
          <div class="priority-card"><strong>Tax risk</strong><span>Complexity and filing exposure affect score.</span><div class="priority-meter"><i style="width:76%"></i></div></div>
          <div class="risk-legend"><span><i class="risk-dot high"></i>High</span><span><i class="risk-dot medium"></i>Medium</span><span><i class="risk-dot low"></i>Low</span></div>
        </div>
      </aside>
      </div>
    `;
  }

  function metric(label,value,note,tone) {
    return `<div class="metric-card ${tone}"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(note)}</small></div>`;
  }

  function bindDashboard() {
    const open = () => {
      state.section = state.role==="client" ? "My return" : "Returns";
      state.selectedFieldId = "charity";
      renderShell();
    };
    document.getElementById("openTopPriority")?.addEventListener("click", open);
    document.getElementById("reviewRisk")?.addEventListener("click", open);
    document.getElementById("openActivityFromHero")?.addEventListener("click", openActivity);
    document.getElementById("reviewDonation")?.addEventListener("click", open);
    document.querySelectorAll(".open-return").forEach(b=>b.addEventListener("click", open));
    document.querySelectorAll("[data-filter]").forEach(b=>b.addEventListener("click", ()=>{
      state.taskFilter = b.dataset.filter;
      renderPage();
    }));
  }

  function returnReviewPage() {
    const field = selectedField();
    const isClient = state.role==="client";
    return `
      ${pageHeader(
        "MAYA PATEL · 2025 INDIVIDUAL RETURN",
        "Return review",
        "Every value is linked to its evidence, transformation, and verification state.",
        `<div class="status-cluster">${badge(isClient?"Waiting on you":"Preparation · blocked")}<span>Next owner: <strong>${isClient?"Maya Patel":"Client"}</strong></span></div>`
      )}

      <div class="context-ribbon">
        ${icon("back")}<span>Opened from:</span><strong>Task · Resolve charitable contribution warning</strong>
        <b>›</b><span>Linked message</span><b>›</b><span>Donation receipts</span>
      </div>

      <div class="review-grid">
        <section class="panel return-pane">
          <div class="panel-header">
            <div><h2>Form 1040 & schedules</h2><p>Click any value to inspect its source.</p></div>
            ${badge("4 fields shown")}
          </div>

          ${data.returnFields.map(f=>`
            <button class="field-card ${f.id===field.id?"selected":""}" data-field="${f.id}">
              <div><span class="field-line">${esc(f.line)}</span><strong>${esc(f.label)}</strong><small>${esc(f.source)}</small></div>
              <div class="field-value"><b>${esc(f.value)}</b>${stateBadge(f)}</div>
            </button>
          `).join("")}
        </section>

        <section class="panel source-pane">
          <div class="source-header">
            <div>
              <span class="eyebrow">SOURCE EVIDENCE</span>
              <h2>${esc(field.source)}</h2>
              <p>${esc(field.page)}</p>
            </div>
            <button class="secondary-button" id="openDocument">${icon("eye")} Open full document</button>
          </div>

          <div class="document-viewer">
            <div class="doc-toolbar"><span>${esc(field.page)}</span><span>125%</span></div>
            <div class="paper">
              <div class="paper-title">2025 TAX DOCUMENT</div>
              <div class="paper-line"></div>
              <div class="paper-line short"></div>
              <div class="highlight-box">
                <span>${esc(field.evidence)}</span>
                <strong>${esc(field.sourceValue)}</strong>
              </div>
              <div class="paper-line"></div>
              <div class="paper-line"></div>
              <div class="paper-line short"></div>
            </div>
          </div>

          <div class="traceability-flow">
            ${traceStep("1","Source value",field.sourceValue)}
            <span class="trace-arrow">›</span>
            ${traceStep("2","Transformation",field.transform)}
            <span class="trace-arrow">›</span>
            ${traceStep("3","Return field",field.value)}
          </div>

          <div class="ai-summary">
            <div>${icon("ai")}<strong>AI confidence: ${field.confidence}%</strong></div>
            <p>${field.confidence < 80 ? "Lower confidence because document language may include a non-deductible benefit." : "High confidence based on the evidence and matching tax concept."}</p>
            <button class="text-button" id="openAI">See reasoning and take action ${icon("next")}</button>
          </div>
        </section>
      </div>
    `;
  }

  function traceStep(number,title,body) {
    return `<div class="trace-step"><span>${number}</span><div><strong>${esc(title)}</strong><small>${esc(body)}</small></div></div>`;
  }

  function bindReturnReview() {
    document.querySelectorAll(".field-card").forEach(btn=>btn.addEventListener("click", ()=>{
      state.selectedFieldId = btn.dataset.field;
      renderPage();
    }));
    document.getElementById("openAI").addEventListener("click", openAIDrawer);
    document.getElementById("openDocument").addEventListener("click", openDocumentModal);
  }

  function collaborationPage() {
    const isClient = state.role==="client";
    const threads = isClient ? data.threads.filter(t=>t.visibility==="client") : data.threads;
    if (!threads.some(t=>t.id===state.selectedThreadId)) state.selectedThreadId = threads[0].id;
    const thread = selectedThread();

    return `
      ${pageHeader(
        "CONTEXTUAL COLLABORATION",
        "Issues & conversations",
        "Messages stay attached to the document, field, or task they are about.",
        isClient ? "" : `<button class="primary-button" id="newRequest">New request</button>`
      )}

      <div class="message-grid">
        <section class="panel thread-list">
          <div class="search-box">${icon("search")}<input id="threadSearch" placeholder="Search issues or documents" /></div>
          <div id="threadResults">
            ${threads.map(t=>threadCard(t)).join("")}
          </div>
        </section>

        <section class="panel conversation">
          <div class="conversation-header">
            <div>
              <span class="visibility ${thread.visibility}">${thread.visibility==="internal"?"Internal firm note":"Client visible"}</span>
              <h2>${esc(thread.title)}</h2>
              <p>${icon("link")}${esc(thread.context)}</p>
            </div>
            <div class="owner-box"><span>Next action owner</span><strong>${esc(thread.owner)}</strong></div>
          </div>

          <div class="message-list">
            ${thread.messages.map(m=>`
              <div class="message">
                <div class="avatar small">${m.from.split(" ").map(x=>x[0]).join("")}</div>
                <div>
                  <div class="message-meta"><strong>${esc(m.from)}</strong><span>${esc(m.role)} · ${esc(m.time)}</span></div>
                  <p>${esc(m.body)}</p>
                </div>
              </div>
            `).join("")}
          </div>

          <div class="composer">
            ${isClient ? "" : `
              <div class="visibility-toggle">
                <button data-vis="client" class="selected">${icon("eye")} Client visible</button>
                <button data-vis="internal">${icon("lock")} Internal note</button>
              </div>
            `}
            <textarea id="messageInput" placeholder="${isClient?"Reply to your tax team…":"Write a contextual message…"}"></textarea>
            <div class="composer-bottom">
              <span>This reply stays linked to ${esc(thread.context)}</span>
              <button class="primary-button" id="sendMessage">${icon("send")} Send</button>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function threadCard(t) {
    return `
      <button class="thread-card ${state.selectedThreadId===t.id?"active":""}" data-thread="${t.id}">
        <div><strong>${esc(t.title)}</strong><small>${icon("link")}${esc(t.context)}</small></div>
        <span class="visibility ${t.visibility}">${t.visibility==="internal"?"Internal":"Client visible"}</span>
        <p>${esc(t.status)} · Next: ${esc(t.owner)}</p>
      </button>
    `;
  }

  function bindCollaboration() {
    let visibility = "client";
    document.querySelectorAll(".thread-card").forEach(btn=>btn.addEventListener("click", ()=>{
      state.selectedThreadId = Number(btn.dataset.thread);
      renderPage();
    }));

    document.querySelectorAll("[data-vis]").forEach(btn=>btn.addEventListener("click", ()=>{
      visibility = btn.dataset.vis;
      document.querySelectorAll("[data-vis]").forEach(x=>x.classList.toggle("selected",x===btn));
    }));

    document.getElementById("sendMessage").addEventListener("click", ()=>{
      const input = document.getElementById("messageInput");
      const body = input.value.trim();
      if (!body) {
        toast("Write a message first.");
        return;
      }
      const thread = selectedThread();
      thread.messages.push({from:currentRole().name,role:currentRole().label,body,time:"Just now"});
      if (state.role!=="client") thread.visibility = visibility;
      state.activity.unshift(`${currentRole().name} added a ${visibility==="internal"?"firm-only note":"client-visible message"}.`);
      renderPage();
      toast("Message added to this issue.");
    });

    document.getElementById("threadSearch").addEventListener("input", e=>{
      const term = e.target.value.toLowerCase();
      document.querySelectorAll(".thread-card").forEach(card=>{
        card.style.display = card.textContent.toLowerCase().includes(term) ? "" : "none";
      });
    });

    document.getElementById("newRequest")?.addEventListener("click", openNewRequestModal);
  }

  function documentsPage() {
    const docs = filteredDocuments();
    return `
      ${pageHeader(
        "240 MOCK DOCUMENTS",
        "Document workspace",
        "Search, filter, and progressively reveal detail without losing return context.",
        `<button class="primary-button" id="uploadDocs">${icon("upload")} Upload documents</button>`
      )}

      <section class="panel">
        <div class="document-filters">
          <div class="search-box wide">${icon("search")}<input id="docSearch" value="${esc(state.docQuery)}" placeholder="Search 240 documents…" /></div>
          <div class="filter-select">${icon("filter")}
            <select id="docStatus">
              ${["All","Verified","Needs review","Missing detail","Processed"].map(x=>`<option ${state.docStatus===x?"selected":""}>${x}</option>`).join("")}
            </select>
          </div>
          <strong>${docs.length} results</strong>
        </div>

        <div class="doc-table">
          <div class="doc-row doc-head">
            <span>Document</span><span>Year</span><span>Status</span><span>AI confidence</span><span>Connections</span><span></span>
          </div>
          ${docs.slice(0,40).map(d=>`
            <div class="doc-row">
              <span>${icon("docs")}<div><strong>${esc(d.name)}</strong><small>${esc(d.type)}</small></div></span>
              <span>${d.year}</span>
              <span>${badge(d.status)}</span>
              <span>${d.confidence}%</span>
              <span>${esc(d.linked)}</span>
              <button class="row-button open-doc-return" data-id="${d.id}">${icon("next")}</button>
            </div>
          `).join("")}
        </div>
        ${docs.length>40 ? `<div class="table-footer">Showing 40 of ${docs.length}. Refine search or filters to narrow results.</div>` : ""}
      </section>
    `;
  }

  function filteredDocuments() {
    return data.documents.filter(d=>{
      const hay = `${d.name} ${d.type} ${d.status}`.toLowerCase();
      return hay.includes(state.docQuery.toLowerCase()) &&
        (state.docStatus==="All" || d.status===state.docStatus);
    });
  }

  function bindDocuments() {
    document.getElementById("docSearch").addEventListener("input", e=>{
      state.docQuery = e.target.value;
      renderPage();
      requestAnimationFrame(()=> {
        const el = document.getElementById("docSearch");
        el.focus();
        el.setSelectionRange(el.value.length,el.value.length);
      });
    });
    document.getElementById("docStatus").addEventListener("change", e=>{
      state.docStatus = e.target.value;
      renderPage();
    });
    document.querySelectorAll(".open-doc-return").forEach(btn=>btn.addEventListener("click", ()=>{
      const id = Number(btn.dataset.id);
      state.selectedFieldId = data.returnFields[id % data.returnFields.length].id;
      state.section = state.role==="client" ? "My return" : "Returns";
      renderShell();
    }));
    document.getElementById("uploadDocs").addEventListener("click", ()=>toast("Upload is simulated in this prototype."));
  }

  function onboardingPage() {
    return `
      <section class="onboarding-hero">
        <span class="eyebrow">WELCOME, MAYA</span>
        <h1>Let’s get your 2025 return started</h1>
        <p>Three guided steps. Most clients finish this setup in about 12 minutes.</p>
      </section>

      <div class="onboarding-layout">
        <section class="panel onboarding-main">
          <div class="step-top"><span>Step 1 of 3</span><strong>About 4 minutes</strong></div>
          <h2>Upload your first tax document</h2>
          <p>Start with a W-2 or 1099. We will identify the document, extract key values, and show you exactly what we found.</p>
          <div class="dropzone">
            ${icon("upload")}
            <strong>Drop a document here</strong>
            <span>or choose a sample for this prototype</span>
            <button class="primary-button" id="useSample">Use sample W-2</button>
          </div>
          <div class="trust-note">
            ${icon("check")}
            <div><strong>You stay in control</strong><p>AI-extracted values are never filed without review and approval.</p></div>
          </div>
        </section>

        <aside class="panel setup-steps">
          <h3>Your setup</h3>
          ${setupStep(1,"Upload a document","Start here",true)}
          ${setupStep(2,"Answer basics","5 short questions",false)}
          ${setupStep(3,"Invite spouse","Optional",false)}
          <div class="deferred-note">${icon("lock")}<p>Advanced tax sections stay hidden until they become relevant.</p></div>
        </aside>
      </div>
    `;
  }

  function setupStep(num,title,subtitle,active) {
    return `<div class="setup-step ${active?"active":""}"><span>${num}</span><div><strong>${title}</strong><small>${subtitle}</small></div></div>`;
  }

  function bindOnboarding() {
    document.getElementById("useSample").addEventListener("click", ()=>{
      state.onboardingComplete = true;
      state.activity.unshift("Maya Patel completed first-run document setup.");
      renderPage();
      toast("Sample W-2 added. Your dashboard is ready.");
    });
  }

  function placeholderPage() {
    return `
      ${pageHeader(
        "ROLE-AWARE WORKSPACE",
        state.section,
        `This view is tailored to the ${currentRole().label} context while staying inside the same product shell.`
      )}
      <div class="preview-banner"><span><b>Prototype note:</b> This screen demonstrates navigation and permission architecture rather than a full production workflow.</span>${badge("Role aware")}</div>
      <section class="panel" style="padding:24px">
        <div class="empty-state">
          <div class="empty-icon">${icon("team")}</div>
          <h1>${esc(state.section)}</h1>
          <p>This area demonstrates that the same product shell adapts to the ${esc(currentRole().label)} role. Navigation, actions, terminology, and information density change without creating a separate product.</p>
          <div class="permission-card">${icon("lock")}<div><strong>Permission-aware interaction</strong><p>Unavailable actions are explained rather than silently hidden when context matters.</p></div></div>
        </div>
        <div class="role-cards">
          ${Object.entries(data.roles).map(([key,r])=>`<div class="role-card ${key===state.role?"active":""}"><strong>${esc(r.label)}</strong><span>${esc(r.nav.join(" · "))}</span></div>`).join("")}
        </div>
      </section>
    `;
  }

  function openAIDrawer() {
    const field = selectedField();
    const root = document.getElementById("overlayRoot");
    root.innerHTML = `
      <div class="overlay" id="overlay">
        <aside class="drawer">
          <div class="drawer-header">
            <div><span class="eyebrow">AI DECISION DETAIL</span><h2>${esc(field.label)}</h2></div>
            <button class="icon-button" id="closeDrawer">${icon("close")}</button>
          </div>

          <div class="confidence-card">
            <div class="confidence-ring"><strong>${field.confidence}%</strong><span>confidence</span></div>
            <div><strong>${field.confidence < 80 ? "Review recommended" : "High confidence"}</strong><p>${esc(field.reason)}</p></div>
          </div>

          <section class="explain-section"><h3>What the AI did</h3><p>Located a likely tax-relevant amount, mapped it to ${esc(field.line)}, and applied the displayed transformation.</p></section>
          <section class="explain-section"><h3>Why it made this recommendation</h3><ul><li>Document label matched the expected tax concept.</li><li>Amount format and tax year were consistent.</li><li>No conflicting values were found in linked documents.</li></ul></section>
          <section class="explain-section warning-box"><h3>Uncertainty</h3><p>${field.confidence < 80 ? "The receipt may include goods or benefits that reduce the deductible amount." : "Minor uncertainty remains because extraction is simulated."}</p></section>
          <section class="explain-section"><h3>Evidence</h3><div class="evidence-row"><span>${esc(field.source)}</span><strong>${esc(field.sourceValue)}</strong></div></section>

          <section class="explain-section">
            <h3>Decision history</h3>
            <div class="audit-timeline">
              <div class="audit-event"><i></i><div><strong>Document classified</strong><small>AI · Aug 5, 9:12 AM</small></div></div>
              <div class="audit-event"><i></i><div><strong>Value extracted</strong><small>${esc(field.sourceValue)} · confidence ${field.confidence}%</small></div></div>
              <div class="audit-event"><i></i><div><strong>Awaiting human decision</strong><small>Current state</small></div></div>
            </div>
          </section>

          <div class="drawer-actions">
            <button class="secondary-button" id="correctValue">${icon("edit")} Correct value</button>
            <button class="primary-button" id="approveValue">${icon("check")} Approve</button>
          </div>
          <p class="audit-note">Any correction is recorded with user, time, prior value, and reason.</p>
        </aside>
      </div>
    `;
    document.getElementById("closeDrawer").addEventListener("click", ()=>root.innerHTML="");
    document.getElementById("overlay").addEventListener("click", e=>{ if(e.target.id==="overlay") root.innerHTML=""; });
    document.getElementById("approveValue").addEventListener("click", ()=>{
      state.approved[field.id] = true;
      state.activity.unshift(`${currentRole().name} approved ${field.label}.`);
      root.innerHTML="";
      renderPage();
      toast("AI value approved and marked verified.");
    });
    document.getElementById("correctValue").addEventListener("click", ()=>openCorrectionModal(field));
  }

  function openCorrectionModal(field) {
    const root = document.getElementById("overlayRoot");
    root.innerHTML = `
      <div class="overlay" id="overlay">
        <div class="modal">
          <div class="modal-header"><div><span class="eyebrow">CORRECTION WORKFLOW</span><h2>Correct ${esc(field.label)}</h2></div><button class="icon-button" id="closeModal">${icon("close")}</button></div>
          <label>Corrected value<input id="correctedValue" value="${esc(field.value.replace("$",""))}" /></label>
          <label>Reason for correction<textarea id="correctionReason" placeholder="Explain what the AI missed…"></textarea></label>
          <div class="modal-actions"><button class="secondary-button" id="cancelCorrection">Cancel</button><button class="primary-button" id="saveCorrection">Save correction</button></div>
        </div>
      </div>
    `;
    const close=()=>root.innerHTML="";
    document.getElementById("closeModal").onclick=close;
    document.getElementById("cancelCorrection").onclick=close;
    document.getElementById("saveCorrection").onclick=()=>{
      const reason=document.getElementById("correctionReason").value.trim();
      if(!reason){toast("Add a reason so the correction is auditable.");return;}
      state.approved[field.id]=true;
      state.activity.unshift(`${currentRole().name} corrected ${field.label}: ${reason}`);
      close();
      renderPage();
      toast("Correction saved with an audit note.");
    };
  }

  function openDocumentModal() {
    const field = selectedField();
    const root = document.getElementById("overlayRoot");
    root.innerHTML = `
      <div class="overlay" id="overlay">
        <div class="document-modal">
          <div class="modal-header"><div><span class="eyebrow">FULL SOURCE DOCUMENT</span><h2>${esc(field.source)}</h2></div><button class="icon-button" id="closeDoc">${icon("close")}</button></div>
          <div class="full-paper">
            <h3>2025 TAX DOCUMENT</h3>
            <p>Recipient: Maya Patel</p>
            <div class="full-lines"></div>
            <div class="source-highlight"><span>${esc(field.evidence)}</span><strong>${esc(field.sourceValue)}</strong></div>
            <div class="full-lines"></div>
          </div>
        </div>
      </div>
    `;
    const close=()=>root.innerHTML="";
    document.getElementById("closeDoc").onclick=close;
    document.getElementById("overlay").onclick=e=>{if(e.target.id==="overlay")close()};
  }

  function openActivity() {
    const root=document.getElementById("overlayRoot");
    root.innerHTML=`
      <div class="overlay" id="overlay">
        <aside class="drawer narrow">
          <div class="drawer-header"><div><span class="eyebrow">TRACEABLE SYSTEM ACTIVITY</span><h2>AI & review activity</h2></div><button class="icon-button" id="closeActivity">${icon("close")}</button></div>
          <div class="activity-list">
            ${state.activity.map((a,i)=>`<div class="activity-item"><span>${icon(i===0?"ai":"check")}</span><div><strong>${esc(a)}</strong><small>${i===0?"Just now":`${i+1} hours ago`}</small></div></div>`).join("")}
          </div>
        </aside>
      </div>`;
    document.getElementById("closeActivity").onclick=()=>root.innerHTML="";
  }

  function openGlobalSearch() {
    const root=document.getElementById("overlayRoot");
    root.innerHTML=`
      <div class="overlay search-overlay" id="overlay">
        <div class="search-modal">
          <div class="search-box large">${icon("search")}<input id="globalSearchInput" autofocus placeholder="Search returns, documents, messages, or clients…" /></div>
          <div class="search-hints"><span>Try “Maya Patel”</span><span>“charitable”</span><span>“1099”</span></div>
          <div id="searchResults" class="global-results"></div>
        </div>
      </div>`;
    const input=document.getElementById("globalSearchInput");
    input.focus();
    input.addEventListener("input",()=>{
      const q=input.value.toLowerCase().trim();
      const results=[];
      if(q){
        data.tasks.filter(x=>JSON.stringify(x).toLowerCase().includes(q)).slice(0,4).forEach(x=>results.push({type:"Task",title:x.title,meta:x.client}));
        data.documents.filter(x=>JSON.stringify(x).toLowerCase().includes(q)).slice(0,4).forEach(x=>results.push({type:"Document",title:x.name,meta:x.status}));
        data.threads.filter(x=>JSON.stringify(x).toLowerCase().includes(q)).slice(0,4).forEach(x=>results.push({type:"Conversation",title:x.title,meta:x.context}));
      }
      document.getElementById("searchResults").innerHTML=results.length?results.map(r=>`<button><span>${r.type}</span><strong>${esc(r.title)}</strong><small>${esc(r.meta)}</small></button>`).join(""):`<p>${q?"No matching objects.":"Search preserves context across connected objects."}</p>`;
    });
    document.getElementById("overlay").onclick=e=>{if(e.target.id==="overlay")root.innerHTML=""};
  }

  function openNewRequestModal() {
    const root=document.getElementById("overlayRoot");
    root.innerHTML=`
      <div class="overlay">
        <div class="modal">
          <div class="modal-header"><div><span class="eyebrow">CONTEXTUAL REQUEST</span><h2>Create client request</h2></div><button class="icon-button" id="closeRequest">${icon("close")}</button></div>
          <label>Request title<input id="requestTitle" placeholder="Example: Upload missing brokerage statement" /></label>
          <label>Linked context<select id="requestContext"><option>Donation receipts bundle</option><option>Schedule C · Home office</option><option>Investment income</option></select></label>
          <label>Owner<select id="requestOwner"><option>Maya Patel</option><option>Jordan Lee</option></select></label>
          <div class="modal-actions"><button class="secondary-button" id="cancelRequest">Cancel</button><button class="primary-button" id="createRequest">Create request</button></div>
        </div>
      </div>`;
    const close=()=>root.innerHTML="";
    document.getElementById("closeRequest").onclick=close;
    document.getElementById("cancelRequest").onclick=close;
    document.getElementById("createRequest").onclick=()=>{
      const title=document.getElementById("requestTitle").value.trim();
      if(!title){toast("Enter a request title.");return;}
      data.threads.unshift({id:Date.now(),title,context:document.getElementById("requestContext").value,visibility:"client",owner:document.getElementById("requestOwner").value,status:"Open request",messages:[{from:currentRole().name,role:currentRole().label,body:title,time:"Just now"}]});
      state.selectedThreadId=data.threads[0].id;
      close();renderPage();toast("Client request created.");
    };
  }

  function toast(message) {
    let node=document.querySelector(".toast");
    if(node)node.remove();
    node=document.createElement("div");
    node.className="toast";
    node.textContent=message;
    document.body.appendChild(node);
    setTimeout(()=>node.classList.add("show"),10);
    setTimeout(()=>{node.classList.remove("show");setTimeout(()=>node.remove(),250)},2400);
  }

  renderShell();
})();
