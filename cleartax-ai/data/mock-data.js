
window.CLEAR_TAX_DATA = {
  roles: {
    client: {
      label: "Client",
      name: "Maya Patel",
      subtitle: "Individual taxpayer",
      nav: ["Home", "My return", "Documents", "Questions", "Messages"]
    },
    preparer: {
      label: "Preparer",
      name: "Jordan Lee",
      subtitle: "Tax associate",
      nav: ["Work queue", "Returns", "Documents", "Requests", "Messages"]
    },
    reviewer: {
      label: "Reviewer",
      name: "Avery Chen",
      subtitle: "Senior CPA",
      nav: ["Review queue", "Returns", "Exceptions", "Team", "Messages"]
    },
    admin: {
      label: "Firm admin",
      name: "Riley Morgan",
      subtitle: "Operations",
      nav: ["Firm overview", "People", "Returns", "Templates", "Settings"]
    }
  },

  workflow: [
    { label: "Documents collected", client: "Complete", staff: "Complete", state: "done" },
    { label: "Preparation", client: "Your tax team is preparing your return", staff: "In progress", state: "done" },
    { label: "Client questions", client: "1 item needs you", staff: "Blocked by client", state: "current" },
    { label: "CPA review", client: "Upcoming", staff: "Not started", state: "upcoming" },
    { label: "Ready to file", client: "Upcoming", staff: "Not started", state: "upcoming" }
  ],

  returnFields: [
    {
      id: "wages",
      line: "Form 1040 · Line 1a",
      label: "Wages, salaries, tips",
      value: "$128,450",
      state: "verified",
      confidence: 99,
      source: "2025 W-2 · Northstar Labs",
      page: "Page 1 · Box 1",
      sourceValue: "$128,450.00",
      transform: "No transformation. Currency normalized to whole dollars.",
      evidence: "Employer wages, tips, and other compensation",
      reason: "Exact label match, expected tax year, and no conflicting value."
    },
    {
      id: "interest",
      line: "Schedule B · Line 1",
      label: "Taxable interest",
      value: "$1,842",
      state: "approval",
      confidence: 86,
      source: "2025 1099-INT · Summit Bank",
      page: "Page 1 · Box 1",
      sourceValue: "$1,841.62",
      transform: "$1,841.62 rounded to nearest whole dollar → $1,842",
      evidence: "Interest income",
      reason: "Field label and payer type match. Amount rounded according to tax form conventions."
    },
    {
      id: "charity",
      line: "Schedule A · Line 12",
      label: "Charitable contributions",
      value: "$4,250",
      state: "ai",
      confidence: 71,
      source: "Donation receipts bundle",
      page: "Pages 2, 4, 6 and 8",
      sourceValue: "$1,000 + $1,500 + $750 + $1,000",
      transform: "Four eligible receipts summed → $4,250",
      evidence: "Cash contributions to qualifying organizations",
      reason: "Four receipts appear deductible, but one may include membership benefits."
    },
    {
      id: "agi",
      line: "Form 1040 · Line 11",
      label: "Adjusted gross income",
      value: "$136,912",
      state: "locked",
      confidence: 100,
      source: "Calculated field",
      page: "Derived from return",
      sourceValue: "$138,604 total income − $1,692 adjustments",
      transform: "Calculated automatically from approved upstream fields.",
      evidence: "System calculation",
      reason: "This is a deterministic calculation based on approved upstream values."
    }
  ],

  threads: [
    {
      id: 1,
      title: "Confirm home office square footage",
      context: "Schedule C · Home office deduction",
      visibility: "client",
      owner: "Maya Patel",
      status: "Waiting on client",
      messages: [
        { from: "Jordan Lee", role: "CPA", body: "Can you confirm the office is used exclusively for work and is 180 sq ft?", time: "Aug 4 · 10:15 AM" },
        { from: "Maya Patel", role: "Client", body: "Yes, it is a separate room used only for my consulting work.", time: "Aug 4 · 4:42 PM" }
      ]
    },
    {
      id: 2,
      title: "Review charitable receipt classification",
      context: "Donation receipts bundle · Page 6",
      visibility: "internal",
      owner: "Avery Chen",
      status: "Internal review",
      messages: [
        { from: "Jordan Lee", role: "Preparer", body: "AI classified the museum payment as deductible. Membership benefits may reduce the eligible amount.", time: "Aug 5 · 9:20 AM" },
        { from: "Avery Chen", role: "Reviewer", body: "Good catch. Keep this internal until we confirm the benefit value.", time: "Aug 5 · 9:44 AM" }
      ]
    },
    {
      id: 3,
      title: "Missing brokerage statement",
      context: "Document request · Investment income",
      visibility: "client",
      owner: "Maya Patel",
      status: "Waiting on client",
      messages: [
        { from: "Jordan Lee", role: "CPA", body: "Please upload the consolidated 1099 from Horizon Brokerage.", time: "Aug 3 · 2:10 PM" }
      ]
    }
  ],

  tasks: [
    { id: 1, client: "Maya Patel", title: "Resolve charitable contribution warning", due: "Today", risk: "High", blocker: true, stage: "Preparation", owner: "Jordan Lee", score: 98 },
    { id: 2, client: "Olivia Nguyen", title: "Review foreign income disclosures", due: "Today", risk: "High", blocker: false, stage: "Review", owner: "Avery Chen", score: 94 },
    { id: 3, client: "Noah Williams", title: "Send missing 1099 request", due: "Tomorrow", risk: "Medium", blocker: true, stage: "Documents", owner: "Jordan Lee", score: 82 },
    { id: 4, client: "Ethan Brown", title: "Approve depreciation schedule", due: "Aug 8", risk: "Medium", blocker: false, stage: "Preparation", owner: "Jordan Lee", score: 74 },
    { id: 5, client: "Sophia Garcia", title: "Final e-file readiness check", due: "Aug 9", risk: "Low", blocker: false, stage: "Ready to file", owner: "Avery Chen", score: 66 }
  ]
};

window.CLEAR_TAX_DATA.documents = Array.from({length: 240}, (_, i) => {
  const types = ["W-2", "1099-INT", "1099-NEC", "Receipt", "Bank statement", "K-1", "Mortgage statement"];
  const statuses = ["Verified", "Needs review", "Missing detail", "Processed"];
  return {
    id: i + 1,
    name: `${types[i % types.length]} · ${String(i + 1).padStart(3, "0")}`,
    type: types[i % types.length],
    status: statuses[i % statuses.length],
    year: i % 5 === 0 ? 2024 : 2025,
    linked: `${1 + (i % 4)} return field${i % 4 ? "s" : ""}`,
    confidence: 65 + ((i * 7) % 35)
  };
});
