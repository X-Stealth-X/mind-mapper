
let nodes = [];
let edges = [];
let nextId = 1; 

let isConnectMode = false;
let selectedNodeId = null;
let activeNodeId = null; 

const container = document.getElementById('mindmap-container');
const svg = document.getElementById('connections');
const connectModeButton = document.getElementById('connect-mode-toggle');

function saveState() {

    const mindMapData = {
        nodes: nodes,
        edges: edges,
        nextId: nextId
    };
    localStorage.setItem('mindMapData', JSON.stringify(mindMapData));
}

function renderAll() {

    document.querySelectorAll('.node').forEach(n => n.remove());
    nodes.forEach(renderNode);
    drawConnections();
}

window.saveMindMap = function() {

    const mindMapData = { nodes: nodes, edges: edges, nextId: nextId, version: 2.0 };
    const jsonString = JSON.stringify(mindMapData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mindmap_polymath.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
}

window.loadMindMap = function(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const loadedData = JSON.parse(e.target.result);
            if (Array.isArray(loadedData.nodes) && Array.isArray(loadedData.edges)) {
                nodes = loadedData.nodes;
                edges = loadedData.edges;
                nextId = loadedData.nextId || nodes.length + edges.length + 1;

                renderAll();
                saveState();
                console.log('Mind Map loaded successfully!');
            } else {
                alert('Error: Loaded JSON file is missing nodes or edges arrays.');
            }
        } catch (error) {
            console.error('Error parsing JSON:', error);
            alert('Error: Could not read or parse the JSON file.');
        }
    };
    reader.readAsText(file);
}



window.addNode = function() {
    const newNode = {
        id: `node-${nextId++}`,
        position: { x: container.scrollLeft + 50, y: container.scrollTop + 50 },
        dimensions: { width: 250, height: 150 },
        data: {
            heading: 'New Node ' + (nextId - 1),
            paragraph: 'Start typing your detailed thoughts here...',
            imageURL: ''
        }
    };
    nodes.push(newNode);
    renderNode(newNode);
    saveState();
}

window.deleteNode = function(nodeId, event) {
    event.stopPropagation();
    if (confirm("Are you sure you want to delete this idea? All connections will also be removed.")) {

        nodes = nodes.filter(n => n.id !== nodeId);

        edges = edges.filter(e => e.source !== nodeId && e.target !== nodeId);
        

        if (activeNodeId === nodeId) activeNodeId = null;
        if (selectedNodeId === nodeId) selectedNodeId = null;

        document.getElementById(nodeId)?.remove();
        

        drawConnections();
        saveState();
    }
}


window.setNodeSize = function(nodeId, newWidth, newHeight) {
    const node = nodes.find(n => n.id === nodeId);
    
    if (!node) {
        console.error(`Node with ID '${nodeId}' not found.`);
        return;
    }


    node.dimensions.width = newWidth;
    node.dimensions.height = newHeight;
    

    const nodeEl = document.getElementById(nodeId);
    if (nodeEl) {
        nodeEl.style.width = `${newWidth}px`;
        nodeEl.style.height = `${newHeight}px`;
    }
    

    drawConnections(); 
    saveState();
}

window.increaseSelectedNodeSize = function() {
    if (!activeNodeId) {
        alert("Please click on a node first to select it for sizing.");
        return;
    }

    const sizeInput = document.getElementById('size-amount');
    const increaseAmount = parseInt(sizeInput.value);

    if (isNaN(increaseAmount) || increaseAmount <= 0) {
        alert("Please enter a valid positive number for the size increase.");
        return;
    }

    const node = nodes.find(n => n.id === activeNodeId);
    if (node) {
        var newWidth = node.dimensions.width
        var newHeight = node.dimensions.height 
        newWidth-=newWidth
        newHeight-=newHeight
        newWidth = increaseAmount;
        newHeight=increaseAmount;
        setNodeSize(activeNodeId, newWidth, newHeight);
    }
}




function renderNode(node) {
    let nodeEl = document.createElement('div');
    nodeEl.className = 'node';
    nodeEl.id = node.id;
    

    nodeEl.style.left = `${node.position.x}px`;
    nodeEl.style.top = `${node.position.y}px`;
    nodeEl.style.width = `${node.dimensions.width}px`;
    nodeEl.style.height = `${node.dimensions.height}px`;
    

    if (node.id === activeNodeId) nodeEl.classList.add('active');
    if (node.id === selectedNodeId) nodeEl.classList.add('selected');

    nodeEl.innerHTML = `
        <h3 class="content-editable" contenteditable="true" data-field="heading">${node.data.heading}</h3>
        <p class="content-editable" contenteditable="true" data-field="paragraph">${node.data.paragraph}</p>
        <div class="delete-node-btn">X</div> 
    `;
    container.appendChild(nodeEl);
    

    nodeEl.querySelector('.delete-node-btn').addEventListener('click', (e) => {
        e.stopPropagation(); 
        deleteNode(node.id, e);
    });

    nodeEl.querySelectorAll('.content-editable').forEach(el => {
        el.addEventListener('input', (e) => {
            node.data[e.target.getAttribute('data-field')] = e.target.innerHTML;
            saveState();
        });
    });


    setupDragging(nodeEl, node);
    
    // Setup Resizing
    setupResizing(nodeEl, node);
}


