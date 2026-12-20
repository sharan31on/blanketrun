

"use strict";

// ========================================
// BLANKETRUN BACKEND API
// ========================================

const API_BASE_URL = "https://yik32lo6a8.execute-api.ap-southeast-2.amazonaws.com/prod";

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || data.message || "API request failed");
    }

    return data;
}


// ========================================
// BLANKETRUN - COMMAND CENTER
// ========================================

const $ = (id) => document.getElementById(id);

const readStorage = (key) => {
    try {
        const value = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(value) ? value : [];
    } catch {
        return [];
    }
};

const donations = readStorage("blanketrun_donations");
const requests = readStorage("blanketrun_requests");
const deliveries = readStorage("blanketrun_deliveries");

// ========================================
// NAVIGATION
// ========================================

const pages = {
    command: "Command Center",
    radar: "Warmth Radar",
    climate: "ClimateWatch",
    intelligence: "Relief Intelligence",
    simulator: "Emergency Simulator",
    flow: "Supply Flow",
    missions: "Volunteer Missions",
    impact: "Impact Passport",
    support: "Help & Support"
};

function showPage(pageName) {
    if (!pages[pageName]) return;

    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active-page");
    });

    const selectedPage = $(`page-${pageName}`);

    if (selectedPage) {
        selectedPage.classList.add("active-page");
    }

    document.querySelectorAll(".nav-item").forEach(item => {
        item.classList.toggle(
            "active",
            item.getAttribute("onclick")?.includes(`'${pageName}'`)
        );
    });

    if ($("pageTitle")) {
        $("pageTitle").textContent = pages[pageName];
    }

    if ($("breadcrumbPage")) {
        $("breadcrumbPage").textContent = pages[pageName];
    }

    window.scrollTo({ top: 0, behavior: "smooth" });

    if (pageName === "radar" && warmthMap) {
        requestAnimationFrame(() => warmthMap.invalidateSize());
    }

    if (pageName === "climate") {
        requestAnimationFrame(() => initializeClimateWatch());
    }

    if (pageName === "command") {
        requestAnimationFrame(() => initializeCommandMap());
    }
}

window.showPage = showPage;

// ========================================
// LIVE CLOCK
// ========================================

function updateClock() {
    const now = new Date();
    const clock = $("clock");
    const date = $("clock-date");

    if (clock) {
        clock.textContent = now.toLocaleTimeString("en-IN", {
            timeZone: "Asia/Kolkata",
            hour12: false,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });
    }

    if (date) {
        date.textContent = now.toLocaleDateString("en-IN", {
            timeZone: "Asia/Kolkata",
            weekday: "long",
            day: "2-digit",
            month: "long",
            year: "numeric"
        }).toUpperCase();
    }
}

updateClock();
setInterval(updateClock, 1000);

// ========================================
// SAFE HTML
// ========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// ========================================
// COMMAND CENTER METRICS
// ========================================

function renderMetrics() {
    if ($("donationCount")) {
        $("donationCount").textContent = donations.length;
    }

    if ($("availableCount")) {
        const total = donations
            .filter(item => (item.status || "AVAILABLE") === "AVAILABLE")
            .reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0);

        $("availableCount").textContent = total;
        if ($("snapshotSupplies")) {
            $("snapshotSupplies").textContent = total.toLocaleString("en-IN");
        }
    }

    if ($("requestCount")) {
        $("requestCount").textContent = requests.length;
    }

    if ($("deliveryCount")) {
        const verifiedDonations = donations.filter(
            item => item.status === "VERIFIED"
        ).length;

        const verifiedDeliveries = deliveries.filter(
            item => item.status === "VERIFIED"
        ).length;

        $("deliveryCount").textContent = verifiedDonations + verifiedDeliveries;
    }
}

// ========================================
// RECENT DONATIONS
// ========================================

function renderDonations() {
    const list = $("donationList");

    if (!list) return;

    if (donations.length === 0) {
        list.innerHTML = `
            <p class="empty">
                No donations registered yet.
                Donation records will appear here.
            </p>
        `;
        return;
    }

    list.innerHTML = donations.slice(0, 6).map(item => `
        <div class="entry">
            <div>
                <strong>
                    ${escapeHTML(item.item)} ·
                    ${Math.max(0, Number(item.quantity) || 0)} units
                </strong>
                <small>
                    Donor: ${escapeHTML(item.name)}
                    · ${escapeHTML(item.location)}
                </small>
            </div>
            <span class="status">${escapeHTML((item.status || "AVAILABLE").replaceAll("_", " "))}</span>
        </div>
    `).join("");
}

// ========================================
// INITIALIZE
// ========================================

function initializeApp() {
    renderMetrics();
    renderDonations();
    updateClock();
}

initializeApp();

console.log("BlanketRun Command Center initialized successfully.");

// ========================================
// WARMTH RADAR - SHELTER INTELLIGENCE
// All records below are illustrative demo data.
// ========================================

const demoShelters = [
    {
        id: 0,
        name: "North Shelter",
        zone: "North Sector",
        people: 240,
        needed: 300,
        stock: 40,
        urgency: 1.0
    },
    {
        id: 1,
        name: "East Relief Centre",
        zone: "East Sector",
        people: 140,
        needed: 180,
        stock: 70,
        urgency: 0.8
    },
    {
        id: 2,
        name: "Central Community Hall",
        zone: "Central Sector",
        people: 90,
        needed: 120,
        stock: 55,
        urgency: 0.5
    },
    {
        id: 3,
        name: "South Support Point",
        zone: "South Sector",
        people: 65,
        needed: 80,
        stock: 75,
        urgency: 0.2
    }
];

function calculateShelterPriority(shelter) {
    const shortage = Math.max(0, shelter.needed - shelter.stock);
    const shortageRate = shelter.needed > 0
        ? shortage / shelter.needed
        : 0;

    const peopleFactor = shelter.people / 240;

    // Explainable score: shortage 50%, affected people 30%, urgency 20%.
    const score = Math.round(
        (shortageRate * 50) +
        (peopleFactor * 30) +
        (shelter.urgency * 20)
    );

    return {
        shortage,
        score: Math.min(100, score)
    };
}

function getShelterLevel(score) {
    if (score >= 75) {
        return { label: "CRITICAL", className: "critical" };
    }

    if (score >= 40) {
        return { label: "HIGH NEED", className: "warning" };
    }

    return { label: "SUPPORTED", className: "safe" };
}

function renderCommandPriority() {
    const ranked = [...demoShelters].sort(
        (a, b) => calculateShelterPriority(b).score -
                  calculateShelterPriority(a).score
    );

    const highest = ranked[0];
    if (!highest) return;

    const result = calculateShelterPriority(highest);
    const shortagePercent = highest.needed > 0
        ? Math.round((result.shortage / highest.needed) * 100)
        : 0;
    const urgencyPercent = Math.round(highest.urgency * 100);
    const peoplePercent = Math.min(
        100,
        Math.round((highest.people / 240) * 100)
    );
    const level = getShelterLevel(result.score);

    const scoreElement = $("priorityScoreValue");
    if (scoreElement) {
        scoreElement.innerHTML = `${result.score}<span>/100</span>`;
    }

    if ($("priorityShelterName")) {
        $("priorityShelterName").textContent = highest.name;
    }

    if ($("priorityDescription")) {
        $("priorityDescription").textContent =
            `${highest.zone} · ${level.label} priority`;
    }

    if ($("priorityLevel")) {
        $("priorityLevel").textContent = "LIVE DEMO";
    }

    const indicators = [
        ["priorityShortage", shortagePercent],
        ["priorityUrgency", urgencyPercent],
        ["priorityPeople", peoplePercent]
    ];

    indicators.forEach(([name, value]) => {
        const bar = $(`${name}Bar`);
        const label = $(`${name}Value`);

        if (bar) bar.style.width = `${value}%`;
        if (label) label.textContent = `${value}%`;
    });
}

