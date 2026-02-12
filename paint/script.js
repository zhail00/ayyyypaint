const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let drawing = false;
let tool = "pencil";
let startX, startY;

let color = document.getElementById("colorPicker");
let size = document.getElementById("brushSize");

/* ================= HISTORIAL ================= */

let history = [];
let redoStack = [];
const MAX_HISTORY = 30;

function saveState() {
    if (history.length >= MAX_HISTORY) {
        history.shift();
    }
    history.push(canvas.toDataURL());
    redoStack = [];
}

function undo() {
    if (history.length === 0) return;

    redoStack.push(canvas.toDataURL());
    const lastState = history.pop();
    restoreState(lastState);
}

function redo() {
    if (redoStack.length === 0) return;

    history.push(canvas.toDataURL());
    const nextState = redoStack.pop();
    restoreState(nextState);
}

function restoreState(dataURL) {
    const img = new Image();
    img.src = dataURL;
    img.onload = function () {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
    };
}

/* ============================================ */

function setTool(selectedTool) {
    tool = selectedTool;
        document.querySelectorAll(".tool").forEach(btn => {
        btn.classList.remove("active");
    });

    event.target.classList.add("active");
}

canvas.addEventListener("mousedown", e => {
    saveState();
    drawing = true;
    startX = e.offsetX;
    startY = e.offsetY;

    if (tool === "fill") {
        floodFill(startX, startY, color.value);
        drawing = false;
    }
});

canvas.addEventListener("mousemove", e => {
    if (!drawing) return;

    const x = e.offsetX;
    const y = e.offsetY;

    ctx.lineWidth = size.value;
    ctx.strokeStyle = color.value;
    ctx.fillStyle = color.value;

    if (tool === "pencil") {
        ctx.lineTo(x, y);
        ctx.stroke();
    }

    if (tool === "eraser") {
        ctx.clearRect(x, y, size.value, size.value);
    }

    if (tool === "spray") {
        for (let i = 0; i < 15; i++) {
            let offsetX = (Math.random() - 0.5) * size.value * 2;
            let offsetY = (Math.random() - 0.5) * size.value * 2;
            ctx.fillRect(x + offsetX, y + offsetY, 1, 1);
        }
    }
});

canvas.addEventListener("mouseup", e => {
    drawing = false;

    const x = e.offsetX;
    const y = e.offsetY;

    ctx.lineWidth = size.value;
    ctx.strokeStyle = color.value;

    if (tool === "rectangle") {
        ctx.strokeRect(startX, startY, x - startX, y - startY);
    }

    if (tool === "circle") {
        const radius = Math.sqrt(
            Math.pow(x - startX, 2) + Math.pow(y - startY, 2)
        );
        ctx.beginPath();
        ctx.arc(startX, startY, radius, 0, 2 * Math.PI);
        ctx.stroke();
    }

    ctx.beginPath();
});

function clearCanvas() {
    saveState();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function saveCanvas() {
    const dataURL = canvas.toDataURL("image/jpeg");

    const newWindow = window.open();
    newWindow.document.write('<img src="' + dataURL + '"/>');

    addToGallery(dataURL);
}

function addToGallery(dataURL) {
    const gallery = document.getElementById("gallery");

    const container = document.createElement("div");
    container.classList.add("art-item");

    const img = document.createElement("img");
    img.src = dataURL;

    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "Ponle nombre";

    container.appendChild(img);
    container.appendChild(input);
    gallery.appendChild(container);
}

/* ----------- CUBO DE PINTURA ----------- */

function floodFill(x, y, fillColor) {
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;

    const targetColor = getColorAtPixel(data, x, y);
    const fill = hexToRgb(fillColor);

    const stack = [[x, y]];

    while (stack.length) {
        const [cx, cy] = stack.pop();
        const index = (cy * canvas.width + cx) * 4;

        if (matchColor(data, index, targetColor)) {
            setColor(data, index, fill);

            stack.push([cx + 1, cy]);
            stack.push([cx - 1, cy]);
            stack.push([cx, cy + 1]);
            stack.push([cx, cy - 1]);
        }
    }

    ctx.putImageData(imgData, 0, 0);
}

function getColorAtPixel(data, x, y) {
    const index = (y * canvas.width + x) * 4;
    return [data[index], data[index+1], data[index+2]];
}

function matchColor(data, index, color) {
    return (
        data[index] === color[0] &&
        data[index+1] === color[1] &&
        data[index+2] === color[2]
    );
}

function setColor(data, index, color) {
    data[index] = color[0];
    data[index+1] = color[1];
    data[index+2] = color[2];
    data[index+3] = 255;
}

function hexToRgb(hex) {
    const bigint = parseInt(hex.slice(1), 16);
    return [
        (bigint >> 16) & 255,
        (bigint >> 8) & 255,
        bigint & 255
    ];
}
