// State management for the experiment
let currentStep = 0;
let droppedTools = {}; // Stores tool type and its DOM element, e.g., { 'beaker-hard': DOM_ELEMENT }
let hardWaterLather = 0;
let softWaterLather = 0;
let latherChart; // Chart.js instance

// DOM Elements
const workspace = document.getElementById('workspace');
const currentInstruction = document.getElementById('current-instruction');
const prevStepBtn = document.getElementById('prev-step');
const nextStepBtn = document.getElementById('next-step');
const hardWaterLatherSpan = document.getElementById('hard-water-lather');
const softWaterLatherSpan = document.getElementById('soft-water-lather');
const hardWaterBeakerDisplay = document.getElementById('hard-water-beaker');
const softWaterBeakerDisplay = document.getElementById('soft-water-beaker');
const logList = document.getElementById('log-list');
const startQuizBtn = document.getElementById('start-quiz-btn');
const downloadPdfBtn = document.getElementById('download-pdf-btn');
const collapsibleHeaders = document.querySelectorAll('.collapsible-header');

// Experiment Steps Definition
const experimentSteps = [
    {
        instruction: "Welcome! Drag the 'Beaker (Hard Water)' and 'Beaker (Soft Water)' to the workspace.",
        requiredTools: ['beaker-hard', 'beaker-soft'],
        action: () => { /* No specific action for this step */ }
    },
    {
        instruction: "Now, drag the 'Hard Water' bottle to the 'Hard Water Beaker' and the 'Soft Water' bottle to the 'Soft Water Beaker'.",
        requiredTools: ['hard-water', 'soft-water'],
        action: () => {
            if (droppedTools['beaker-hard'] && droppedTools['beaker-soft']) {
                showNotification("Ready to add water samples!", "info");
            }
        }
    },
    {
        instruction: "Next, drag the 'Soap Solution' bottle to BOTH the 'Hard Water Beaker' and the 'Soft Water Beaker' one by one. Observe the lather formation.",
        requiredTools: ['soap-solution'], // Will check for multiple drops
        action: () => {
            if (droppedTools['hard-water'] && droppedTools['soft-water']) {
                showNotification("Time to add soap!", "info");
            }
        }
    },
    {
        instruction: "Experiment complete! You've compared lathering in hard and soft water. Now, try the quiz or download the summary.",
        requiredTools: [],
        action: () => {
            startQuizBtn.disabled = false;
            downloadPdfBtn.disabled = false;
            showNotification("Experiment Finished!", "success");
        }
    }
];

let hardWaterHasSoap = false;
let softWaterHasSoap = false;
let hardWaterContainsWater = false;
let softWaterContainsWater = false;

// --- Utility Functions ---

function showNotification(message, type = "info") {
    const notification = document.createElement('div');
    notification.classList.add('notification', `notification-${type}`);
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('notification-exit');
        notification.addEventListener('animationend', () => notification.remove());
    }, 3000);
}

function addObservation(text) {
    const listItem = document.createElement('li');
    listItem.textContent = text;
    logList.prepend(listItem); // Add to top
}

function simulateLather(waterType) {
    let latherAmount;
    if (waterType === 'hard') {
        latherAmount = 10 + Math.random() * 15; // Low lather for hard water (10-25%)
        hardWaterLather = latherAmount;
        hardWaterLatherSpan.textContent = `${latherAmount.toFixed(0)}%`;
        document.querySelector('#hard-water-beaker .lather-display').style.height = `${latherAmount}%`;
        document.querySelector('#hard-water-beaker .lather-display').classList.add('active');
    } else if (waterType === 'soft') {
        latherAmount = 60 + Math.random() * 25; // High lather for soft water (60-85%)
        softWaterLather = latherAmount;
        softWaterLatherSpan.textContent = `${latherAmount.toFixed(0)}%`;
        document.querySelector('#soft-water-beaker .lather-display').style.height = `${latherAmount}%`;
        document.querySelector('#soft-water-beaker .lather-display').classList.add('active');
    }
    updateChart();
}

