// State management for the experiment
let currentStep = 0;
let droppedTools = {}; // Stores tool type and its DOM element
let voltage = 0;
let resistance = 0;
let current = 0;
let viChart; // Chart.js instance

// DOM Elements
const workspace = document.getElementById('workspace');
const currentInstruction = document.getElementById('current-instruction');
const prevStepBtn = document.getElementById('prev-step');
const nextStepBtn = document.getElementById('next-step');
const voltageSlider = document.getElementById('voltage-slider');
const resistanceSlider = document.getElementById('resistance-slider');
const voltageValueSpan = document.getElementById('voltage-value');
const resistanceValueSpan = document.getElementById('resistance-value');
const currentOutputSpan = document.getElementById('current-output');
const ammeterNeedle = document.querySelector('.ammeter-needle');
const startQuizBtn = document.getElementById('start-quiz-btn');
const downloadPdfBtn = document.getElementById('download-pdf-btn');
const collapsibleHeaders = document.querySelectorAll('.collapsible-header');

// Experiment Steps Definition
const experimentSteps = [
    {
        instruction: "Welcome! Drag the Battery, Resistor, and Ammeter to the workspace to build the circuit.",
        requiredTools: ['battery', 'resistor', 'ammeter'],
        action: () => { /* No specific action for this step */ }
    },
    {
        instruction: "Now, connect the Voltmeter across the Resistor by dragging it to the workspace. (Drag the Voltmeter only, not wires for now).",
        requiredTools: ['voltmeter'],
        action: () => { /* Voltmeter placement handled by drag/drop */ }
    },
    {
        instruction: "Adjust the Voltage slider and observe the Ammeter reading and the V-I graph.",
        requiredTools: [], // No new tools, focus on sliders
        action: () => {
            voltageSlider.disabled = false;
            resistanceSlider.disabled = true; // For this step, only voltage is varied
            showHint("Try changing the voltage now!");
        }
    },
    {
        instruction: "Now, set a constant Voltage (e.g., 6V) and vary the Resistance slider. Observe the changes in Current.",
        requiredTools: [],
        action: () => {
            voltageSlider.disabled = true;
            resistanceSlider.disabled = false;
            voltage = 6; // Set a default voltage for this step
            voltageSlider.value = voltage;
            updateExperimentValues();
            showHint("Keep voltage constant, change resistance!");
        }
    },
    {
        instruction: "Experiment complete! You've observed Ohm's Law. Now, try the quiz or download the summary.",
        requiredTools: [],
        action: () => {
            voltageSlider.disabled = false;
            resistanceSlider.disabled = false;
            startQuizBtn.disabled = false;
            downloadPdfBtn.disabled = false;
            showNotification("Experiment Finished!", "success");
        }
    }
];

// --- Utility Functions ---

// Show a temporary notification/hint to the user
function showNotification(message, type = "info") {
    const notification = document.createElement('div');
    notification.classList.add('notification', `notification-${type}`);
    notification.textContent = message;
    document.body.appendChild(notification);

    // Remove after a few seconds
    setTimeout(() => {
        notification.classList.add('notification-exit');
        notification.addEventListener('animationend', () => notification.remove());
    }, 3000);
}

function showHint(message) {
    // A simpler, more subtle hint for in-step guidance
    console.log("Hint: " + message);
    // Could implement a small tooltip or temporary text near the instructions
}

// Calculate current based on Ohm's Law (V = IR => I = V/R)
function calculateCurrent() {
    if (resistance === 0) return 0; // Prevent division by zero
    return voltage / resistance;
}

// Update all displayed values and visual feedback
function updateExperimentValues() {
    voltageValueSpan.textContent = voltage.toFixed(1);
    resistanceValueSpan.textContent = resistance.toFixed(0);

    current = calculateCurrent();
    currentOutputSpan.textContent = current.toFixed(2);

    updateAmmeterNeedle(current);
    updateChart(voltage, current, resistance);
}