function renderShelterSummary() {
    const people = demoShelters.reduce((sum, shelter) => sum + shelter.people, 0);

    const shortage = demoShelters.reduce(
        (sum, shelter) => sum + calculateShelterPriority(shelter).shortage,
        0
    );

    if ($("radarShelterCount")) {
        $("radarShelterCount").textContent = demoShelters.length;
    }

    if ($("snapshotShelters")) {
        $("snapshotShelters").textContent = demoShelters.length;
    }
    if ($("snapshotPeople")) {
        $("snapshotPeople").textContent = people.toLocaleString("en-IN");
    }
    if ($("snapshotShortage")) {
        $("snapshotShortage").textContent = shortage.toLocaleString("en-IN");
    }

    if ($("radarPeopleCount")) {
        $("radarPeopleCount").textContent = people.toLocaleString("en-IN");
    }

    if ($("radarShortageCount")) {
        $("radarShortageCount").textContent = shortage.toLocaleString("en-IN");
    }

    renderCommandPriority();
}

function renderShelterList() {
    const list = $("shelterList");
    if (!list) return;

    const ranked = [...demoShelters].sort(
        (a, b) => calculateShelterPriority(b).score -
                  calculateShelterPriority(a).score
    );

    list.innerHTML = ranked.map((shelter, index) => {
        const result = calculateShelterPriority(shelter);
        const level = getShelterLevel(result.score);

        return `
            <button class="shelter-list-item"
                    type="button"
                    data-shelter="${shelter.id}">
                <span class="shelter-rank">${String(index + 1).padStart(2, "0")}</span>
                <span class="shelter-list-info">
                    <strong>${escapeHTML(shelter.name)}</strong>
                    <small>${escapeHTML(shelter.zone)} · ${shelter.people} people</small>
                </span>
                <span class="shelter-shortage">${result.shortage} blankets short</span>
                <span class="shelter-level ${level.className}">${level.label}</span>
                <strong class="shelter-list-score">${result.score}</strong>
            </button>
        `;
    }).join("");

    list.querySelectorAll("[data-shelter]").forEach(button => {
        button.addEventListener("click", () => {
            selectShelter(Number(button.dataset.shelter));
        });
    });
}

