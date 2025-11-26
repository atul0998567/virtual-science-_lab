// State management for the experiment
let currentStep = 0;
let droppedTools = {}; // Stores tool type and its DOM element
let co2Level = 0;
let timeElapsed = 0;
let limeWaterIsMilky = false;
let respirationInterval = null;
let co2Chart; // Chart.js instance

// DOM Elements
const workspace = document.getElementById('workspace');
const currentInstruction = document.getElementById('current-instruction');
const prevStepBtn = document.getElementById('prev-step');
const nextStepBtn = document.getElementById('next-step');
const limeWaterStatusSpan = document.getElementById('lime-water-status');
const timeElapsedSpan = document.getElementById('time-elapsed');
const logList = document.getElementById('log-list');
const conicalFlaskDisplay = document.getElementById('conical-flask-display');
const testTubeDisplay = document.getElementById('test-tube-display');
const deliveryTubeDisplay = document.getElementById('delivery-tube-display');
const seedsDisplay = conicalFlaskDisplay.querySelector('.seeds-display');
const corkDisplay = conicalFlaskDisplay.querySelector('.cork');
const startQuizBtn = document.getElementById('start-quiz-btn');
const downloadPdfBtn = document.getElementById('download-pdf-btn');
const collapsibleHeaders = document.querySelectorAll('.collapsible-header');

// Experiment Steps Definition
const experimentSteps = [
    {
        instruction: "Welcome! Drag a Conical Flask and Sprouted Seeds to the workspace.",
        requiredTools: ['conical-flask', 'sprouted-seeds'],
        action: () => {
            resetExperiment();
        }
    },
    {
        instruction: "Next, add Lime Water to the Test Tube, then drag the Test Tube to the workspace.",
        requiredTools: ['test-tube', 'lime-water'], // Dropped as one unit now for simplicity
        action: () => {
            // Visual update for lime water in test tube
        }
    },
    {
        instruction: "Now, drag the Delivery Tube to connect the Conical Flask and the Test Tube. Observe the setup.",
        requiredTools: ['delivery-tube'],
        action: () => {
            // Visual update for delivery tube
        }
    },
    {
        instruction: "The experiment is set up. Click 'Next' to start the respiration process and observe the changes in lime water and CO₂ level over time.",
        requiredTools: [],
        action: () => {
            startRespiration();
            showNotification("Respiration simulation started!", "success");
        }
    },
    {
        instruction: "Experiment complete! You've demonstrated CO₂ release during respiration. Now, try the quiz or download the summary.",
        requiredTools: [],
        action: () => {
            stopRespiration();
            startQuizBtn.disabled = false;
            downloadPdfBtn.disabled = false;
            showNotification("Experiment Finished!", "success");
        }
    }
];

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

function updateLimeWaterStatus() {
    if (co2Level >= 50) { // Threshold for milky
        limeWaterIsMilky = true;
        limeWaterStatusSpan.textContent = "Milky/Cloudy";
        testTubeDisplay.querySelector('.liquid-fill').style.backgroundColor = '#d0e0e0'; // Milky color
        addObservation("Lime water turned milky, indicating CO₂ presence.");
    } else {
        limeWaterStatusSpan.textContent = "Clear";
        testTubeDisplay.querySelector('.liquid-fill').style.backgroundColor = '#f0f0f0'; // Clear color
    }
}

// --- CO2 Chart.js Initialization and Update ---
let co2ChartData = {
    labels: [],
    datasets: [{
        label: 'CO₂ Level',
        data: [],
        backgroundColor: 'rgba(75, 192, 192, 0.7)', // Green for CO2
        borderColor: 'rgba(75, 192, 192, 1)',
        borderWidth: 1,
        fill: false
    }]
};

function initializeChart() {
    const ctx = document.getElementById('co2-level-chart').getContext('2d');
    co2Chart = new Chart(ctx, {
        type: 'line',
        data: co2ChartData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100, // Max CO2 level for chart
                    title: { display: true, text: 'CO₂ Level (arbitrary units)' }
                },
                x: {
                    title: { display: true, text: 'Time Elapsed (s)' }
                }
            },
            plugins: {
                legend: { display: false },
                title: { display: true, text: 'CO₂ Release Over Time' }
            }
        }
    });
}

function updateChart() {
    if (co2Chart) {
        co2Chart.data.labels.push(timeElapsed);
        co2Chart.data.datasets[0].data.push(co2Level);
        co2Chart.update();
    }
}

// --- Respiration Simulation ---
function startRespiration() {
    if (respirationInterval) clearInterval(respirationInterval);

    respirationInterval = setInterval(() => {
        timeElapsed += 1;
        timeElapsedSpan.textContent = timeElapsed;
        co2Level += Math.random() * 5 + 1; // Simulate CO2 increase
        if (co2Level > 100) co2Level = 100; // Cap CO2 level

        updateLimeWaterStatus();
        updateChart();

        if (co2Level >= 100) {
            stopRespiration();
            showNotification("Maximum CO₂ level reached! Experiment ready for conclusion.", "warning");
            // Automatically move to final step if needed
            if (currentStep < experimentSteps.length - 1) {
                goToNextStep();
            }
        }
    }, 1000); // Update every second
}

function stopRespiration() {
    if (respirationInterval) {
        clearInterval(respirationInterval);
        respirationInterval = null;
    }
}