// Update ammeter needle rotation (0A = -90deg, max A = 90deg)
function updateAmmeterNeedle(currentValue) {
    const maxCurrent = 0.5; // Assuming max current of 0.5A for full scale
    const angle = Math.min(Math.max(currentValue / maxCurrent, 0), 1) * 180 - 90;
    ammeterNeedle.style.transform = `rotate(${angle}deg)`;
}

// --- Chart.js Initialization and Update ---
let chartData = {
    labels: ["Voltage (V)", "Current (A)", "Resistance (Ω)"],
    datasets: [{
        label: 'Experiment Values',
        data: [voltage, current, resistance],
        backgroundColor: [
            'rgba(255, 99, 132, 0.7)', // Red for Voltage
            'rgba(54, 162, 235, 0.7)', // Blue for Current
            'rgba(255, 206, 86, 0.7)'  // Yellow for Resistance
        ],
        borderColor: [
            'rgba(255, 99, 132, 1)',
            'rgba(54, 162, 235, 1)',
            'rgba(255, 206, 86, 1)'
        ],
        borderWidth: 1
    }]
};

function initializeChart() {
    const ctx = document.getElementById('vi-graph').getContext('2d');
    viChart = new Chart(ctx, {
        type: 'bar',
        data: chartData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    title: { display: true, text: 'Value' }
                }
            },
            plugins: {
                legend: { display: false },
                title: { display: true, text: 'Circuit Parameters' }
            }
        }
    });
}

function updateChart(V, I, R) {
    if (viChart) {
        viChart.data.datasets[0].data = [V, I, R];
        viChart.update();
    }
}

// --- Experiment Flow Control ---

function updateInstruction() {
    const step = experimentSteps[currentStep];
    currentInstruction.textContent = step.instruction;

    // Enable/disable navigation buttons
    prevStepBtn.disabled = currentStep === 0;
    nextStepBtn.disabled = false; // Always enable next for now, validation will handle progression

    // Execute action for the current step
    step.action();

    // Check if experiment is complete to disable next button
    if (currentStep === experimentSteps.length - 1) {
        nextStepBtn.disabled = true;
    }
}

function goToNextStep() {
    // Basic validation: check if required tools for the current step are present
    const required = experimentSteps[currentStep].requiredTools;
    const presentTools = Object.keys(droppedTools);

    const allRequiredPresent = required.every(tool => presentTools.includes(tool));

    if (currentStep === 0 && !allRequiredPresent) {
        showNotification("Please drag all required tools (Battery, Resistor, Ammeter) to the workspace before proceeding!", "error");
        return;
    }

    if (currentStep === 1 && !presentTools.includes('voltmeter')) {
        showNotification("Please drag the Voltmeter to the workspace to connect it across the resistor.", "error");
        return;
    }

    // Specific validation for step 2: ensure voltage has been adjusted
    if (currentStep === 2 && voltage === 0) {
        showNotification("Please adjust the Voltage slider before proceeding.", "error");
        return;
    }

    if (currentStep < experimentSteps.length - 1) {
        currentStep++;
        updateInstruction();
        showNotification(`Step ${currentStep + 1}: ${experimentSteps[currentStep].instruction}`, "info");
    }
}

function goToPreviousStep() {
    if (currentStep > 0) {
        currentStep--;
        updateInstruction();
        showNotification(`Step ${currentStep + 1}: ${experimentSteps[currentStep].instruction}`, "info");
    }
}

// --- Drag and Drop Logic ---

// Keep track of the currently dragged tool
let draggedTool = null;

document.querySelectorAll('.tool-item').forEach(tool => {
    tool.addEventListener('dragstart', (e) => {
        draggedTool = e.target; // The actual DOM element being dragged
        e.dataTransfer.setData('text/plain', e.target.dataset.toolType); // Pass tool type
        e.dataTransfer.effectAllowed = 'move';
        e.target.classList.add('dragging');
    });

    tool.addEventListener('dragend', (e) => {
        e.target.classList.remove('dragging');
        draggedTool = null;
    });
});