function selectShelter(id) {
    const shelter = demoShelters.find(item => item.id === id);
    if (!shelter) return;

    const result = calculateShelterPriority(shelter);
    const level = getShelterLevel(result.score);

    if ($("selectedShelterName")) {
        $("selectedShelterName").textContent = shelter.name;
    }

    if ($("selectedShelterStatus")) {
        $("selectedShelterStatus").textContent = level.label;
        $("selectedShelterStatus").className =
            `shelter-status ${level.className}-text`;
    }

    if ($("selectedShelterScore")) {
        $("selectedShelterScore").innerHTML =
            `${result.score}<span>/100</span>`;
    }

    if ($("selectedScoreGauge")) {
        $("selectedScoreGauge").style.width = `${result.score}%`;
    }

    if ($("selectedPeople")) {
        $("selectedPeople").textContent = shelter.people.toLocaleString("en-IN");
    }

    if ($("selectedNeeded")) {
        $("selectedNeeded").textContent = shelter.needed.toLocaleString("en-IN");
    }

    if ($("selectedStock")) {
        $("selectedStock").textContent = shelter.stock.toLocaleString("en-IN");
    }

    if ($("selectedGap")) {
        $("selectedGap").textContent = result.shortage.toLocaleString("en-IN");
    }

    if ($("selectedShelterReason")) {
        $("selectedShelterReason").textContent =
            `${result.shortage} blankets are missing. ` +
            `${shelter.people} people are affected. ` +
            `Urgency factor: ${Math.round(shelter.urgency * 100)}%.`;
    }

    // TIME TO WARMTH - illustrative delivery estimate
    const volunteers = 2;
    const ratePerVolunteer = 20;
    const deliveryRate = volunteers * ratePerVolunteer;
    const hoursNeeded = result.shortage / deliveryRate;

    const totalMinutes = Math.ceil(hoursNeeded * 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if ($("warmthTimeValue")) {
        $("warmthTimeValue").textContent =
            `${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m`;
    }

    if ($("warmthTimeDescription")) {
        $("warmthTimeDescription").textContent =
            result.shortage === 0
                ? "Current stock covers the estimated blanket requirement."
                : `Estimated time to deliver ${result.shortage} missing blankets at the assumed delivery rate.`;
    }

    if ($("warmthVolunteerCount")) {
        $("warmthVolunteerCount").textContent = `${volunteers} demo volunteers`;
    }

    if ($("warmthDeliveryRate")) {
        $("warmthDeliveryRate").textContent = `${deliveryRate} blankets/hour`;
    }

    if ($("warmthProgressBar")) {
        const coverage = shelter.needed > 0
            ? (shelter.stock / shelter.needed) * 100
            : 100;

        $("warmthProgressBar").style.width =
            `${Math.min(100, coverage)}%`;
    }

    document.querySelectorAll(".shelter-marker").forEach(marker => {
        const selected = Number(marker.dataset.shelter) === id;
        marker.classList.toggle("selected", selected);
        marker.setAttribute("aria-pressed", String(selected));
    });

    document.querySelectorAll(".shelter-list-item").forEach(item => {
        item.classList.toggle(
            "selected",
            Number(item.dataset.shelter) === id
        );
    });
}

let commandMap = null;

function initializeCommandMap() {
    const mapElement = $("commandMap");
    if (!mapElement || typeof L === "undefined") return;

    if (!commandMap) {
        commandMap = L.map("commandMap", {
            scrollWheelZoom: false
        }).setView([11.219, 78.167], 12);

        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(commandMap);
    }

    requestAnimationFrame(() => commandMap.invalidateSize());
}

// Initialise the default Command Center map on first page load.
initializeCommandMap();

let warmthMap = null;

function initializeWarmthRadar() {
    if (!$("shelterMap")) return;

    renderShelterSummary();
    renderShelterList();

    if (typeof L === "undefined") {
        console.error("Leaflet did not load. Check your internet connection.");
        return;
    }

    if (!warmthMap) {
        warmthMap = L.map("shelterMap", {
            scrollWheelZoom: false
        }).setView([11.219, 78.167], 12);

        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(warmthMap);
    }

    selectShelter(0);
}

initializeWarmthRadar();

console.log("BlanketRun Warmth Radar initialized successfully.");

// ========================================
// EMERGENCY SIMULATOR
// Illustrative allocation model; not live emergency data.
// ========================================
function runEmergencySimulation() {
    const blanketsInput = document.getElementById("simBlankets");
    const peopleInput = document.getElementById("simPeople");
    const severityInput = document.getElementById("simSeverity");
    const volunteersInput = document.getElementById("simVolunteers");
    const results = document.getElementById("simAllocationResults");

    if (!blanketsInput || !peopleInput || !severityInput || !volunteersInput || !results) return;

    const supply = Math.max(0, Math.min(10000, Number(blanketsInput.value) || 0));
    const additionalPeople = Math.max(0, Math.min(5000, Number(peopleInput.value) || 0));
    const severity = Math.max(0.7, Math.min(1, Number(severityInput.value) || 0.85));
    const volunteers = Math.max(0, Math.min(100, Number(volunteersInput.value) || 0));

    const basePeople = demoShelters.reduce((sum, shelter) => sum + shelter.people, 0);
    let distributedPeople = 0;

    const scenarioShelters = demoShelters.map((shelter, index) => {
        const added = index === demoShelters.length - 1
            ? additionalPeople - distributedPeople
            : Math.floor(additionalPeople * shelter.people / basePeople);
        distributedPeople += added;

        return {
            ...shelter,
            people: shelter.people + added,
            needed: shelter.needed + added,
            urgency: Math.min(1, shelter.urgency * (severity / 0.85))
        };
    });

    const ranked = scenarioShelters.map(shelter => {
        const priority = calculateShelterPriority(shelter);
        return { ...shelter, shortage: priority.shortage, score: priority.score };
    }).sort((a, b) => b.score - a.score || b.shortage - a.shortage);

    let remainingSupply = supply;
    let totalAllocated = 0;
    let totalShortage = 0;

    const allocations = ranked.map(shelter => {
        const allocated = Math.min(remainingSupply, shelter.shortage);
        remainingSupply -= allocated;
        totalAllocated += allocated;
        totalShortage += shelter.shortage;

        return { ...shelter, allocated, unmet: shelter.shortage - allocated };
    });

    const remainingShortage = totalShortage - totalAllocated;
    const totalAffected = scenarioShelters.reduce((sum, shelter) => sum + shelter.people, 0);
    const responseMinutes = volunteers > 0
        ? Math.ceil(totalAllocated / (volunteers * 20) * 60)
        : null;

    const responseTime = responseMinutes === null
        ? "N/A"
        : `${Math.floor(responseMinutes / 60)}h ${String(responseMinutes % 60).padStart(2, "0")}m`;

    document.getElementById("simAllocated").textContent = totalAllocated.toLocaleString();
    document.getElementById("simShortage").textContent = remainingShortage.toLocaleString();
    document.getElementById("simAffected").textContent = totalAffected.toLocaleString();
    document.getElementById("simResponseTime").textContent = responseTime;
    document.getElementById("simStatus").textContent = "SIMULATION COMPLETE";
    document.getElementById("simShelterCount").textContent = `${allocations.length} SHELTERS`;

    document.getElementById("simMessage").textContent = remainingShortage > 0
        ? `${remainingShortage.toLocaleString()} blankets remain unallocated. Shelters are prioritized by calculated need.`
        : "All identified shelter shortages can be covered with the available blanket supply.";

    results.innerHTML = allocations.map((shelter, index) => {
        const percent = shelter.shortage > 0
            ? Math.round(shelter.allocated / shelter.shortage * 100)
            : 100;
        const level = getShelterLevel(shelter.score);

        return `
            <div class="sim-allocation-card">
                <div class="sim-allocation-top">
                    <div>
                        <span class="sim-rank">PRIORITY #${index + 1} · ${level.label.toUpperCase()}</span>
                        <h3>${shelter.name}</h3>
                        <span class="sim-zone">${shelter.zone} · Score ${shelter.score}/100</span>
                    </div>
                    <strong>${shelter.allocated.toLocaleString()} <small>/ ${shelter.shortage.toLocaleString()}</small></strong>
                </div>
                <div class="sim-allocation-bar"><div style="width:${percent}%"></div></div>
                <div class="sim-allocation-meta">
                    <span>${percent}% of shortage covered</span>
                    <span>${shelter.unmet.toLocaleString()} still needed</span>
                </div>
                <div class="sim-shelter-impact">${shelter.people.toLocaleString()} people · ${shelter.stock.toLocaleString()} existing blankets</div>
            </div>`;
    }).join("");
}

function initializeEmergencySimulator() {
    const runButton = document.getElementById("runSimulation");
    if (!runButton || runButton.dataset.initialized === "true") return;

    runButton.dataset.initialized = "true";
    runButton.addEventListener("click", runEmergencySimulation);
    runEmergencySimulation();
}

initializeEmergencySimulator();

// ========================================
// RELIEF INTELLIGENCE
// Explainable shelter priority dashboard
// ========================================

function renderReliefIntelligence() {
    const rankingList = document.getElementById("intelRankingList");
    if (!rankingList) return;

    const ranked = demoShelters.map(shelter => {
        const priority = calculateShelterPriority(shelter);
        const shortageRate = shelter.needed > 0
            ? priority.shortage / shelter.needed
            : 0;
        const peopleFactor = shelter.people / 240;

        return {
            ...shelter,
            shortage: priority.shortage,
            score: priority.score,
            shortagePoints: Math.round(shortageRate * 50),
            peoplePoints: Math.round(peopleFactor * 30),
            urgencyPoints: Math.round(shelter.urgency * 20),
            level: getShelterLevel(priority.score)
        };
    }).sort((a, b) => b.score - a.score);

    const totalPeople = demoShelters.reduce((sum, s) => sum + s.people, 0);
    const totalShortage = ranked.reduce((sum, s) => sum + s.shortage, 0);
    const highest = ranked[0];

    document.getElementById("intelShelters").textContent = demoShelters.length;
    document.getElementById("intelPeople").textContent = totalPeople.toLocaleString();
    document.getElementById("intelShortage").textContent = totalShortage.toLocaleString();
    document.getElementById("intelHighest").textContent = `${highest.score}/100`;
    document.getElementById("intelHighestName").textContent = highest.name;

    const filter = document.getElementById("intelFilter");
    const selectedLevel = filter ? filter.value : "all";
    const visible = ranked.filter(s =>
        selectedLevel === "all" || s.level.className === selectedLevel
    );

    rankingList.innerHTML = visible.length
        ? visible.map((shelter, index) => `
            <article class="intel-ranking-item">
                <div class="intel-rank-top">
                    <span class="intel-rank-number">#${ranked.indexOf(shelter) + 1}</span>
                    <span class="intel-level ${shelter.level.className}">${shelter.level.label}</span>
                    <strong class="intel-score">${shelter.score}<small>/100</small></strong>
                </div>
                <h3>${escapeHTML(shelter.name)}</h3>
                <p class="intel-zone">${escapeHTML(shelter.zone)}</p>
                <div class="intel-ranking-stats">
                    <span><strong>${shelter.shortage.toLocaleString()}</strong> missing</span>
                    <span><strong>${shelter.people.toLocaleString()}</strong> people</span>
                    <span><strong>${shelter.stock.toLocaleString()}</strong> in stock</span>
                </div>
                <div class="intel-score-track"><i style="width:${shelter.score}%"></i></div>
                <div class="intel-breakdown">
                    <span>Shortage <b>${shelter.shortagePoints}</b></span>
                    <span>People <b>${shelter.peoplePoints}</b></span>
                    <span>Urgency <b>${shelter.urgencyPoints}</b></span>
                </div>
            </article>
        `).join("")
        : `<p class="intel-empty">No shelters match this priority filter.</p>`;

    const chart = document.getElementById("intelShortageChart");
    if (chart) {
        const maxShortage = Math.max(1, ...ranked.map(s => s.shortage));
        chart.innerHTML = ranked.map(shelter => `
            <div class="intel-chart-row">
                <div class="intel-chart-label">
                    <span>${escapeHTML(shelter.name)}</span>
                    <strong>${shelter.shortage.toLocaleString()}</strong>
                </div>
                <div class="intel-chart-track">
                    <i class="${shelter.level.className}" style="width:${shelter.shortage / maxShortage * 100}%"></i>
                </div>
            </div>
        `).join("");
    }
}

function initializeReliefIntelligence() {
    const filter = document.getElementById("intelFilter");
    if (filter && filter.dataset.initialized !== "true") {
        filter.dataset.initialized = "true";
        filter.addEventListener("change", renderReliefIntelligence);
    }

    renderReliefIntelligence();
}

initializeReliefIntelligence();

// ========================================
// SUPPLY FLOW - DONATION TRACKING
// Local browser demo; no real delivery claims.
// ========================================

const flowStages = ["AVAILABLE", "COLLECTED", "IN_TRANSIT", "VERIFIED"];

function renderSupplyFlow() {
    const ledger = $("flowDonationLedger");
    if (!ledger) return;

    const available = donations.filter(item =>
        (item.status || "AVAILABLE") === "AVAILABLE"
    );

    const transit = donations.filter(item =>
        item.status === "IN_TRANSIT"
    );

    const verified = donations.filter(item =>
        item.status === "VERIFIED"
    );

    $("flowDonationCount").textContent = donations.length;
    $("flowUnitCount").textContent = available.reduce(
        (sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0
    );
    $("flowTransitCount").textContent = transit.length;
    $("flowVerifiedCount").textContent = verified.length;
    $("flowLedgerCount").textContent = `${donations.length} RECORDS`;

    if (donations.length === 0) {
        ledger.innerHTML = `
            <div class="flow-empty">
                No contributions yet. Register the first donation to start the supply journey.
            </div>`;
        return;
    }

    ledger.innerHTML = [...donations].reverse().map(item => {
        const status = item.status || "AVAILABLE";
        const stageIndex = flowStages.indexOf(status);
        const nextStage = flowStages[stageIndex + 1];
        const progress = stageIndex >= 0
            ? ((stageIndex + 1) / flowStages.length) * 100
            : 0;

        const history = Array.isArray(item.history) ? item.history : [];

        const historyMarkup = history.length
            ? history.map(entry => {
                const stage = String(entry.status || "UPDATE")
                    .replace(/_/g, " ");

                const parsedDate = entry.timestamp
                    ? new Date(entry.timestamp)
                    : null;

                const timestampLabel =
                    parsedDate && !Number.isNaN(parsedDate.getTime())
                        ? parsedDate.toLocaleString()
                        : "Timestamp unavailable";

                return `
                    <li class="flow-history-entry">
                        <span class="flow-history-stage">${escapeHTML(stage)}</span>
                        <time>${escapeHTML(timestampLabel)}</time>
                    </li>`;
            }).join("")
            : `
                <li class="flow-history-empty">
                    No recorded stage history yet.
                </li>`;

        return `
            <article class="flow-ledger-item">
                <div class="flow-ledger-top">
                    <div>
                        <span class="panel-kicker">CONTRIBUTION #${escapeHTML(String(item.id || "LOCAL"))}</span>
                        <h3>${escapeHTML(item.item || "Winter supplies")} · ${Math.max(0, Number(item.quantity) || 0)} units</h3>
                        <p>${escapeHTML(item.name || "Anonymous donor")} · ${escapeHTML(item.location || "Location not provided")}</p>
                    </div>
                    <span class="flow-status flow-status-${escapeHTML(status.toLowerCase())}">${escapeHTML(status.replace(/_/g, " "))}</span>
                </div>

                <div class="flow-progress-track">
                    <div style="width:${progress}%"></div>
                </div>

                <div class="flow-stage-labels">
                    <span>Registered</span>
                    <span>Collected</span>
                    <span>In transit</span>
                    <span>Verified</span>
                </div>

                <div class="flow-history">
                    <h4>JOURNEY HISTORY</h4>
                    <ol class="flow-history-list">
                        ${historyMarkup}
                    </ol>
                    <p class="flow-history-disclaimer">
                        Recorded demo timestamps. They do not confirm a real-world pickup or handover.
                    </p>
                </div>

                ${nextStage ? `
                    <button class="flow-advance-button" onclick="advanceFlowDonation('${escapeHTML(String(item.id))}')">
                        DEMO: ADVANCE TO ${nextStage.replace(/_/g, " ")} ↗
                    </button>` : `
                    <p class="flow-complete-note">Demo journey completed. This is not proof of a real-world handover.</p>
                `}
            </article>`;
    }).join("");
}
$("flowDonationForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const name = $("flowDonorName").value.trim();
    const item = $("flowItemType").value;
    const quantity = Number($("flowQuantity").value);
    const location = $("flowLocation").value.trim();

    if (!name || !location || !Number.isInteger(quantity) || quantity < 1 || quantity > 10000) {
        alert("Please enter valid donation details.");
        return;
    }

    const submitButton = event.target.querySelector('button[type="submit"]');
    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "REGISTERING...";
    }

    try {
        const donation = await apiRequest("/donations", {
            method: "POST",
            body: JSON.stringify({ name, item, quantity, location })
        });

        if (!donation || !donation.id) {
            throw new Error("The backend did not confirm the donation.");
        }

        console.log("Donation saved to backend:", donation.id);

        donations.push(donation);
        localStorage.setItem("blanketrun_donations", JSON.stringify(donations));

        renderMetrics();
        renderDonations();
        renderSupplyFlow();
        renderVolunteerMissions();
        renderImpactPassport();

        event.target.reset();
        alert("Donation registered successfully!");
    } catch (error) {
        console.error("Donation registration failed:", error);
        alert("Donation could not be saved. Please check the backend connection and try again.");
    } finally {
        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = "REGISTER CONTRIBUTION ↗";
        }
    }
});

