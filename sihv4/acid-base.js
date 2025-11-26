// State management for the experiment
let currentStep = 0;
let droppedTools = {}; // Stores tool type and its DOM element
let workspaceSolution = null; // 'acid', 'base', 'neutral'
let phValue = 7.0;
let liquidColor = '#f0f0f0'; // Default neutral color
let observationLog = [];
let currentContainer = null; // Reference to the currently active liquid container (beaker or test tube)

// DOM Elements
const workspace = document.getElementById('workspace');
const currentInstruction = document.getElementById('current-instruction');
const prevStepBtn = document.getElementById('prev-step');
const nextStepBtn = document.getElementById('next-step');
const phValueSpan = document.getElementById('ph-value');
const liquidColorOutputSpan = document.getElementById('liquid-color-output');
const logList = document.getElementById('log-list');
const beakerDisplay = document.getElementById('beaker-display');
const testTubeDisplay = document.getElementById('test-tube-display');
const startQuizBtn = document.getElementById('start-quiz-btn');
const downloadPdfBtn = document.getElementById('download-pdf-btn');
const collapsibleHeaders = document.querySelectorAll('.collapsible-header');

// Experiment Steps Definition
const experimentSteps = [
    {
        instruction: "Welcome! Drag a Beaker or a Test Tube to the workspace.",
        requiredTools: ['beaker', 'test-tube'], // Either or, logic will handle which is dropped
        action: () => {
            // Reset state for new experiment run
            resetExperiment();
        }
    },
    {
        instruction: "Now, drag either the 'Acid' or 'Base' bottle to the selected container (Beaker/Test Tube) to pour a solution.",
        requiredTools: ['acid', 'base'], // Logic will check one is dropped onto container
        action: () => {
            if (currentContainer) {
                currentContainer.classList.remove('hidden');
                showNotification("Ready to add solution!", "info");
            }
        }
    },
    {
        instruction: "Great! Now, choose an indicator (Litmus, Phenolphthalein, or Methyl Orange) and drag the 'Dropper' tool to it, then drag the 'Dropper' to the solution container to add the indicator.",
        requiredTools: ['dropper'],
        action: () => {
            showNotification("Time to add an indicator! Drag the Dropper to an indicator first.", "info");
        }
    },
    {
        instruction: "Observe the color change. You can try adding another solution (acid/base) or a different indicator to the same solution.",
        requiredTools: [],
        action: () => {
            showNotification("Observe the reaction! Try adding more or a different indicator.", "info");
        }
    },
    {
        instruction: "Experiment complete! You've observed acid-base indicator reactions. Now, try the quiz or download the summary.",
        requiredTools: [],
        action: () => {
            startQuizBtn.disabled = false;
            downloadPdfBtn.disabled = false;
            showNotification("Experiment Finished!", "success");
        }
    }
];

// Indicator properties
const indicators = {
    litmus: {
        acidColor: 'red', baseColor: 'blue', neutralColor: 'purple',
        getLiquidClass: (pH) => {
            if (pH < 7) return 'liquid-red'; // Placeholder class for red
            if (pH > 7) return 'liquid-blue'; // Placeholder class for blue
            return 'liquid-purple'; // Placeholder class for purple
        }
    },
    phenolphthalein: {
        acidColor: 'colorless', baseColor: 'magenta', neutralColor: 'pink',
        getLiquidClass: (pH) => {
            if (pH < 8.2) return 'liquid-clear'; // Placeholder for colorless
            if (pH >= 8.2 && pH <= 10) return 'liquid-pink'; // Placeholder for pink
            return 'liquid-magenta'; // Placeholder for magenta
        }
    },
    'methyl-orange': {
        acidColor: 'red', baseColor: 'yellow', neutralColor: 'orange',
        getLiquidClass: (pH) => {
            if (pH < 3.1) return 'liquid-red';
            if (pH > 4.4) return 'liquid-yellow';
            return 'liquid-orange';
        }
    }
};

let activeIndicator = null; // Tracks which indicator is selected by dropper
let activeSolutionType = null; // Tracks 'acid' or 'base' when dragged to workspace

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
    console.log("Hint: " + message);
}

function addObservation(text) {
    observationLog.push(text);
    const listItem = document.createElement('li');
    listItem.textContent = text;
    logList.prepend(listItem); // Add to top
}

