// State management for the experiment
let currentStep = 0;
let droppedTools = {}; // Stores tool type and its DOM element
let objectPosition = -50; // u (cm)
let lensPosition = 0; // Position of the lens
let screenPosition = 50; // v (cm)
let focalLength = 20; // Default focal length of the convex lens (cm)

// DOM Elements
const workspace = document.getElementById('workspace');
const currentInstruction = document.getElementById('current-instruction');
const prevStepBtn = document.getElementById('prev-step');
const nextStepBtn = document.getElementById('next-step');
const objectPositionSlider = document.getElementById('object-position-slider');
const lensPositionSlider = document.getElementById('lens-position-slider');
const screenPositionSlider = document.getElementById('screen-position-slider');
const objectPositionValueSpan = document.getElementById('object-position-value');
const lensPositionValueSpan = document.getElementById('lens-position-value');
const screenPositionValueSpan = document.getElementById('screen-position-value');
const imageDistanceOutput = document.getElementById('image-distance-output');
const magnificationOutput = document.getElementById('magnification-output');
const focalLengthOutput = document.getElementById('focal-length-output');
const logList = document.getElementById('log-list');
const canvas = document.getElementById('ray-diagram-canvas');
const ctx = canvas.getContext('2d');
const startQuizBtn = document.getElementById('start-quiz-btn');
const downloadPdfBtn = document.getElementById('download-pdf-btn');
const collapsibleHeaders = document.querySelectorAll('.collapsible-header');

