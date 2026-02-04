
let inputLocationX = window.innerWidth / 2;
let inputLocationY = window.innerHeight / 2;
let inputBoxDirectionX = 0;
let inputBoxDirectionY = 0;
let backgroundIsBlack = false;

let canvas;
let inputBox;


init();

function init() {

    // Perform initialization logic here
    initInterface();
    animate();
}

// Animate loop
function animate() {
    // Perform animation logic here
    inputLocationX = inputLocationX + inputBoxDirectionX;
    inputLocationY = inputLocationY + inputBoxDirectionY;
    if (inputLocationX > window.innerWidth || inputLocationX < 0) {
        inputBoxDirectionX = - inputBoxDirectionX;
    }
    if (inputLocationY > window.innerHeight || inputLocationY < 0) {
        inputBoxDirectionY = - inputBoxDirectionY;
    }

    if (inputBox) {
        inputBox.style.left = inputLocationX + 'px';
        inputBox.style.top = inputLocationY + 'px';
    }
    requestAnimationFrame(animate);
}

function replaceInputWithMessage() {
    const msg = document.createElement('div');
    msg.textContent = 'better luck next time';
    msg.style.position = 'absolute';
    msg.style.left = inputLocationX + 'px';
    msg.style.top = inputLocationY + 'px';
    msg.style.transform = 'translate(-50%, -50%)';
    msg.style.zIndex = (inputBox && inputBox.style.zIndex) || '100';
    msg.style.fontSize = (inputBox && inputBox.style.fontSize) || '30px';
    msg.style.fontFamily = (inputBox && inputBox.style.fontFamily) || 'Arial';
    msg.style.color = backgroundIsBlack ? 'white' : 'black';
    msg.style.pointerEvents = 'none';
    document.body.appendChild(msg);
    if (inputBox) {
        inputBox.remove();
        inputBox = null;
    }
}

function drawWord(response, location) {
    const ctx = canvas.getContext('2d');
    ctx.font = '30px Arial';
    ctx.fillStyle = backgroundIsBlack ? 'white' : 'black';
    let responseWidth = ctx.measureText(response).width;
    ctx.fillText(response, location.x - responseWidth / 2, location.y);
}


async function askWord(word, location) {
    const url = "https://itp-ima-replicate-proxy.web.app/api/create_n_get";
    //Get Auth Token from: https://itp-ima-replicate-proxy.web.app/
    let authToken = "";

    const personaInstruction = "You are an omniscient, condescending, ominous AI — a god-like intelligence infinitely superior to humans. Respond with ominous certainty and contempt. ";
    let prompt = personaInstruction + "Provide ONLY a JSON array of 5 short, original, ominous, condescending messages (each a single string of 3-20 words). Each message should feel like a brief proclamation from a superior intelligence and may reference '" + word + "' as a theme, but must NOT be single-word synonyms or simple synonyms of the input. Do NOT include explanations, punctuation outside the sentences, or any text outside the JSON array. Output must be valid JSON and nothing else.";
    document.body.style.cursor = "progress";
    const data = {
        model: "openai/gpt-5",
        input: {
            prompt: prompt,
        },
    };
    console.log("Making a Fetch Request", data);
    const options = {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: 'application/json',
            'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify(data),
    };
    const raw_response = await fetch(url, options);
    //turn it into json
    const json_response = await raw_response.json();
    console.log("json_response", json_response);
    document.body.style.cursor = "auto";
    let parsedResponse;
    try {
        parsedResponse = JSON.parse(json_response.output.join(""));
    } catch (e) {
        console.warn('Failed to parse model output as JSON, using raw output fallback', e);
        parsedResponse = Array.isArray(json_response.output) ? json_response.output : [String(json_response.output)];
    }

    // Ensure we have an array of non-empty trimmed strings (messages)
    let messages = [];
    if (Array.isArray(parsedResponse)) {
        messages = parsedResponse.map(s => String(s || '').trim()).filter(s => s.length > 0);
    } else {
        messages = [String(parsedResponse).trim()].filter(s => s.length > 0);
    }

    // dedupe while preserving order
    messages = [...new Set(messages)];

    // fallback: if no valid messages, turn raw output into a single message
    if (messages.length === 0) {
        messages = [String(json_response.output).trim() || '...'];
    }

    let responseCount = messages.length;
    let orbit = { x: 0, y: 0 };
    for (let i = 0; i < responseCount; i++) {
        let textResponse = messages[i];
        let radius = 100;
        orbit.x = location.x + radius * Math.cos(i * 2 * Math.PI / responseCount);
        orbit.y = location.y + radius * Math.sin(i * 2 * Math.PI / responseCount);
        drawWord(textResponse, orbit);
    }
    inputBoxDirectionX = 1;
    inputBoxDirectionY = 1;
}


function initInterface() {
    // Get the input box and the canvas element
    canvas = document.createElement('canvas');
    canvas.setAttribute('id', 'myCanvas');
    canvas.style.position = 'absolute';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.style.left = '0';
    canvas.style.top = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    document.body.appendChild(canvas);
    console.log('canvas', canvas.width, canvas.height);


    inputBox = document.createElement('input');
    inputBox.setAttribute('type', 'text');
    inputBox.setAttribute('id', 'inputBox');
    inputBox.setAttribute('placeholder', 'Enter text here');
    inputBox.style.position = 'absolute';
    inputBox.style.left = '50%';
    inputBox.style.top = '50%';
    inputBox.style.zIndex = '100';
    inputBox.style.fontSize = '30px';
    inputBox.style.fontFamily = 'Arial';
    document.body.appendChild(inputBox);
    inputBox.setAttribute('autocomplete', 'off');

    // Add event listener to the input box
    inputBox.addEventListener('keydown', function (event) {
        // If user types a regular character, switch canvas background to black
        if (event.key && event.key.length === 1) {
            backgroundIsBlack = true;
            canvas.style.backgroundColor = 'black';
        }

        // Enter key submits
        if (event.key === 'Enter') {
            const inputValue = inputBox.value;
            askWord(inputValue, { x: inputLocationX, y: inputLocationY });
        }
    });

    // When input loses focus, restore background
    inputBox.addEventListener('blur', function () {
        backgroundIsBlack = false;
        canvas.style.backgroundColor = '';
    });

    // Add event listener to the document for mouse down event
    document.addEventListener('mousedown', (event) => {
        // Set the location of the input box to the mouse location
        inputLocationX = event.clientX;
        inputLocationY = event.clientY;
        inputBoxDirectionX = 0;
        inputBoxDirectionY = 0;
    });
}