workspace.addEventListener('dragover', (e) => {
    e.preventDefault(); // Allow drop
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
    const toolElement = draggedTool; // Use the stored reference to the actual DOM element

    if (toolElement && !droppedTools[toolType]) {
        // Check if the tool is allowed in the current step
        const allowedTools = experimentSteps[currentStep].requiredTools;
        const allInitialToolsPresent = allowedTools.every(tool => Object.keys(droppedTools).includes(tool));

        if (currentStep === 0) {
            if (!allowedTools.includes(toolType)) {
                showNotification(`You can't add a ${toolType} yet! First, drag the Battery, Resistor, and Ammeter.`, "error");
                return;
            }
        } else if (currentStep === 1) {
            if (toolType !== 'voltmeter') {
                showNotification("For this step, please drag only the Voltmeter.", "error");
                return;
            }
        } else if (currentStep > 1) {
            showNotification("No more tools needed for this experiment! Proceed with the sliders.", "warning");
            return;
        }

        // Append a clone or move the original element
        const clonedTool = toolElement.cloneNode(true);
        clonedTool.classList.remove('tool-item'); // Remove original styling
        clonedTool.classList.add('dropped-tool'); // Add new styling for dropped items
        clonedTool.draggable = false; // Make it non-draggable once dropped

        // Calculate position relative to workspace
        const workspaceRect = workspace.getBoundingClientRect();
        const offsetX = e.clientX - workspaceRect.left - (clonedTool.offsetWidth / 2);
        const offsetY = e.clientY - workspaceRect.top - (clonedTool.offsetHeight / 2);

        clonedTool.style.left = `${offsetX}px`;
        clonedTool.style.top = `${offsetY}px`;
        clonedTool.style.position = 'absolute';

        workspace.appendChild(clonedTool);
        droppedTools[toolType] = clonedTool;

        showNotification(`${toolType.charAt(0).toUpperCase() + toolType.slice(1)} added to workspace!`, "success");

        // Remove original tool from palette (optional, but makes sense)
        toolElement.style.display = 'none';

        // Check for step completion after dropping a tool
        const currentRequired = experimentSteps[currentStep].requiredTools;
        const allCurrentRequiredPresent = currentRequired.every(tool => Object.keys(droppedTools).includes(tool));

        if (allCurrentRequiredPresent && currentStep < experimentSteps.length - 1) {
            // Automatically move to the next step if all tools are dropped for current step
            goToNextStep();
        }

    } else if (toolElement && droppedTools[toolType]) {
        showNotification(`You've already added the ${toolType}.`, "warning");
    } else {
        showNotification("Invalid tool drop.", "error");
    }
});

// --- Event Listeners ---

document.addEventListener('DOMContentLoaded', () => {
    updateInstruction();
    initializeChart();
    updateExperimentValues(); // Initialize values and chart

    // Navigation buttons
    prevStepBtn.addEventListener('click', goToPreviousStep);
    nextStepBtn.addEventListener('click', goToNextStep);

    // Sliders
    voltageSlider.addEventListener('input', (e) => {
        voltage = parseFloat(e.target.value);
        updateExperimentValues();
    });

    resistanceSlider.addEventListener('input', (e) => {
        resistance = parseFloat(e.target.value);
        updateExperimentValues();
    });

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

    // Initial state for sliders (disabled until step 3)
    voltageSlider.disabled = true;
    resistanceSlider.disabled = true;

    // Placeholder button actions
    startQuizBtn.addEventListener('click', () => {
        showNotification("Starting quiz... (Feature to be implemented)", "info");
        // Logic to load and display quiz
    });

    downloadPdfBtn.addEventListener('click', () => {
        showNotification("Generating PDF... (Feature to be implemented)", "info");
        // Logic to generate and download PDF
    });
});