window.advanceFlowDonation = async function(id) {
    try {
        const result = await apiRequest("/donations");

        donations.splice(
            0,
            donations.length,
            ...(result.donations || [])
        );

        const donation = donations.find(
            item => String(item.id) === String(id)
        );

        if (!donation) {
            alert("Donation not found in the backend.");
            return;
        }

        const currentStatus = donation.status || "AVAILABLE";
        const currentIndex = flowStages.indexOf(currentStatus);

        if (currentIndex < 0 || currentIndex >= flowStages.length - 1) {
            alert("This donation has already completed its journey.");
            renderSupplyFlow();
            return;
        }

        const nextStatus = flowStages[currentIndex + 1];

        if (!confirm(
            `Advance this demo contribution to ${nextStatus.replace(/_/g, " ")}?`
        )) {
            renderSupplyFlow();
            return;
        }

        const updated = await apiRequest(
            `/donations/${encodeURIComponent(String(id))}`,
            {
                method: "PATCH",
                body: JSON.stringify({ status: nextStatus })
            }
        );

        Object.assign(donation, updated);

        localStorage.setItem(
            "blanketrun_donations",
            JSON.stringify(donations)
        );

        renderMetrics();
        renderDonations();
        renderSupplyFlow();
        renderVolunteerMissions();
        renderImpactPassport();

        console.log("Donation updated successfully:", updated);

    } catch (error) {
        console.error("Supply Flow update failed:", error);

        try {
            const latest = await apiRequest("/donations");

            donations.splice(
                0,
                donations.length,
                ...(latest.donations || [])
            );

            localStorage.setItem(
                "blanketrun_donations",
                JSON.stringify(donations)
            );

            renderMetrics();
            renderDonations();
            renderSupplyFlow();
            renderVolunteerMissions();
            renderImpactPassport();

        } catch (refreshError) {
            console.error("Donation refresh failed:", refreshError);
        }

        alert("Could not update donation: " + error.message);
    }
};

renderSupplyFlow();
    renderImpactPassport();

// ========================================
// VOLUNTEER MISSIONS - FIELD DISPATCH
// ========================================

function saveMissionData() {
    localStorage.setItem("blanketrun_donations", JSON.stringify(donations));
}