function resetExperiment() {
    stopRespiration();
    currentStep = 0;
    droppedTools = {};
    co2Level = 0;
    timeElapsed = 0;
    limeWaterIsMilky = false;
    logList.innerHTML = '';
    limeWaterStatusSpan.textContent = 'Clear';
    timeElapsedSpan.textContent = '0';

    // Reset chart data
    co2ChartData.labels = [];
    co2ChartData.datasets[0].data = [];
    if (co2Chart) co2Chart.update();

    // Hide all visual elements in workspace
    conicalFlaskDisplay.classList.add('hidden');
    testTubeDisplay.classList.add('hidden');
    deliveryTubeDisplay.classList.add('hidden');
    seedsDisplay.classList.remove('active'); // Hide seeds
    corkDisplay.classList.remove('active'); // Hide cork
    testTubeDisplay.querySelector('.liquid-fill').style.backgroundColor = '#f0f0f0'; // Clear lime water

    // Make all tools visible again in palette
    document.querySelectorAll('.lab-tools-palette .tool-item').forEach(tool => {
        tool.style.display = 'inline-flex';
    });

    startQuizBtn.disabled = true;
    downloadPdfBtn.disabled = true;

    updateInstruction();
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
    // Validation logic for each step
    if (currentStep === 0) {
        if (!droppedTools['conical-flask'] || !droppedTools['sprouted-seeds']) {
            showNotification("Please drag both the Conical Flask and Sprouted Seeds to the workspace before proceeding!", "error");
            return;
        }
    }
    if (currentStep === 1) {
        if (!droppedTools['test-tube'] || !droppedTools['lime-water']) {
            showNotification("Please add the Test Tube with Lime Water to the workspace before proceeding!", "error");
            return;
        }
    }
    if (currentStep === 2) {
        if (!droppedTools['delivery-tube']) {
            showNotification("Please drag the Delivery Tube to connect the flask and test tube before proceeding!", "error");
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

    // Helper for dropping tools onto specific display elements in workspace
    const dropIntoDisplay = (displayElement, tool) => {
        if (droppedTools[toolType]) {
            showNotification(`The ${toolType.replace('-', ' ')} is already in the workspace.`, "warning");
            return false;
        }
        displayElement.classList.remove('hidden');
        // Positioning can be fixed or relative to drop, depending on desired layout
        // For this experiment, we'll place them at predetermined positions for correct setup visual

        droppedTools[toolType] = displayElement; // Store reference to the actual display element
        addObservation(`Placed ${tool.toLowerCase().replace('-', ' ')} in the workspace.`);
        showNotification(`${tool.charAt(0).toUpperCase() + tool.slice(1).replace('-', ' ')} added!`, "success");
        toolElement.style.display = 'none'; // Hide original tool from palette
        return true;
    };

    switch (toolType) {
        case 'conical-flask':
            if (currentStep === 0 && dropIntoDisplay(conicalFlaskDisplay, 'Conical Flask')) {
                // Position flask more precisely relative to workspace
                conicalFlaskDisplay.style.left = `calc(20% - ${conicalFlaskDisplay.offsetWidth / 2}px)`;
                conicalFlaskDisplay.style.bottom = `20px`;
            }
            break;
        case 'sprouted-seeds':
            if (currentStep === 0 && droppedTools['conical-flask'] && dropIntoDisplay(seedsDisplay, 'Sprouted Seeds')) {
                seedsDisplay.classList.add('active');
            } else {
                showNotification("First, drag the Conical Flask to the workspace!", "error");
                return;
            }
            break;
        case 'test-tube':
            // Test tube is dropped directly (will be filled with lime water in next step concept)
            if (currentStep === 1 && dropIntoDisplay(testTubeDisplay, 'Test Tube')) {
                 // Position test tube more precisely relative to workspace
                testTubeDisplay.style.left = `calc(70% - ${testTubeDisplay.offsetWidth / 2}px)`;
                testTubeDisplay.style.bottom = `20px`;
            } else {
                 showNotification("Please follow the instructions. It's not the right step to add the Test Tube.", "error");
                 return;
            }
            break;
        case 'lime-water':
            // Lime water is 'poured' into the already dropped test tube
            if (currentStep === 1 && droppedTools['test-tube']) {
                if (!droppedTools['lime-water']) { // Only allow pouring once
                    testTubeDisplay.querySelector('.liquid-fill').style.backgroundColor = '#f0f0f0'; // Clear lime water
                    addObservation("Poured lime water into the Test Tube.");
                    showNotification("Lime Water added to Test Tube!", "info");
                    droppedTools['lime-water'] = true; // Mark as added
                    toolElement.style.display = 'none';
                } else {
                    showNotification("Lime water is already in the test tube.", "warning");
                }
            } else {
                showNotification("First, drag the Test Tube to the workspace!", "error");
                return;
            }
            break;
        case 'delivery-tube':
            if (currentStep === 2 && droppedTools['conical-flask'] && droppedTools['test-tube']) {
                if (dropIntoDisplay(deliveryTubeDisplay, 'Delivery Tube')) {
                    deliveryTubeDisplay.classList.add('active');
                    corkDisplay.classList.add('active'); // Show cork on flask
                }
            } else {
                showNotification("Please set up the flask and test tube first!", "error");
                return;
            }
            break;
        default:
            showNotification("Invalid tool drop for this experiment.", "error");
            return;
    }

    // Check for step completion based on dropped tools
    const required = experimentSteps[currentStep].requiredTools;
    const presentTools = Object.keys(droppedTools);
    const allRequiredPresent = required.every(tool => presentTools.includes(tool));

    if (allRequiredPresent) {
        // Additional check for lime-water being truly 'added' to test tube, not just dropped
        if (currentStep === 1 && !droppedTools['lime-water']) {
            // Do not advance yet if lime water isn't marked as poured
            return;
        }
        goToNextStep();
    }
});

// --- Event Listeners ---

document.addEventListener('DOMContentLoaded', () => {
    initializeChart();
    resetExperiment(); // Ensure a clean state on load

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