// --- Chart.js Initialization and Update ---
function initializeChart() {
    const ctx = document.getElementById('lather-comparison-chart').getContext('2d');
    latherChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ["Hard Water Lather", "Soft Water Lather"],
            datasets: [{
                label: 'Lather Percentage',
                data: [hardWaterLather, softWaterLather],
                backgroundColor: [
                    'rgba(255, 99, 132, 0.7)', // Red for Hard Water
                    'rgba(75, 192, 192, 0.7)'  // Green for Soft Water
                ],
                borderColor: [
                    'rgba(255, 99, 132, 1)',
                    'rgba(75, 192, 192, 1)'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    title: { display: true, text: 'Lather (%)' }
                }
            },
            plugins: {
                legend: { display: false },
                title: { display: true, text: 'Lather Comparison' }
            }
        }
    });
}

function updateChart() {
    if (latherChart) {
        latherChart.data.datasets[0].data = [hardWaterLather, softWaterLather];
        latherChart.update();
    }
}

function resetExperiment() {
    currentStep = 0;
    droppedTools = {};
    hardWaterLather = 0;
    softWaterLather = 0;
    hardWaterHasSoap = false;
    softWaterHasSoap = false;
    hardWaterContainsWater = false;
    softWaterContainsWater = false;
    logList.innerHTML = '';
    hardWaterLatherSpan.textContent = '0%';
    softWaterLatherSpan.textContent = '0%';

    hardWaterBeakerDisplay.classList.add('hidden');
    softWaterBeakerDisplay.classList.add('hidden');
    hardWaterBeakerDisplay.querySelector('.liquid-fill').style.backgroundColor = '#f0f8ff';
    softWaterBeakerDisplay.querySelector('.liquid-fill').style.backgroundColor = '#f0f8ff';
    hardWaterBeakerDisplay.querySelector('.lather-display').style.height = '0%';
    softWaterBeakerDisplay.querySelector('.lather-display').style.opacity = '0';
    softWaterBeakerDisplay.querySelector('.lather-display').style.height = '0%';
    hardWaterBeakerDisplay.querySelector('.lather-display').style.opacity = '0';


    // Make all tools visible again in palette
    document.querySelectorAll('.lab-tools-palette .tool-item').forEach(tool => {
        tool.style.display = 'inline-flex';
    });

    startQuizBtn.disabled = true;
    downloadPdfBtn.disabled = true;
}

// --- Experiment Flow Control ---

function updateInstruction() {
    const step = experimentSteps[currentStep];
    currentInstruction.textContent = step.instruction;

    prevStepBtn.disabled = currentStep === 0;
    nextStepBtn.disabled = false;

    step.action();

    if (currentStep === experimentSteps.length - 1) {
        nextStepBtn.disabled = true;
    }
}

function goToNextStep() {
    if (currentStep === 0) {
        if (!droppedTools['beaker-hard'] || !droppedTools['beaker-soft']) {
            showNotification("Please drag both the Hard Water and Soft Water beakers to the workspace before proceeding!", "error");
            return;
        }
    }
    if (currentStep === 1) {
        if (!hardWaterContainsWater || !softWaterContainsWater) {
            showNotification("Please pour both Hard Water and Soft Water into their respective beakers before proceeding!", "error");
            return;
        }
    }
    if (currentStep === 2) {
        if (!hardWaterHasSoap || !softWaterHasSoap) {
            showNotification("Please add Soap Solution to both beakers before proceeding!", "error");
            return;
        }
    }

    if (currentStep < experimentSteps.length - 1) {
        currentStep++;
        updateInstruction();
        addObservation(`Moved to Step ${currentStep + 1}: ${experimentSteps[currentStep].instruction}`);
        showNotification(`Step ${currentStep + 1}: ${experimentSteps[currentStep].instruction}`, "info");
    }
}

function goToPreviousStep() {
    if (currentStep > 0) {
        currentStep--;
        updateInstruction();
        addObservation(`Returned to Step ${currentStep + 1}: ${experimentSteps[currentStep].instruction}`);
        showNotification(`Step ${currentStep + 1}: ${experimentSteps[currentStep].instruction}`, "info");
    }
}