function renderVolunteerMissions() {
    const board = $("missionBoard");
    if (!board) return;

    const open = donations.filter(item =>
        (item.status || "AVAILABLE") === "AVAILABLE" && !item.missionVolunteer
    );

    const active = donations.filter(item =>
        item.missionVolunteer &&
        ["AVAILABLE", "COLLECTED", "IN_TRANSIT"].includes(item.status || "AVAILABLE")
    );

    const completed = donations.filter(item => item.status === "VERIFIED");

    $("missionOpenCount").textContent = open.length;
    $("missionActiveCount").textContent = active.length;
    $("missionCompleteCount").textContent = completed.length;
    $("missionBoardCount").textContent = `${open.length + active.length} ACTIVE TASKS · ${completed.length} COMPLETED`;

    if (donations.length === 0) {
        board.innerHTML = `
            <div class="mission-empty">
                No missions available yet. Register a donation in Supply Flow first.
            </div>`;
        return;
    }

    board.innerHTML = [...donations].reverse().map(item => {
        const status = item.status || "AVAILABLE";
        const claimed = Boolean(item.missionVolunteer);
        const isOpen = status === "AVAILABLE" && !claimed;
        const isComplete = status === "VERIFIED";

        const label = isOpen ? "OPEN" :
            claimed && status === "AVAILABLE" ? "CLAIMED" :
            status.replaceAll("_", " ");

        let action = "";

        if (isOpen) {
            action = `
                <button class="mission-action-button" data-action="claim" data-id="${escapeHTML(String(item.id))}">
                    CLAIM MISSION ↗
                </button>`;
        } else if (claimed && !isComplete) {
            const buttonText = status === "AVAILABLE" ? "CONFIRM PICKUP" :
                status === "COLLECTED" ? "START TRANSIT" : "CONFIRM DEMO HANDOVER";

            action = `
                <button class="mission-action-button" data-action="advance" data-id="${escapeHTML(String(item.id))}">
                    ${buttonText} ↗
                </button>`;
        }

        return `
            <article class="mission-card">
                <div class="mission-card-top">
                    <span class="mission-card-id">FIELD TASK / ${escapeHTML(String(item.id || "LOCAL"))}</span>
                    <span class="mission-task-status mission-task-${label.toLowerCase().replaceAll(" ", "-")}">${label}</span>
                </div>
                <h3>${escapeHTML(item.item || "Winter supplies")} · ${Math.max(0, Number(item.quantity) || 0)} units</h3>
                <div class="mission-card-details">
                    <span>⌖ Pickup location</span>
                    <strong>${escapeHTML(item.location || "Not provided")}</strong>
                </div>
                <div class="mission-card-details">
                    <span>♧ Donor</span>
                    <strong>${escapeHTML(item.name || "Anonymous")}</strong>
                </div>
                ${claimed ? `
                    <div class="mission-assigned-volunteer">
                        ASSIGNED VOLUNTEER
                        <strong>${escapeHTML(item.missionVolunteer)}</strong>
                    </div>` : ""}
                ${action}
                ${isComplete ? `
                    <div class="mission-finished-note">
                        Demo mission completed. This does not confirm a physical handover.
                    </div>` : ""}
            </article>`;
    }).join("");
}

// ========================================
// MISSION BOARD ACTIONS
// ========================================

const missionBoardElement = $("missionBoard");

if (missionBoardElement) {
    missionBoardElement.addEventListener("click", async event => {
        const button = event.target.closest("[data-action]");
        if (!button) return;

        const donation = donations.find(
            item => String(item.id) === button.dataset.id
        );

        if (!donation) return;

        if (button.dataset.action === "claim") {
            const volunteer = $("missionVolunteerName").value.trim();

            if (!volunteer) {
                alert("Enter your volunteer name first.");
                $("missionVolunteerName").focus();
                return;
            }

            if ((donation.status || "AVAILABLE") !== "AVAILABLE" || donation.missionVolunteer) {
                alert("This mission is no longer available.");
                return;
            }

            try {
                const updated = await apiRequest(
                    `/donations/${encodeURIComponent(String(donation.id))}`,
                    {
                        method: "PATCH",
                        body: JSON.stringify({ missionVolunteer: volunteer })
                    }
                );

                Object.assign(donation, updated);
                saveMissionData();
                renderVolunteerMissions();
                alert("Demo mission claimed successfully!");
            } catch (error) {
                console.error("Mission claim failed:", error);
                alert("Could not claim this mission: " + error.message);
            }
        }

        if (button.dataset.action === "advance") {
            if (!donation.missionVolunteer) return;

            const current = donation.status || "AVAILABLE";
            const next = {
                AVAILABLE: "COLLECTED",
                COLLECTED: "IN_TRANSIT",
                IN_TRANSIT: "VERIFIED"
            }[current];

            if (!next) return;

            if (!confirm("Advance this demo mission to " + next.replaceAll("_", " ") + "?")) {
                return;
            }

            try {
                const updated = await apiRequest(
                    `/donations/${encodeURIComponent(String(donation.id))}`,
                    {
                        method: "PATCH",
                        body: JSON.stringify({ status: next })
                    }
                );

                Object.assign(donation, updated);
                saveMissionData();

                renderMetrics();
                renderDonations();
                renderSupplyFlow();
                renderImpactPassport();
                renderVolunteerMissions();
            } catch (error) {
                console.error("Mission progress update failed:", error);
                alert("Could not advance this mission: " + error.message);
            }
        }
    });
}
renderVolunteerMissions();

// ========================================
// IMPACT PASSPORT - COMMUNITY IMPACT
// ========================================

function renderImpactPassport() {
    const ledger = $("impactLedger");
    if (!ledger) return;

    const verified = donations.filter(item => item.status === "VERIFIED");

    const totalUnits = donations.reduce(
        (sum, item) => sum + Math.max(0, Number(item.quantity) || 0),
        0
    );

    const volunteerCount = donations.filter(
        item => Boolean(item.missionVolunteer)
    ).length;

    $("impactContributionCount").textContent = donations.length;
    $("impactUnitsCount").textContent = totalUnits.toLocaleString();
    $("impactVerifiedCount").textContent = verified.length;
    $("impactVolunteerCount").textContent = volunteerCount;

    $("impactProfileRecords").textContent = donations.length;

    $("impactProfileStatus").textContent = verified.length
        ? "VERIFIED CONTRIBUTOR"
        : "AWAITING VERIFICATION";

    $("impactContributorName").textContent = "BlanketRun Community";

    $("impactLedgerCount").textContent = `${donations.length} RECORDS`;

    if (donations.length === 0) {
        ledger.innerHTML = `
            <div class="impact-empty">
                No contribution records yet. Register a donation in Supply Flow to begin your impact passport.
            </div>`;
        return;
    }

    ledger.innerHTML = [...donations].reverse().map(item => {
        const status = item.status || "AVAILABLE";

        const date = item.createdAt
            ? new Date(item.createdAt).toLocaleDateString()
            : "Date not recorded";

        const statusLabel = status.replaceAll("_", " ");

        return `
            <article class="impact-record">
                <div class="impact-record-top">
                    <span class="impact-record-id">
                        CONTRIBUTION #${escapeHTML(String(item.id || "LOCAL"))}
                    </span>
                    <span class="impact-record-status">
                        ${escapeHTML(statusLabel)}
                    </span>
                </div>

                <h3>
                    ${escapeHTML(item.item || "Winter supplies")}
                    · ${Math.max(0, Number(item.quantity) || 0)} units
                </h3>

                <p>
                    Donor: ${escapeHTML(item.name || "Anonymous")}
                    · Location: ${escapeHTML(item.location || "Not provided")}
                </p>

                ${item.missionVolunteer ? `
                    <p>Volunteer: ${escapeHTML(item.missionVolunteer)}</p>
                ` : ""}

                <div class="impact-record-footer">
                    <span>${escapeHTML(date)}</span>
                    <span>
                        ${status === "VERIFIED"
                            ? "DEMO JOURNEY COMPLETED"
                            : "IN PROGRESS"}
                    </span>
                </div>
            </article>
        `;
    }).join("");
}
renderImpactPassport();