function updateLiquidDisplay() {
    phValueSpan.textContent = phValue.toFixed(1);

    let colorText = "Neutral";
    let bgColor = liquidColor; // Default to current liquid color

    if (activeIndicator && workspaceSolution) {
        // Determine color based on indicator and pH
        if (phValue < 7) {
            colorText = `Acidic (${indicators[activeIndicator].acidColor})`;
            bgColor = indicators[activeIndicator].acidColor === 'colorless' ? '#f0f0f0' : indicators[activeIndicator].acidColor;
        } else if (phValue > 7) {
            colorText = `Basic (${indicators[activeIndicator].baseColor})`;
            bgColor = indicators[activeIndicator].baseColor;
        } else {
            colorText = `Neutral (${indicators[activeIndicator].neutralColor})`;
            bgColor = indicators[activeIndicator].neutralColor;
        }
    } else if (workspaceSolution) {
        // Basic color for solution if no indicator added yet
        if (workspaceSolution === 'acid') { bgColor = '#ffcccc'; colorText = 'Acidic Solution'; }
        else if (workspaceSolution === 'base') { bgColor = '#ccffcc'; colorText = 'Basic Solution'; }
        else { bgColor = '#f0f0f0'; colorText = 'Neutral Solution'; }
    }

    liquidColorOutputSpan.style.backgroundColor = bgColor;
    liquidColorOutputSpan.textContent = colorText;

    if (currentContainer) {
        currentContainer.style.backgroundColor = bgColor;
    }
}

function simulatePour(toolType) {
    if (!currentContainer) {
        showNotification("Please place a Beaker or Test Tube first!", "error");
        return;
    }

    // Pouring a solution (Acid or Base)
    if (toolType === 'acid' || toolType === 'base') {
        if (workspaceSolution) {
            showNotification("A solution is already in the container. To change, clear the workspace.", "warning");
            return;
        }
        workspaceSolution = toolType;
        phValue = (toolType === 'acid') ? 2.0 + Math.random() * 3 : 9.0 + Math.random() * 3; // Random pH for acid/base
        liquidColor = (toolType === 'acid') ? '#ffcccc' : '#ccffcc';
        addObservation(`Poured ${toolType.charAt(0).toUpperCase() + toolType.slice(1)} solution. Initial pH: ${phValue.toFixed(1)}`);
        updateLiquidDisplay();
        showNotification(`${toolType.charAt(0).toUpperCase() + toolType.slice(1)} solution added.`, "success");

        // Advance step if this is the first solution added
        if (currentStep === 1) {
            goToNextStep();
        }

    } else if (Object.keys(indicators).includes(toolType)) {
        // Adding an indicator (this logic runs when dropper is used with an indicator)
        if (!workspaceSolution) {
            showNotification("Please add an Acid or Base solution to the container first!", "error");
            return;
        }
        activeIndicator = toolType;
        addObservation(`Added ${toolType.charAt(0).toUpperCase() + toolType.slice(1)} indicator.`);
        updateLiquidDisplay();
        showNotification(`${toolType.charAt(0).toUpperCase() + toolType.slice(1)} indicator added. Observe color change.`, "info");

        // Advance step if this is the first indicator added
        if (currentStep === 2) {
            goToNextStep();
        }
    } else if (toolType === 'dropper') {
        // This is handled by a temporary activeIndicator state
        showNotification("Drag the dropper to an indicator first, then to the solution container.", "error");
    }
}