// Experiment Steps Definition
const experimentSteps = [
    {
        instruction: "Welcome! Drag the Convex Lens, Object, and Screen to the optics bench (workspace).",
        requiredTools: ['lens', 'object', 'screen'],
        action: () => {
            resetExperiment();
        }
    },
    {
        instruction: "Adjust the Object Position and Lens Position sliders. Try to form a sharp image on the Screen by adjusting its position.",
        requiredTools: [],
        action: () => {
            objectPositionSlider.disabled = false;
            lensPositionSlider.disabled = false;
            screenPositionSlider.disabled = false;
            showHint("Move the object and lens, then find the image on the screen!");
        }
    },
    {
        instruction: "Once a sharp image is formed, record the positions. Then, calculate the focal length using the lens formula. Repeat for different object positions.",
        requiredTools: [],
        action: () => {
            showNotification("Record your observations!", "info");
        }
    },
    {
        instruction: "Experiment complete! You've studied image formation and focal length. Try the quiz or download the summary.",
        requiredTools: [],
        action: () => {
            objectPositionSlider.disabled = true;
            lensPositionSlider.disabled = true;
            screenPositionSlider.disabled = true;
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

function showHint(message) {
    console.log("Hint: " + message);
}

function addObservation(text) {
    const listItem = document.createElement('li');
    listItem.textContent = text;
    logList.prepend(listItem); // Add to top
}

// Optics calculations
function calculateOptics() {
    // Ensure elements are placed before calculating
    if (!droppedTools['object'] || !droppedTools['lens'] || !droppedTools['screen']) {
        imageDistanceOutput.textContent = '--';
        magnificationOutput.textContent = '--';
        focalLengthOutput.textContent = '--';
        return;
    }

    // Object distance (u) relative to lens. Object is on the left (negative).
    // Lens is at 0, object at -50, so u = -50.
    const u = objectPosition - lensPosition;

    // Using Lens Formula: 1/v - 1/u = 1/f
    // For a real image formed by a convex lens, v is positive.
    // Here, we assume a virtual image will not be displayed on screen
    // If the image is to be formed on the screen, v should be equal to screen position - lens position
    const vExpected = screenPosition - lensPosition;

    // Calculate image distance (v) using lens formula for a real image
    let vCalculated;
    if (u !== 0 && focalLength !== 0) {
        // 1/v = 1/f + 1/u
        vCalculated = 1 / ((1 / focalLength) + (1 / u));
    } else {
        vCalculated = 0; // No image if object at focus or lens has no focal length
    }

    let magnification = 0;
    if (u !== 0) {
        magnification = vCalculated / u; // M = v/u (with sign convention)
    }

    imageDistanceOutput.textContent = vCalculated.toFixed(2);
    magnificationOutput.textContent = magnification.toFixed(2);
    focalLengthOutput.textContent = focalLength.toFixed(2); // Display fixed focal length for now

    // Provide feedback if screen is at the correct image position
    const tolerance = 2; // cm
    if (Math.abs(vExpected - vCalculated) < tolerance && vCalculated > 0) {
        showNotification("Sharp image formed on screen!", "success");
        addObservation(`Sharp image formed. u = ${u.toFixed(1)} cm, v = ${vCalculated.toFixed(1)} cm.`);
    }

    drawRayDiagram(u, vCalculated, focalLength);
}

// --- Ray Diagram Drawing (Simplified) ---
function drawRayDiagram(u, v, f) {
    canvas.width = workspace.clientWidth;
    canvas.height = workspace.clientHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!droppedTools['object'] || !droppedTools['lens'] || !droppedTools['screen']) {
        canvas.classList.add('hidden');
        return;
    }
    canvas.classList.remove('hidden');

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    // Scale factor: Convert cm to pixels. Assume 10cm = 100px (1cm = 10px)
    const scale = 5; // Pixels per cm

    const objectPx = (objectPosition - lensPosition) * scale + centerX; // Object pos relative to lens, then to canvas center
    const lensPx = centerX; // Lens is at the center of our coordinate system for drawing
    const screenPx = (screenPosition - lensPosition) * scale + centerX; // Screen pos relative to lens
    const fPx = focalLength * scale;

    // Draw optical axis
    ctx.beginPath();
    ctx.moveTo(0, centerY);
    ctx.lineTo(canvas.width, centerY);
    ctx.strokeStyle = '#aaa';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Draw Lens (as a thin line for simplicity)
    ctx.beginPath();
    ctx.moveTo(lensPx, centerY - 30);
    ctx.lineTo(lensPx, centerY + 30);
    ctx.strokeStyle = '#42a5f5';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Draw Principal Foci (F and 2F)
    ctx.fillStyle = '#ff6347'; // Red for foci
    ctx.font = '10px Arial';

    ctx.beginPath(); // F1
    ctx.arc(lensPx - fPx, centerY, 3, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillText('F', lensPx - fPx - 10, centerY - 10);

    ctx.beginPath(); // 2F1
    ctx.arc(lensPx - (2 * fPx), centerY, 3, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillText('2F', lensPx - (2 * fPx) - 15, centerY - 10);

    ctx.beginPath(); // F2
    ctx.arc(lensPx + fPx, centerY, 3, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillText('F', lensPx + fPx + 5, centerY - 10);

    ctx.beginPath(); // 2F2
    ctx.arc(lensPx + (2 * fPx), centerY, 3, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillText('2F', lensPx + (2 * fPx) + 5, centerY - 10);

    // Draw Object (simple arrow for now)
    const objectHeight = 30;
    ctx.strokeStyle = '#ef5350'; // Red
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(objectPx, centerY);
    ctx.lineTo(objectPx, centerY - objectHeight);
    ctx.lineTo(objectPx - 5, centerY - objectHeight + 10);
    ctx.moveTo(objectPx, centerY - objectHeight);
    ctx.lineTo(objectPx + 5, centerY - objectHeight + 10);
    ctx.stroke();
    ctx.fillText('Object', objectPx - 15, centerY + 20);

    // Draw Rays (simplified for convex lens forming real, inverted image)
    ctx.strokeStyle = '#2196f3'; // Blue rays
    ctx.lineWidth = 1.5;

    if (u < -focalLength && v > 0) { // Condition for real, inverted image
        const imagePx = (v) * scale + lensPx;
        const imageHeight = magnification * objectHeight; // Magnification is negative for inverted

        // Ray 1: Parallel to principal axis, passes through F2 after refraction
        ctx.beginPath();
        ctx.moveTo(objectPx, centerY - objectHeight);
        ctx.lineTo(lensPx, centerY - objectHeight);
        ctx.lineTo(lensPx + fPx, centerY + imageHeight);
        ctx.stroke();

        // Ray 2: Passes through optical center, goes undeviated
        ctx.beginPath();
        ctx.moveTo(objectPx, centerY - objectHeight);
        ctx.lineTo(lensPx, centerY);
        ctx.lineTo(imagePx, centerY - imageHeight);
        ctx.stroke();

        // Ray 3: Passes through F1, becomes parallel after refraction
        // This one is a bit trickier, let's simplify or skip for now if too complex to calculate precisely
        // For simplicity, we'll only draw two primary rays.

        // Draw Image (simplified arrow for now)
        ctx.strokeStyle = '#4CAF50'; // Green for image
        ctx.beginPath();
        ctx.moveTo(imagePx, centerY);
        ctx.lineTo(imagePx, centerY - imageHeight);
        ctx.lineTo(imagePx - 5, centerY - imageHeight - 10);
        ctx.moveTo(imagePx, centerY - imageHeight);
        ctx.lineTo(imagePx + 5, centerY - imageHeight - 10);
        ctx.stroke();
        ctx.fillText('Image', imagePx - 15, centerY + 20);
    }
}

function resetExperiment() {
    currentStep = 0;
    droppedTools = {};
    objectPosition = -50;
    lensPosition = 0;
    screenPosition = 50;

    objectPositionSlider.value = objectPosition;
    lensPositionSlider.value = lensPosition;
    screenPositionSlider.value = screenPosition;

    objectPositionValueSpan.textContent = objectPosition;
    lensPositionValueSpan.textContent = lensPosition;
    screenPositionValueSpan.textContent = screenPosition;

    imageDistanceOutput.textContent = '--';
    magnificationOutput.textContent = '--';
    focalLengthOutput.textContent = '--';
    logList.innerHTML = '';

    // Hide optical elements in workspace
    document.getElementById('optics-object').classList.add('hidden');
    document.getElementById('optics-lens').classList.add('hidden');
    document.getElementById('optics-screen').classList.add('hidden');
    canvas.classList.add('hidden');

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
    // Basic validation for step 0: all required tools must be dropped
    if (currentStep === 0) {
        const required = experimentSteps[currentStep].requiredTools;
        const presentTools = Object.keys(droppedTools);
        const allRequiredPresent = required.every(tool => presentTools.includes(tool));
        if (!allRequiredPresent) {
            showNotification("Please drag all required tools (Convex Lens, Object, Screen) to the workspace before proceeding!", "error");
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

    // Prevent dropping if tool already exists or if it's not the first step
    if (droppedTools[toolType]) {
        showNotification(`The ${toolType} is already in the workspace.`, "warning");
        return;
    }
    if (currentStep !== 0) {
        showNotification("Tools can only be placed at the beginning of the experiment setup.", "error");
        return;
    }

    let targetElement;
    switch (toolType) {
        case 'object': targetElement = document.getElementById('optics-object'); break;
        case 'lens': targetElement = document.getElementById('optics-lens'); break;
        case 'screen': targetElement = document.getElementById('optics-screen'); break;
        default: showNotification("Invalid tool.", "error"); return;
    }

    targetElement.classList.remove('hidden');
    // Initial positioning on drop (can be refined later for precise placement)
    const workspaceRect = workspace.getBoundingClientRect();
    const x = e.clientX - workspaceRect.left;
    const y = e.clientY - workspaceRect.top;

    // For elements on an optics bench, we primarily care about their horizontal position
    // We'll set a fixed vertical position for visual alignment
    targetElement.style.left = `${x - targetElement.offsetWidth / 2}px`;
    // targetElement.style.bottom = `20px`; // Fixed vertical alignment

    droppedTools[toolType] = targetElement; // Store the actual display element

    showNotification(`${toolType.charAt(0).toUpperCase() + toolType.slice(1)} added to workspace!`, "success");
    addObservation(`Placed a ${toolType} on the optics bench.`);

    toolElement.style.display = 'none'; // Hide original tool from palette

    // Check for step completion
    const required = experimentSteps[currentStep].requiredTools;
    const presentTools = Object.keys(droppedTools);
    const allRequiredPresent = required.every(tool => presentTools.includes(tool));

    if (allRequiredPresent) {
        goToNextStep();
    }
});

// --- Event Listeners ---

document.addEventListener('DOMContentLoaded', () => {
    resetExperiment(); // Ensure a clean state on load

    // Navigation buttons
    prevStepBtn.addEventListener('click', goToPreviousStep);
    nextStepBtn.addEventListener('click', goToNextStep);

    // Sliders
    objectPositionSlider.addEventListener('input', (e) => {
        objectPosition = parseFloat(e.target.value);
        objectPositionValueSpan.textContent = objectPosition;
        if (droppedTools['object']) {
            droppedTools['object'].style.left = `${(objectPosition - (lensPosition - (workspace.clientWidth / 2 / 5))) * 5}px`; // Adjust object position based on slider
        }
        calculateOptics();
    });

    lensPositionSlider.addEventListener('input', (e) => {
        lensPosition = parseFloat(e.target.value);
        lensPositionValueSpan.textContent = lensPosition;
        if (droppedTools['lens']) {
            // Center the lens element on its position relative to the workspace center
            droppedTools['lens'].style.left = `${(lensPosition - (workspace.clientWidth / 2 / 5)) * 5}px`;
        }
        calculateOptics();
    });

    screenPositionSlider.addEventListener('input', (e) => {
        screenPosition = parseFloat(e.target.value);
        screenPositionValueSpan.textContent = screenPosition;
        if (droppedTools['screen']) {
            droppedTools['screen'].style.left = `${(screenPosition - (lensPosition - (workspace.clientWidth / 2 / 5))) * 5}px`;
        }
        calculateOptics();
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

    // Placeholder button actions
    startQuizBtn.addEventListener('click', () => {
        showNotification("Starting quiz... (Feature to be implemented)", "info");
    });

    downloadPdfBtn.addEventListener('click', () => {
        showNotification("Generating PDF... (Feature to be implemented)", "info");
    });

    // Initial setup of element positions
    const initialSetup = () => {
        const workspaceWidth = workspace.clientWidth;
        const workspaceCenterCm = workspaceWidth / 2 / 5; // Center in cm

        if (droppedTools['object']) {
            droppedTools['object'].style.left = `${(objectPosition - (lensPosition - workspaceCenterCm)) * 5}px`;
            droppedTools['object'].style.bottom = `20px`; // Fixed vertical position
        }
        if (droppedTools['lens']) {
            droppedTools['lens'].style.left = `${(lensPosition - (lensPosition - workspaceCenterCm)) * 5}px`; // Center of workspace
            droppedTools['lens'].style.bottom = `10px`;
        }
        if (droppedTools['screen']) {
            droppedTools['screen'].style.left = `${(screenPosition - (lensPosition - workspaceCenterCm)) * 5}px`;
            droppedTools['screen'].style.bottom = `0px`;
        }
        calculateOptics();
    };

    // Call initial setup once elements are potentially dropped or on window resize
    window.addEventListener('resize', initialSetup);
    // A small delay to ensure elements are rendered before initial positioning
    setTimeout(initialSetup, 100);

});