// ========================================
// COMMUNITY SHELTER REQUESTS
// ========================================

const shelterRequestStatuses = [
    "OPEN",
    "VERIFIED",
    "FULFILLED",
    "REJECTED"
];

function renderShelterRequests() {
    const container = $("shelterRequestList");
    if (!container) return;

    if (!requests.length) {
        container.innerHTML = `
            <p class="empty-state">
                No shelter requests yet. New requests will appear here.
            </p>
        `;
        return;
    }

    container.innerHTML = requests.map(request => {
        const status = String(request.status || "OPEN").toUpperCase();
        const urgency = String(request.urgency || "NORMAL").toUpperCase();
        const date = request.createdAt
            ? new Date(request.createdAt).toLocaleString()
            : "Recently submitted";

        const statusOptions = shelterRequestStatuses.map(option => `
            <option value="${option}" ${status === option ? "selected" : ""}>
                ${option}
            </option>
        `).join("");

        return `
            <article class="shelter-request-card">
                <div class="shelter-request-card-header">
                    <h3>${escapeHTML(request.shelterName || "Shelter")}</h3>
                    <span class="request-status">${escapeHTML(status)}</span>
                </div>

                <p><strong>Required:</strong> ${escapeHTML(request.item || "Supply")}</p>
                <p><strong>Quantity:</strong> ${escapeHTML(String(request.quantity ?? ""))}</p>
                <p><strong>Location:</strong> ${escapeHTML(request.location || "")}</p>
                <p><strong>Urgency:</strong> ${escapeHTML(urgency)}</p>

                <div class="shelter-request-card-footer">
                    <span>${escapeHTML(date)}</span>

                    <label>
                        Manage status:
                        <select
                            class="request-status-select"
                            data-request-id="${escapeHTML(request.id || "")}"
                            aria-label="Update request status"
                        >
                            ${statusOptions}
                        </select>
                    </label>

                    <span class="request-status-feedback" aria-live="polite"></span>
                </div>
            </article>
        `;
    }).join("");
}

async function loadBackendRequests() {
    try {
        const result = await apiRequest("/requests");
        const backendRequests = Array.isArray(result.requests)
            ? result.requests
            : [];

        requests.splice(0, requests.length, ...backendRequests);
        localStorage.setItem("blanketrun_requests", JSON.stringify(requests));

        renderShelterRequests();
        renderMetrics();

        console.log("Backend shelter requests loaded:", requests.length);
    } catch (error) {
        console.warn("Could not load backend shelter requests:", error.message);

        const container = $("shelterRequestList");
        if (container && !requests.length) {
            container.innerHTML = `
                <p class="empty-state">
                    Shelter requests are temporarily unavailable.
                    Please check the backend connection.
                </p>
            `;
        }
    }
}

const shelterRequestList = $("shelterRequestList");

if (shelterRequestList) {
    shelterRequestList.addEventListener("change", async (event) => {
        const select = event.target.closest(".request-status-select");
        if (!select) return;

        const requestId = select.dataset.requestId;
        const newStatus = select.value;
        const request = requests.find(item => item.id === requestId);

        if (!request || !shelterRequestStatuses.includes(newStatus)) {
            renderShelterRequests();
            return;
        }

        const previousStatus = String(request.status || "OPEN").toUpperCase();
        const card = select.closest(".shelter-request-card");
        const feedback = card?.querySelector(".request-status-feedback");

        if (newStatus === previousStatus) return;

        select.disabled = true;
        if (feedback) feedback.textContent = "Saving...";

        try {
            const updatedRequest = await apiRequest(
                `/requests/${encodeURIComponent(requestId)}`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ status: newStatus })
                }
            );

            const index = requests.findIndex(item => item.id === requestId);

            if (index !== -1) {
                requests[index] = updatedRequest;
            }

            localStorage.setItem(
                "blanketrun_requests",
                JSON.stringify(requests)
            );

            renderShelterRequests();
            renderMetrics();

            console.log("Shelter request status updated:", requestId, newStatus);
        } catch (error) {
            select.value = previousStatus;
            select.disabled = false;

            if (feedback) {
                feedback.textContent = `Update failed: ${error.message}`;
            }

            console.error("Shelter request status update failed:", error);
        }
    });
}

const shelterRequestForm = $("shelterRequestForm");

if (shelterRequestForm) {
    shelterRequestForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const message = $("shelterRequestMessage");
        const formData = new FormData(shelterRequestForm);
        const quantity = Number(formData.get("quantity"));

        const payload = {
            shelterName: String(formData.get("shelterName") || "").trim(),
            item: String(formData.get("item") || "").trim(),
            quantity,
            location: String(formData.get("location") || "").trim(),
            urgency: String(formData.get("urgency") || "NORMAL").toUpperCase()
        };

        if (
            !payload.shelterName ||
            !payload.item ||
            !payload.location ||
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > 10000
        ) {
            if (message) {
                message.textContent = "Please complete all fields and enter a quantity from 1 to 10000.";
            }
            return;
        }

        const submitButton = shelterRequestForm.querySelector(
            'button[type="submit"], input[type="submit"]'
        );

        if (submitButton) submitButton.disabled = true;
        if (message) message.textContent = "Submitting shelter request...";

        try {
            const createdRequest = await apiRequest("/requests", {
                method: "POST",
                body: JSON.stringify(payload)
            });

            requests.unshift(createdRequest);
            localStorage.setItem("blanketrun_requests", JSON.stringify(requests));

            renderShelterRequests();
            renderMetrics();
            shelterRequestForm.reset();

            if (message) {
                message.textContent = "Shelter request submitted successfully.";
            }

            console.log("Shelter request created:", createdRequest.id);
        } catch (error) {
            if (message) {
                message.textContent = `Request failed: ${error.message}`;
            }
            console.error("Shelter request submission failed:", error);
        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });
}

renderShelterRequests();
loadBackendRequests();

// Load donations from the backend when the app starts.
async function loadBackendDonations() {
    try {
        const result = await apiRequest("/donations");
        // Backend is the source of truth.
        donations.splice(0, donations.length, ...(result.donations || []));

        localStorage.setItem("blanketrun_donations", JSON.stringify(donations));

        renderMetrics();
        renderDonations();
        renderSupplyFlow();
        renderVolunteerMissions();
        renderImpactPassport();

        console.log("Backend donations loaded:", result.donations.length);
    } catch (error) {
        console.warn("Could not load backend donations:", error.message);
    }
}

loadBackendDonations();


// ========================================
// CLIMATEWATCH — LIVE WEATHER MAP
// ========================================

let climateMap = null;
let climateMarkers = [];
let climateLayerMode = "normal";
let climateSearchReady = false;
let climateVisualLayers = {};

const climateLocations = [
    { name: "Namakkal", lat: 11.219, lon: 78.167 },
    { name: "Salem", lat: 11.664, lon: 78.146 },
    { name: "Tiruchirappalli", lat: 10.790, lon: 78.704 },
    { name: "Chennai", lat: 13.082, lon: 80.270 }
];

let climateSelectedLocation = climateLocations[0];