function setupDragging(nodeEl, nodeData) {
    let isDragging = false;
    let isMoved = false;
    let startX, startY;
    let offsetX, offsetY;

    nodeEl.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return; 

        if (e.target.closest('.content-editable') || e.target.closest('.delete-node-btn')) {
            return; 
        }

        isDragging = true;
        isMoved = false;
        

        startX = e.clientX;
        startY = e.clientY;
        
        offsetX = e.clientX - nodeData.position.x;
        offsetY = e.clientY - nodeData.position.y;
        
        nodeEl.style.cursor = 'grabbing';
        e.preventDefault(); 
        e.stopPropagation(); 
    });

    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        

        if (Math.abs(e.clientX - startX) > 5 || Math.abs(e.clientY - startY) > 5) {
            isMoved = true;
        }

        if (isMoved) {
            let newX = e.clientX - offsetX;
            let newY = e.clientY - offsetY;


            newX = Math.max(0, newX); 
            newY = Math.max(0, newY);

            nodeData.position.x = newX;
            nodeData.position.y = newY;
            
            nodeEl.style.left = `${newX}px`;
            nodeEl.style.top = `${newY}px`;
            
            drawConnections(); 
        }
    });

    document.addEventListener('mouseup', () => {
        if (!isDragging) return;

        isDragging = false;
        nodeEl.style.cursor = 'grab';
        

        if (!isMoved) {
            handleNodeSelection(nodeData.id);
        } else {

            saveState();
        }
    });
}


function setupResizing(nodeEl, node) {
    const resizeObserver = new ResizeObserver(entries => {
        for (let entry of entries) {

            if (node.dimensions.width !== entry.contentRect.width || 
                node.dimensions.height !== entry.contentRect.height) {
                

                node.dimensions.width = entry.contentRect.width;
                node.dimensions.height = entry.contentRect.height;
                
                drawConnections(); 
                saveState();
            }
        }
    });
    resizeObserver.observe(nodeEl);
}




window.toggleConnectMode = function() {
    isConnectMode = !isConnectMode;
    connectModeButton.classList.toggle('active', isConnectMode);
    connectModeButton.textContent = ` Connect Mode: ${isConnectMode ? 'ON' : 'OFF'}`;
    

    if (!isConnectMode) {
        clearConnectionSelection();
    }
}


function handleNodeSelection(nodeId) {

    if (isConnectMode) {
        if (!selectedNodeId) {

            selectedNodeId = nodeId;
            document.getElementById(nodeId).classList.add('selected');
        } else if (selectedNodeId === nodeId) {

            clearConnectionSelection();
        } else {

            connectNodes(selectedNodeId, nodeId);
            clearConnectionSelection();
        }
        
    } else {

        if (activeNodeId && document.getElementById(activeNodeId)) {
            document.getElementById(activeNodeId).classList.remove('active');
        }
        

        activeNodeId = nodeId;
        document.getElementById(activeNodeId).classList.add('active');
    }
}

function clearConnectionSelection() {
    if (selectedNodeId) {
        document.getElementById(selectedNodeId)?.classList.remove('selected');
        selectedNodeId = null;
    }
}

function connectNodes(sourceId, targetId) {
    if (sourceId === targetId) return;
    

    const isDuplicate = edges.some(e => 
        (e.source === sourceId && e.target === targetId)
    );
    if (isDuplicate) {
        console.warn("Connection already exists.");
        return;
    }

    edges.push({
        id: `edge-${nextId++}`,
        source: sourceId,
        target: targetId 
    });
    saveState();
    drawConnections();
}

window.disconnectNodes = function(edgeId) {
    if (confirm("Do you want to disconnect this idea link?")) {
        edges = edges.filter(edge => edge.id !== edgeId);
        saveState();
        drawConnections();
    }
}




function getCenter(nodeId) {
    const el = document.getElementById(nodeId);
    if (!el) return { x: 0, y: 0 };
    

    const x = parseFloat(el.style.left) + (parseFloat(el.style.width) / 2);
    const y = parseFloat(el.style.top) + (parseFloat(el.style.height) / 2);
    
    return { x, y };
}

function drawConnections() {
    svg.innerHTML = ''; 

    edges.forEach(edge => {
        const sourceCenter = getCenter(edge.source);
        const targetCenter = getCenter(edge.target);
        

        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.classList.add('edge-group');
        g.dataset.edgeId = edge.id;
        

        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', sourceCenter.x);
        line.setAttribute('y1', sourceCenter.y);
        line.setAttribute('x2', targetCenter.x);
        line.setAttribute('y2', targetCenter.y);
        line.setAttribute('class', 'connection-line');
        

        const hitbox = line.cloneNode(true);
        hitbox.setAttribute('class', 'connection-hitbox');
        
        g.appendChild(hitbox);
        g.appendChild(line);
        svg.appendChild(g);


        g.addEventListener('click', (e) => {
            e.stopPropagation(); 
            disconnectNodes(edge.id);
        });
    });
}



function init() {
    const savedData = localStorage.getItem('mindMapData');
    if (savedData) {
        try {
            const data = JSON.parse(savedData);
            nodes = data.nodes || [];
            edges = data.edges || [];
            nextId = data.nextId || 1;
            renderAll();

            if (nodes.length > 0) handleNodeSelection(nodes[0].id);
            return;
        } catch (e) {
            console.error('Could not load data from localStorage:', e);
        }
    }

    addNode();
    addNode();
    if (nodes.length >= 2) {
        connectNodes(nodes[0].id, nodes[1].id);
        handleNodeSelection(nodes[0].id);
    }
    window.addEventListener('scroll', drawConnections);
    window.addEventListener('resize', drawConnections);
}

init();