function resetExperiment() {
    currentStep = 0;
    droppedTools = {};
    workspaceSolution = null;
    phValue = 7.0;
    liquidColor = '#f0f0f0';
    observationLog = [];
    activeIndicator = null;
    currentContainer = null;

    // Clear workspace and hide liquid displays
    workspace.innerHTML = '<p class="drag-hint">Drag tools here to perform the experiment</p>';
    beakerDisplay.classList.add('hidden');
    testTubeDisplay.classList.add('hidden');
    beakerDisplay.style.backgroundColor = '#f0f0f0';
    testTubeDisplay.style.backgroundColor = '#f0f0f0';

    logList.innerHTML = ''; // Clear observations
    phValueSpan.textContent = '7.0';
    liquidColorOutputSpan.style.backgroundColor = '#f0f0f0';
    liquidColorOutputSpan.textContent = 'Neutral';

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
    // Basic validation: check if required conditions for the current step are met

    if (currentStep === 0) {
        // Requires either beaker or test tube to be dropped
        if (!droppedTools['beaker'] && !droppedTools['test-tube']) {
            showNotification("Please drag a Beaker or a Test Tube to the workspace before proceeding!", "error");
            return;
        }
    }
    if (currentStep === 1) {
        // Requires acid or base to be poured
        if (!workspaceSolution) {
            showNotification("Please pour an Acid or Base solution into the container first!", "error");
            return;
        }
    }
    if (currentStep === 2) {
        // Requires an indicator to be added
        if (!activeIndicator) {
            showNotification("Please add an indicator using the dropper before proceeding!", "error");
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
        draggedTool = e.target; // The actual DOM element being dragged
        e.dataTransfer.setData('text/plain', e.target.dataset.toolType); // Pass tool type
        e.dataTransfer.effectAllowed = 'move';
        e.target.classList.add('dragging');

        // Special handling for dropper: if dragged, it becomes the active indicator for next drop
        if (e.target.dataset.toolType === 'dropper') {
            activeIndicator = null; // Reset for next selection
        } else if (Object.keys(indicators).includes(e.target.dataset.toolType)) {
            // If an indicator is dragged directly, consider it for dropper use
            activeIndicator = e.target.dataset.toolType;
            showNotification(`Dropper is now loaded with ${activeIndicator.charAt(0).toUpperCase() + activeIndicator.slice(1)}. Drag dropper to solution.`, "info");
        }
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
    const toolElement = draggedTool; // Use the stored reference to the actual DOM element

    if (!toolElement) return; // Should not happen if dragstart correctly sets draggedTool

    // Logic for dropping Beaker or Test Tube
    if (toolType === 'beaker' || toolType === 'test-tube') {
        if (droppedTools['beaker'] || droppedTools['test-tube']) {
            showNotification("You can only have one container in the workspace at a time.", "warning");
            return;
        }
        if (currentStep !== 0) {
            showNotification("You can only add a container at the beginning of the experiment.", "error");
            return;
        }

        const containerElement = (toolType === 'beaker') ? beakerDisplay : testTubeDisplay;
        containerElement.classList.remove('hidden');
        containerElement.style.left = `${e.clientX - workspace.getBoundingClientRect().left - (containerElement.offsetWidth / 2)}px`;
        containerElement.style.top = `${e.clientY - workspace.getBoundingClientRect().top - (containerElement.offsetHeight / 2)}px`;

        currentContainer = containerElement;
        droppedTools[toolType] = containerElement; // Store the actual display element

        showNotification(`${toolType.charAt(0).toUpperCase() + toolType.slice(1)} added to workspace!`, "success");
        addObservation(`Placed a ${toolType} in the workspace.`);

        toolElement.style.display = 'none'; // Hide original tool
        goToNextStep();

    } else if (toolType === 'acid' || toolType === 'base') {
        // Logic for pouring acid/base into the active container
        if (currentContainer && (currentContainer === beakerDisplay || currentContainer === testTubeDisplay)) {
            if (currentStep !== 1) {
                showNotification("Please follow the instructions. It's not the right step to add a solution.", "error");
                return;
            }
            simulatePour(toolType);
            toolElement.style.display = 'none'; // Solution bottles disappear after use (conceptually)
        } else {
            showNotification("Drag the solution to the Beaker or Test Tube!", "error");
        }
    } else if (toolType === 'dropper') {
        // Dropper is dropped into workspace, but it needs an indicator first.
        showNotification("Drag the Dropper over an indicator first to pick it up, then drop it into the solution.", "warning");
    } else if (Object.keys(indicators).includes(toolType)) {
        // An indicator is dropped directly (without dropper)
        showNotification("Please use the Dropper tool to add indicators to the solution.", "error");
    }
});

// Event listener for dropping a dropper + indicator onto a liquid container
workspace.addEventListener('mouseup', (e) => {
    // This is a workaround for complex drag-and-drop interaction (dropper + indicator -> liquid)
    // In a more advanced system, visual connections would be made.
    if (draggedTool && draggedTool.dataset.toolType === 'dropper' && activeIndicator && currentContainer) {
        const workspaceRect = workspace.getBoundingClientRect();
        const containerRect = currentContainer.getBoundingClientRect();

        // Check if dropper was 'dropped' near the liquid container
        const dropX = e.clientX;
        const dropY = e.clientY;

        if (dropX > containerRect.left && dropX < containerRect.right &&
            dropY > containerRect.top && dropY < containerRect.bottom) {
            if (currentStep !== 2 && currentStep !== 3) {
                showNotification("Please follow the instructions. It's not the right step to add an indicator.", "error");
                return;
            }
            simulatePour(activeIndicator);
            activeIndicator = null; // Reset active indicator after use
        } else {
            showNotification("Drop the dropper onto the solution container.", "error");
        }
    }
});

// --- Event Listeners ---

document.addEventListener('DOMContentLoaded', () => {
    updateInstruction();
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