function climateWeatherDescription(code) {
    if (code === 0) return "Clear sky";
    if ([1, 2].includes(code)) return "Partly cloudy";
    if (code === 3) return "Overcast";
    if ([45, 48].includes(code)) return "Fog";
    if ([51, 53, 55, 56, 57].includes(code)) return "Drizzle";
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Rain";
    if ([71, 73, 75, 77, 85, 86].includes(code)) return "Snow";
    if ([95, 96, 99].includes(code)) return "Thunderstorm";
    return "Weather conditions unavailable";
}

async function getClimateWeather(location) {
    const url = new URL("https://api.open-meteo.com/v1/forecast");

    url.search = new URLSearchParams({
        latitude: location.lat,
        longitude: location.lon,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,cloud_cover",
        timezone: "auto"
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Weather service is temporarily unavailable.");
    }

    const data = await response.json();
    return data.current;
}

function climateWeatherEmoji(code) {
    if (code === 0) return "☀️";
    if ([1, 2].includes(code)) return "🌤️";
    if (code === 3) return "☁️";
    if ([45, 48].includes(code)) return "🌫️";
    if ([51, 53, 55, 56, 57].includes(code)) return "🌦️";
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "🌧️";
    if ([71, 73, 75, 77, 85, 86].includes(code)) return "❄️";
    if ([95, 96, 99].includes(code)) return "⛈️";
    return "🌡️";
}

function climateWeatherQuote(code, temp) {
    if ([95, 96, 99].includes(code)) return "Stormy skies remind us to stay safe.";
    if ([71, 73, 75, 77, 85, 86].includes(code)) return "A little snow makes the world quieter.";
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Every raindrop is a fresh beginning.";
    if (temp >= 35) return "Stay cool, stay hydrated, and find some shade.";
    if (temp >= 28) return "Warm sunshine calls for a little extra care.";
    if (temp < 10) return "Keep warm. Every layer of care matters.";
    if (temp < 20) return "Cool days are a reminder to stay cosy.";
    return "A beautiful day to care for our planet.";
}

function climateWeatherBackground(code) {
    if (code === 0) return "sunny";
    if ([1, 2].includes(code)) return "cloudy";
    if (code === 3) return "overcast";
    if ([45, 48].includes(code)) return "fog";
    if ([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code)) return "rain";
    if ([71,73,75,77,85,86].includes(code)) return "snow";
    if ([95,96,99].includes(code)) return "storm";
    return "overcast";
}

function showClimateWeather(location, weather) {
    $("climateLocationName").textContent = location.name;
    const temperature = Math.round(weather.temperature_2m);
    const weatherCode = weather.weather_code;
    const weatherStyle = climateWeatherBackground(weatherCode);

    $("climateDetailsPanel").dataset.weather = weatherStyle;
    $("climateWeatherIcon").textContent =
        climateWeatherEmoji(weatherCode);

    const quoteElement = $("climateWeatherQuote");
    quoteElement.textContent =
        climateWeatherQuote(weatherCode, temperature);
    quoteElement.dataset.weather = weatherStyle;

    const tempElement = $("climateTemperature");
    tempElement.textContent = `${temperature}°C`;
    tempElement.dataset.temperature =
        temperature >= 35 ? "hot" :
        temperature >= 28 ? "warm" :
        temperature >= 20 ? "mild" :
        temperature >= 10 ? "cool" : "cold";

    $("climateCondition").textContent =
        climateWeatherDescription(weatherCode);
    $("climateFeelsLike").textContent =
        `${Math.round(weather.apparent_temperature)}°C`;
    $("climateHumidity").textContent =
        `${weather.relative_humidity_2m}%`;
    $("climateWind").textContent =
        `${weather.wind_speed_10m} km/h`;
    $("climateRain").textContent =
        `${weather.precipitation} mm`;
    $("climateCloudCover").textContent =
        `${weather.cloud_cover}%`;
    $("climateWindDirection").textContent =
        `${weather.wind_direction_10m}°`;
    $("climateUpdatedAt").textContent =
        `Weather reading: ${weather.time}`;
}

function climateMarkerValue(weather) {
    if (climateLayerMode === "precipitation") {
        return `${weather.precipitation} mm rain`;
    }

    if (climateLayerMode === "clouds") {
        return `${weather.cloud_cover}% clouds`;
    }

    return `${Math.round(weather.temperature_2m)}°C`;
}

function climateMarkerColor(weather) {
    if (climateLayerMode === "precipitation") {
        return weather.precipitation > 5 ? "#398de0" : "#62c9b0";
    }

    if (climateLayerMode === "clouds") {
        return weather.cloud_cover > 70 ? "#8b9baa" : "#e9c66b";
    }

    return weather.temperature_2m >= 35 ? "#ef795e" :
        weather.temperature_2m >= 25 ? "#e9bd65" : "#62c9b0";
}

async function addClimateLocation(location) {
    try {
        const weather = await getClimateWeather(location);

        const marker = L.circleMarker(
            [location.lat, location.lon],
            {
                radius: 10,
                color: "#ffffff",
                weight: 2,
                fillColor: climateMarkerColor(weather),
                fillOpacity: 0.9
            }
        ).addTo(climateMap);

        marker.bindTooltip(
            `${location.name} · ${climateMarkerValue(weather)}`
        );

        marker.on("click", () => {
            climateSelectedLocation = location;
            showClimateWeather(location, weather);
        });

        climateMarkers.push({ marker, location, weather });

        if (
            climateSelectedLocation &&
            Math.abs(climateSelectedLocation.lat - location.lat) < 0.001 &&
            Math.abs(climateSelectedLocation.lon - location.lon) < 0.001
        ) {
            showClimateWeather(location, weather);
        }
    } catch (error) {
        console.error(`ClimateWatch: ${location.name}`, error);
    }
}

function updateClimateMarkers() {
    climateMarkers.forEach(item => {
        item.marker.setStyle({
            fillColor: climateMarkerColor(item.weather)
        });

        item.marker.setTooltipContent(
            `${item.location.name} · ${climateMarkerValue(item.weather)}`
        );
    });
}

function initializeClimateWatch() {
    const mapElement = $("climateMap");

    if (!mapElement || typeof L === "undefined") {
        console.error("ClimateWatch: map container or Leaflet unavailable.");
        return;
    }

    if (climateMap) {
        requestAnimationFrame(() => climateMap.invalidateSize());
        return;
    }

    climateMap = L.map("climateMap", {
        scrollWheelZoom: false
    }).setView([11.219, 78.167], 7);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(climateMap);

    let selectedClimateMarker = null;

    climateMap.on("click", async event => {
        const location = {
            name: `Selected location (${event.latlng.lat.toFixed(3)}, ${event.latlng.lng.toFixed(3)})`,
            lat: event.latlng.lat,
            lon: event.latlng.lng
        };

        climateSelectedLocation = location;

        if (selectedClimateMarker) {
            climateMap.removeLayer(selectedClimateMarker);
        }

        selectedClimateMarker = L.circleMarker(
            event.latlng,
            {
                radius: 9,
                color: "#ffffff",
                weight: 2,
                fillColor: "#39a9ff",
                fillOpacity: 1
            }
        ).addTo(climateMap);

        selectedClimateMarker.bindTooltip(location.name).openTooltip();

        $("climateLocationName").textContent = "Loading weather...";
        $("climateUpdatedAt").textContent = "Fetching current weather data...";

        try {
            const weather = await getClimateWeather(location);
            showClimateWeather(location, weather);
        } catch (error) {
            $("climateLocationName").textContent = location.name;
            $("climateUpdatedAt").textContent = "Weather data unavailable. Please try again.";
            console.error("Selected location weather:", error);
        }
    });

    climateVisualLayers = {
        temperature: L.tileLayer(
            "https://maps.visualcrossing.com/VisualCrossingWebServices/rest/api/v1/map/tile/temp/{z}/{x}/{y}.webp?time=latest&unitGroup=metric",
            {
                opacity: 0.72,
                maxNativeZoom: 12,
                maxZoom: 19,
                attribution: "Weather data &copy; <a href=\"https://www.visualcrossing.com/\">Visual Crossing</a>"
            }
        ),
        wind: L.tileLayer(
            "https://maps.visualcrossing.com/VisualCrossingWebServices/rest/api/v1/map/tile/wind/{z}/{x}/{y}.webp?time=latest&unitGroup=metric",
            {
                opacity: 0.78,
                maxNativeZoom: 12,
                maxZoom: 19,
                attribution: "Weather data &copy; <a href=\"https://www.visualcrossing.com/\">Visual Crossing</a>"
            }
        ),
        satellite: L.tileLayer(
            "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/Himawari_AHI_Band13_Clean_Infrared/default/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png",
            {
                opacity: 0.88,
                maxNativeZoom: 5,
                maxZoom: 19,
                attribution: "Imagery &copy; <a href=\"https://earthdata.nasa.gov/\">NASA GIBS / NASA Earthdata</a>"
            }
        )
    };

    climateLocations.forEach(addClimateLocation);
    initializeClimateRadar();

    if (!climateSearchReady) {
        climateSearchReady = true;

        const searchClimateLocation = async () => {
            const query = $("climateSearch").value.trim();

            if (!query) {
                $("climateTimelineLabel").textContent =
                    "Enter a city, town or state to search.";
                return;
            }

            $("climateLocationName").textContent = "Searching...";
            $("climateUpdatedAt").textContent =
                "Finding location and fetching weather...";

            try {
                const params = new URLSearchParams({
                    name: query,
                    count: "1",
                    language: "en",
                    format: "json"
                });

                const response = await fetch(
                    `https://geocoding-api.open-meteo.com/v1/search?${params}`
                );

                if (!response.ok) {
                    throw new Error("Location search service unavailable.");
                }

                const data = await response.json();
                const place = data.results?.[0];

                if (!place) {
                    throw new Error("No matching location found.");
                }

                const location = {
                    name: [place.name, place.admin1, place.country]
                        .filter(Boolean).join(", "),
                    lat: place.latitude,
                    lon: place.longitude
                };

                climateSelectedLocation = location;
                climateMap.setView([location.lat, location.lon], 9);

                if (selectedClimateMarker) {
                    climateMap.removeLayer(selectedClimateMarker);
                }

                selectedClimateMarker = L.circleMarker(
                    [location.lat, location.lon],
                    {
                        radius: 9,
                        color: "#ffffff",
                        weight: 2,
                        fillColor: "#39a9ff",
                        fillOpacity: 1
                    }
                ).addTo(climateMap);

                selectedClimateMarker.bindTooltip(location.name).openTooltip();

                const weather = await getClimateWeather(location);
                showClimateWeather(location, weather);

                $("climateTimelineLabel").textContent =
                    `Showing weather for ${location.name}`;

            } catch (error) {
                $("climateLocationName").textContent = "Search unsuccessful";
                $("climateUpdatedAt").textContent = error.message;
                console.error("ClimateWatch search:", error);
            }
        };

        $("climateSearchBtn")?.addEventListener(
            "click", searchClimateLocation
        );

        $("climateSearch")?.addEventListener("keydown", event => {
            if (event.key === "Enter") searchClimateLocation();
        });

        document.querySelectorAll(".climate-layer").forEach(button => {
            button.addEventListener("click", () => {
                setClimateLayer(button.dataset.layer);

                document.querySelectorAll(".climate-layer").forEach(item => {
                    item.classList.toggle("active", item === button);
                });

                updateClimateMarkers();
            });
        });

        $("climateRefreshBtn")?.addEventListener("click", async () => {
            const refreshButton = $("climateRefreshBtn");
            const locationToRefresh = climateSelectedLocation;

            if (refreshButton) {
                refreshButton.disabled = true;
            }

            $("climateUpdatedAt").textContent =
                "Refreshing weather data...";

            try {
                climateMarkers.forEach(item => {
                    climateMap.removeLayer(item.marker);
                });
                climateMarkers = [];

                await Promise.all(
                    climateLocations.map(addClimateLocation)
                );

                const weather = await getClimateWeather(locationToRefresh);

                climateSelectedLocation = locationToRefresh;
                showClimateWeather(locationToRefresh, weather);

            } catch (error) {
                $("climateUpdatedAt").textContent =
                    "Weather refresh failed. Please try again.";
                console.error("ClimateWatch refresh:", error);

            } finally {
                if (refreshButton) {
                    refreshButton.disabled = false;
                }
            }
        });
    }

    requestAnimationFrame(() => climateMap.invalidateSize());
}

// ========================================
// CLIMATEWATCH — RAINVIEWER RADAR
// ========================================

let climateRadarFrames = [];
let climateRadarLayer = null;
let climateRadarIndex = 0;

function displayClimateRadarFrame(index) {
    if (!climateMap || !climateRadarFrames.length) return;

    climateRadarIndex = Math.max(
        0, Math.min(index, climateRadarFrames.length - 1)
    );

    const frame = climateRadarFrames[climateRadarIndex];
    const tileUrl =
        `https://tilecache.rainviewer.com${frame.path}/256/{z}/{x}/{y}/2/1_0.png`;

    if (climateRadarLayer) {
        climateMap.removeLayer(climateRadarLayer);
    }

    climateRadarLayer = L.tileLayer(tileUrl, {
        opacity: 0.72,
        maxZoom: 7,
        tileSize: 256,
        attribution: "Weather radar © RainViewer"
    });

    if (climateLayerMode === "precipitation") {
        climateRadarLayer.addTo(climateMap);
    }

    const time = new Date(frame.time * 1000);
    $("climateTimelineLabel").textContent =
        `Latest available radar frame: ${time.toLocaleTimeString()}`;
}

async function initializeClimateRadar() {
    try {
        const response = await fetch(
            "https://api.rainviewer.com/public/weather-maps.json"
        );

        if (!response.ok) {
            throw new Error("Radar service unavailable");
        }

        const data = await response.json();
        climateRadarFrames = data.radar?.past || [];

        if (!climateRadarFrames.length) {
            throw new Error("No radar frames available");
        }

        displayClimateRadarFrame(climateRadarFrames.length - 1);

    } catch (error) {
        console.error("ClimateWatch radar:", error);
        $("climateTimelineLabel").textContent =
            "Radar data temporarily unavailable";
    }
}

function setClimateLayer(mode) {
    climateLayerMode = mode;
    updateClimateMarkers();

    if (!climateMap) return;

    if (climateRadarLayer) {
        climateMap.removeLayer(climateRadarLayer);
    }

    Object.values(climateVisualLayers).forEach(layer => {
        if (climateMap.hasLayer(layer)) {
            climateMap.removeLayer(layer);
        }
    });

    if (mode === "precipitation") {
        if (climateRadarFrames.length) {
            displayClimateRadarFrame(climateRadarIndex);
        } else {
            $("climateTimelineLabel").textContent =
                "Rainfall radar is not available right now.";
        }
        return;
    }

    if (mode === "satellite") {
        climateVisualLayers.satellite.addTo(climateMap);
        $("climateTimelineLabel").textContent =
            "Himawari infrared satellite imagery · NASA GIBS";
        return;
    }

    $("climateTimelineLabel").textContent =
        "OpenStreetMap · Select a location to view current weather.";
}