// --- Drag and Drop Logic ---

let draggedTool = null;

document.querySelectorAll('.tool-item').forEach(tool => {
    tool.addEventListener('dragstart', (e) => {
        draggedTool = e.target;
        e.dataTransfer.setData('text/plain', e.target.dataset.toolType);
        e.dataTransfer.effectAllowed = 'move';
        e.target.classList.add('dragging');
    });

    tool.addEventListener('dragend', (e) => {
        e.target.classList.remove('dragging');
        draggedTool = null;
    });
});

workspace.addEventListener('dragover', (e) => {
    e.preventDefault();
    workspace.classList.add('drag-over');
    e.dataTransfer.dropEffect = 'move';
});

workspace.addEventListener('dragleave', () => {
    workspace.classList.remove('drag-over');
});

workspace.addEventListener('drop', (e) => {
    e.preventDefault();
    workspace.classList.remove('drag-over');

    const toolType = e.dataTransfer.getData('text/plain');
    const toolElement = draggedTool;

    if (!toolElement) return;

    // Handle dropping beakers
    if (toolType === 'beaker-hard' || toolType === 'beaker-soft') {
        if (droppedTools[toolType]) {
            showNotification(`The ${toolType.includes('hard') ? 'Hard Water Beaker' : 'Soft Water Beaker'} is already in the workspace.`, "warning");
            return;
        }
        if (currentStep !== 0) {
            showNotification("Please follow the instructions. It's not the right step to add beakers.", "error");
            return;
        }

        let targetBeakerElement;
        if (toolType === 'beaker-hard') {
            targetBeakerElement = hardWaterBeakerDisplay;
        } else {
            targetBeakerElement = softWaterBeakerDisplay;
        }

        targetBeakerElement.classList.remove('hidden');

        // Set position based on drop location for initial placement
        const workspaceRect = workspace.getBoundingClientRect();
        const dropX = e.clientX - workspaceRect.left;
        const dropY = e.clientY - workspaceRect.top;

        targetBeakerElement.style.left = `${dropX - (targetBeakerElement.offsetWidth / 2)}px`;
        targetBeakerElement.style.top = `${dropY - (targetBeakerElement.offsetHeight / 2)}px`;

        droppedTools[toolType] = targetBeakerElement; // Store the actual display element
        addObservation(`Placed the ${toolType.includes('hard') ? 'Hard Water Beaker' : 'Soft Water Beaker'} in the workspace.`);
        showNotification(`${toolType.includes('hard') ? 'Hard Water Beaker' : 'Soft Water Beaker'} added!`, "success");

        toolElement.style.display = 'none'; // Hide original tool

        if (droppedTools['beaker-hard'] && droppedTools['beaker-soft']) {
            goToNextStep();
        }
    } else if (toolType === 'hard-water') {
        // Pouring hard water
        if (currentStep !== 1) {
            showNotification("Please follow the instructions. It's not the right step to add water.", "error");
            return;
        }
        const beakerRect = hardWaterBeakerDisplay.getBoundingClientRect();
        const dropX = e.clientX;
        const dropY = e.clientY;
        if (dropX > beakerRect.left && dropX < beakerRect.right &&
            dropY > beakerRect.top && dropY < beakerRect.bottom) {
            if (!hardWaterContainsWater) {
                hardWaterContainsWater = true;
                hardWaterBeakerDisplay.querySelector('.liquid-fill').style.backgroundColor = '#a7d9f7'; // Blue for hard water
                addObservation("Poured hard water into the Hard Water Beaker.");
                showNotification("Hard Water poured!", "info");
                toolElement.style.display = 'none';
                if (hardWaterContainsWater && softWaterContainsWater) {
                    goToNextStep();
                }
            } else {
                showNotification("Hard Water already in the beaker.", "warning");
            }
        } else {
            showNotification("Drop the Hard Water into the Hard Water Beaker!", "error");
        }
    } else if (toolType === 'soft-water') {
        // Pouring soft water
        if (currentStep !== 1) {
            showNotification("Please follow the instructions. It's not the right step to add water.", "error");
            return;
        }
        const beakerRect = softWaterBeakerDisplay.getBoundingClientRect();
        const dropX = e.clientX;
        const dropY = e.clientY;
        if (dropX > beakerRect.left && dropX < beakerRect.right &&
            dropY > beakerRect.top && dropY < beakerRect.bottom) {
            if (!softWaterContainsWater) {
                softWaterContainsWater = true;
                softWaterBeakerDisplay.querySelector('.liquid-fill').style.backgroundColor = '#87cefa'; // Lighter blue for soft water
                addObservation("Poured soft water into the Soft Water Beaker.");
                showNotification("Soft Water poured!", "info");
                toolElement.style.display = 'none';
                if (hardWaterContainsWater && softWaterContainsWater) {
                    goToNextStep();
                }
            } else {
                showNotification("Soft Water already in the beaker.", "warning");
            }
        } else {
            showNotification("Drop the Soft Water into the Soft Water Beaker!", "error");
        }
    } else if (toolType === 'soap-solution') {
        // Adding soap solution
        if (currentStep !== 2) {
            showNotification("Please follow the instructions. It's not the right step to add soap solution.", "error");
            return;
        }
        const hardBeakerRect = hardWaterBeakerDisplay.getBoundingClientRect();
        const softBeakerRect = softWaterBeakerDisplay.getBoundingClientRect();
        const dropX = e.clientX;
        const dropY = e.clientY;

        if (dropX > hardBeakerRect.left && dropX < hardBeakerRect.right &&
            dropY > hardBeakerRect.top && dropY < hardBeakerRect.bottom) {
            if (hardWaterContainsWater && !hardWaterHasSoap) {
                hardWaterHasSoap = true;
                simulateLather('hard');
                addObservation("Added soap solution to Hard Water Beaker. Lather formed.");
                showNotification("Soap added to Hard Water!", "info");
            } else if (!hardWaterContainsWater) {
                showNotification("First, pour hard water into the beaker.", "error");
            } else {
                showNotification("Soap already added to Hard Water.", "warning");
            }
        } else if (dropX > softBeakerRect.left && dropX < softBeakerRect.right &&
            dropY > softBeakerRect.top && dropY < softBeakerRect.bottom) {
            if (softWaterContainsWater && !softWaterHasSoap) {
                softWaterHasSoap = true;
                simulateLather('soft');
                addObservation("Added soap solution to Soft Water Beaker. Lather formed.");
                showNotification("Soap added to Soft Water!", "info");
            } else if (!softWaterContainsWater) {
                showNotification("First, pour soft water into the beaker.", "error");
            } else {
                showNotification("Soap already added to Soft Water.", "warning");
            }
        } else {
            showNotification("Drop the Soap Solution into one of the beakers!", "error");
        }

        if (hardWaterHasSoap && softWaterHasSoap) {
            goToNextStep();
        }

    } else {
        showNotification("Invalid tool drop for this experiment.", "error");
    }
});

// --- Event Listeners ---

document.addEventListener('DOMContentLoaded', () => {
    initializeChart();
    resetExperiment(); // Ensure a clean state on load
    updateInstruction();

    // Navigation buttons
    prevStepBtn.addEventListener('click', goToPreviousStep);
    nextStepBtn.addEventListener('click', goToNextStep);

    // Collapsible panels
    collapsibleHeaders.forEach(header => {
        header.addEventListener('click', () => {
            header.classList.toggle('active');
            const content = header.nextElementSibling;
            if (content.style.display === "block") {
                content.style.display = "none";
            } else {
                content.style.display = "block";
            }
        });
    });

    // Placeholder button actions
    startQuizBtn.addEventListener('click', () => {
        showNotification("Starting quiz... (Feature to be implemented)", "info");
    });

    downloadPdfBtn.addEventListener('click', () => {
        showNotification("Generating PDF... (Feature to be implemented)", "info");
    });
});
