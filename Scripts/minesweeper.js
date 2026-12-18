//javascript for minesweeper

const colors  = ["RGB(70,0,255)","RGB(0,131,7)","RGB(255,0,0)","RGB(29,0,127)","RGB(136,0,0)","RGB(0,132,131)","RGB(0,0,0)","RGB(128,128,128)"]
const tileColor = "rgb(187,189,189)"
const emptyTileColor = "rgb(150,150,150)"
let height = 20
let width = 30

if (window.matchMedia('(max-width: 1200px)').matches) {
    height = 25
    width = 22
}
const board = []
let numberOfBombs = undefined;
let firstClick = true;
let gameInProgress = false
let placeFlags = false
let difficulty
let difficultyColors
let selectedDifficulty
let undiscovered
let solver = null
let aiMove = false
let awaitingPick = false
let randomClick = false
let randomProb = 0
let debugMode = false
let debugButtonEl = null
var bombsLeft
var clickFlagsButton
var solverLoader
var fullScreenButton
var closeBtn
var activeButton
let body
let div



function fullScreen(event){
    var modal = document.getElementById('modal');
    modal.style.display = 'flex';
    var modalContent = document.getElementById('modal-content');
    modalContent.innerHTML = ""
    modalContent.appendChild(div)
    fullScreenButton.hidden = true
    closeBtn.hidden = false
}

function toggleFlags(event){
    if(solver){
        return
    }
    placeFlags = !placeFlags
    if(placeFlags){
        event.target.style.backgroundImage = "URL('Images/flagSelected.png')"
        // event.target.style.border = "2px solid RGB(255,0,0)"
        
        
    }else{
        event.target.style.backgroundImage = "URL('Images/flag.jpeg')"
    }
}

function closeButton(event){
    closeBtn.hidden = true
    fullScreenButton.hidden = false
    body.appendChild(div)
}


function createMenuButton(id, className, value, linkedFunction){
    var button = document.createElement("button");
    var text = document.createTextNode(id);

    button.appendChild(text)
    button.className = className
    button.style.height = boxWidth + "px";
    button.style.minHeight = boxWidth + "px ";
    button.style.backgroundImage = "none"
    button.id = id
    button.value = value
    button.addEventListener("click",linkedFunction);
    
    return button
}


function createBoard(){
    body = document.getElementById("minesweeperHolder");
    div = document.createElement("div");
    div.id = "mineSweeperContainer";
    body.innerHTML = '';
    body.appendChild(div);

    var easyButton = createMenuButton("Easy", "difficulty", 20, makebombs)
    var mediumButton = createMenuButton("Medium", "difficulty", 50, makebombs)
    var hardButton = createMenuButton("Hard", "difficulty", 80, makebombs)
    var expertButton = createMenuButton("Expert", "difficulty", 120, makebombs)
    var solveButton = createMenuButton("Solve", "solver", "solve", startSolver)
    solveButton.title = "Full solve: the AI plays to the end and guesses when it has to"
    var debugButton = createMenuButton("Debug", "solver", "debug", startDebugSolver)
    debugButton.title = "Debug: the AI stops at each guess and shows the odds for you to pick"
    debugButtonEl = debugButton
    clickFlagsButton = createMenuButton("","toggleFlag", 0, toggleFlags)
    clickFlagsButton.style.backgroundSize = boxWidth+ "px " + boxWidth + "px"
    clickFlagsButton.style.backgroundImage = "URL('Images/flag.jpeg')"
    clickFlagsButton.style.width = boxWidth + "px ";
    clickFlagsButton.style.minWidth = boxWidth + "px ";

    fullScreenButton = createMenuButton("","fullScreenButton", 0, fullScreen)
    fullScreenButton.style.backgroundImage = "URL('Images/expand.png')"
    fullScreenButton.style.width = boxWidth + "px ";
    fullScreenButton.style.minWidth = boxWidth + "px ";


    closeBtn = createMenuButton("X","fullScreenButton close", 0, closeButton)
    closeBtn.style.width = boxWidth + "px ";
    closeBtn.style.minWidth = boxWidth + "px ";

    // <button class="fullscreen-button">
  
    closeBtn.hidden = true


    
    solveButton.style.lineHeight = boxWidth + "px"

    solverLoader =  document.createElement("div");
    solverLoader.style.height = boxWidth/3 + "px ";
    solverLoader.style.lineHeight = boxWidth/3 + "px ";
    solverLoader.style.width = boxWidth/3 + "px ";
    
    solverLoader.className = "loader"
    solveButton.appendChild(solverLoader);
    solverLoader.style.visibility = "hidden";
    
    var rightDiv =  document.createElement("div");
    rightDiv.className = "right "

    var centerDiv =  document.createElement("div");
    centerDiv.className = "center "

    bombsLeft = document.createElement("div");
    bombsLeft.disabled = true;
    bombsLeft.className = "mineCounter"
    bombsLeft.style.height = boxWidth + "px ";
    
    
    difficulty = {
       "Easy": easyButton,
       "Medium":mediumButton,
       "Hard":hardButton,
       "Expert": expertButton
    };

    difficultyColors = {
        "Easy": colors[0],
        "Medium":colors[1],
        "Hard":colors[2],
        "Expert": colors[5]
     };

    

    var table =  document.createElement("table");
    table.setAttribute("class","mineSweeperTable");
    div.appendChild(table)

    

    var headerRow = table.insertRow();
    var menu = [easyButton,mediumButton,hardButton,expertButton, bombsLeft, debugButton, solveButton]
    
    // keep the menu out of the last header cell: at some widths it has one tile column, and a button there widens that column
    var start = Math.max(0, Math.min(Math.floor((Math.floor(width/3) - 4) / 2), Math.ceil(width/3) - 1 - menu.length))
    console.log(start)
    var j = 0
    for (j; j < width;) {
        var cell = headerRow.insertCell();
        cell.colSpan = 3; // span all x columns
        // cell.innerText = "Column " + (j + 1);
        if(j >= start * 3 && (j/3 - start) < menu.length){
            cell.appendChild(menu[j/3 - start])
        }
        cell.classList.add("mineSweeperCell");
        j += 3
        if(j >= width){
            cell.appendChild(closeBtn)
            cell.appendChild(fullScreenButton)
            cell.appendChild(clickFlagsButton)
        }
    }
    
    selectedDifficulty = easyButton.id

    for(let i = 0; i < height; i++){
        board[i] = [];
        var row = table.insertRow();  
        for(let j = 0; j < width; j++){
            var cell = row.insertCell();
            var btn = document.createElement("button");
            cell.setAttribute("class", "mineSweeperCell")
            btn.setAttribute("class","mineSweeperButton");
            
            board[i][j] = {
                type: "empty",
                x: (i * boxWidth),
                y: (j * boxWidth),
                flagged: false,
                bombsTouching: null,
                button: btn,
                lastClicked: false,
                knownEmpty: false,
                
            };
            
            cell.style.height = boxWidth + "px ";
            cell.style.width = boxWidth + "px ";
            btn.style.height = boxWidth + "px ";
            btn.style.width = boxWidth + "px ";
            btn.style.minHeight = boxWidth + "px ";
            btn.style.minWidth = boxWidth + "px ";
            
            cell.appendChild(btn);
            btn.id = j;
            btn.value =i;
            btn.addEventListener("click",clicked, MouseEvent);
            btn.addEventListener("contextmenu",clicked, MouseEvent);
            
        }
    }

    makebombs()
}  



function makebombs(event){

    let bombNumber;
    firstClick = true
    gameInProgress = true

    
    if(event == undefined){
        if(numberOfBombs == undefined){
            bombNumber = 20;
            difficulty["Easy"].style.textDecoration = "underline " 
            difficulty["Easy"].style.textDecorationColor = colors[0]
        }else{
            bombNumber = numberOfBombs;
        }
    }else{
        clearSolver() // a difficulty button ends a running solver; the solver's own first click also calls makebombs
        bombNumber = parseInt(event.target.value);
        selectedDifficulty = event.target.id
        for (var key in difficulty) {
            difficulty[key].style.textDecoration = "underline"
            difficulty[key].style.textDecorationColor = "rgb(189, 189,189)"
        }
    }
    difficulty[selectedDifficulty].style.textDecoration = "underline "
    difficulty[selectedDifficulty].style.textDecorationColor = difficultyColors[selectedDifficulty]

    numberOfBombs = bombNumber;
    undiscovered = bombNumber;
    bombsLeft.innerHTML = undiscovered
    
    resetMineSweeper();
    drawMinesweeper();
}

function drawMinesweeper(){
   
    for(let i = 0; i < height; i++){
        for(let j = 0; j < width; j++){

            let button = board[i][j].button;

            if(board[i][j].flagged == true){
                button.style.backgroundImage = "none"
                button.style.backgroundSize = boxWidth+ "px " + boxWidth + "px"
                button.style.backgroundImage = "URL('Images/flag.jpeg')"
            }

            if(board[i][j].type == "cleared"){
                button.style.background = emptyTileColor
                // button.disabled = true;
            }

            let bombCount = board[i][j].bombsTouching;
            let color
            if(bombCount == 0){
                board[i][j].bombsTouching = 0;
            }else{
                color = colors[bombCount-1];
            }
            
            if(isTouchingBomb(i,j)){
                button.style.color = color
                button.style.backgroundColor = tileColor
                button.innerHTML = bombCount;
            }

            if(board[i][j].lastClicked){
                board[i][j].lastClicked = false
            }
        };
    }
    if(gameInProgress){
        checkWin();
    }
}


function resetMineSweeper(){

    if(placeFlags){
        clickFlagsButton.click()
    }
    for(let i = 0; i < height; i++){
        for(let j = 0; j < width; j++){
            let button = board[i][j].button;
            board[i][j].type = "empty";
            button.style.backgroundImage = "none";
            button.innerHTML= "";
            button.style.border = "none";
            button.style.backgroundColor = tileColor
            button.disabled = false;
            bombCount = undefined;
            board[i][j].flagged = false;
            board[i][j].bombsTouching = null;
            board[i][j].knownEmpty = false
        }
    }
}

function clearSolver(){
    clearInterval(solver)
    solver = null
    solverLoader.style.visibility = "hidden";
}


function alertWithMessage(message, type){
    alertModal.style.display = 'flex';
    alertMessage.innerHTML = message

    alertMessage.classList.remove('alert-pass')
    alertMessage.classList.remove('alert-error')
    
    if(type != undefined){
        if(type){
            alertMessage.classList.add('alert-pass')
            return
        }
        alertMessage.classList.add('alert-error')
    }
}

function checkWin(){

    let flags = 0;
    let flaggedBombs = 0;
    for(let i = 0; i < height; i++){
        for(let j = 0; j < width; j++){
            if(board[i][j].flagged){
                flags++;
                if(board[i][j].type == "bomb"){
                    flaggedBombs++;
                }
            }
        }
    }
    if(flags == numberOfBombs && flaggedBombs == numberOfBombs){
        gameInProgress = false
        clearSolver()
        alertWithMessage("Congratulations: You win", true);
        showBombs();
        return;
    }

    for(let i = 0; i < height; i++){
        for(let j = 0; j < width; j++){
            if(board[i][j].type != "bomb" && board[i][j].type != "cleared"){
                return;
            }
        }
    }
    gameInProgress = false
    clearSolver()
    alertWithMessage("Congratulations: You win", true);
    showBombs();

}

function loose(){
    clearSolver()
    endGuessPause()
    let message 
    if(randomClick){
        message = "Oops, the AI hit a mine! Based on the current tiles available, the AI had a " + (randomProb * 100).toFixed(2) + "% chance of hitting bomb."
    }else if(aiMove){
        message = "Oops, the AI hit a mine on a move it thought was safe."
    }else{
        message = "Oops, you hit a mine! Better luck next time."  
    }
    alertWithMessage(message, false)
    randomClick = false
    showBombs();
    gameInProgress = false
    
}

function showBombs(){
    for(let i = 0; i < height; i++){
        for(let j = 0; j < width; j++){
            board[i][j].button.style.backgroundImage = "none";
            board[i][j].flagged = false;
            
            if(board[i][j].type == "bomb" && !board[i][j].flagged){
                let button = board[i][j].button;
                button.style.backgroundImage = "URL('Images/bomb.png')"
                button.style.backgroundSize = boxWidth+ "px " + boxWidth + "px"
            }
        }
    }
}

function flagButton(i,j){

    if(board[i][j].type == "cleared"){
        return
    }

    if(board[i][j].flagged){
        undiscovered++
        board[i][j].flagged = false;
        board[i][j].button.style.backgroundImage = "";
    } else{
        board[i][j].flagged = true;
        undiscovered--;
    }
    bombsLeft.innerHTML = undiscovered
    drawMinesweeper()
}

function select(i,j){
    
    if(board[i][j].type == "empty"){
        board[i][j].type = "cleared";
        board[i][j].bombsTouching = checkBeside(i,j);      
    }else if(board[i][j].type == "bomb"){
        board[i][j].button.style.border = "2px solid RGB(255,0,0)";
        loose();
    }
}

function clicked(MouseEvent){

    MouseEvent.preventDefault()

    let x;
    let y;
    if(MouseEvent.target.tagName == "DIV"){
        let button = MouseEvent.target.parentElement;
        y = parseInt(button.id);
        x = parseInt(button.value);
        var newtext = document.createTextNode("");
        button.replaceChild(newtext,event.target);
    }else{
     y = parseInt(MouseEvent.target.id);
     x = parseInt(MouseEvent.target.value);
    }
    const resumeAfterPick = awaitingPick && MouseEvent.button != 2 && !placeFlags && isUnclickedTile(x,y)
    if(resumeAfterPick) endGuessPause()
    if(MouseEvent.button == 2 || placeFlags){
        if(gameInProgress && !firstClick && solver == null){
            flagButton(x,y);
        }
    }else{
        
        if(gameInProgress || firstClick){
            if(firstClick){
                board[x][y].type = "cleared";
                first(x,y);
                board[x][y].bombsTouching = checkBeside(x,y);
                firstClick = false;

            }else{
                board[x][y].lastClicked = true
                board[x][y].flagged = false;
                select(x,y);
            }
        }
       
    }
    drawMinesweeper();
    if(resumeAfterPick && gameInProgress) runSolver()
}

function clear(i,j){
    board[i][j].type = "cleared";
    return true
}

function clearAndClick(i,j){
    board[i][j].type = "empty"
    select(i,j)
    return true   
}

function first(a,b){

    makebombs(undefined);
    actOnNeighbours(0, a, b, 0, clear, false)

    for(let i = 0; i < numberOfBombs; i++){
        let rowNumber = Math.floor((Math.random() * height));
        let collomNumber = Math.floor((Math.random() * width));
        if(board[rowNumber][collomNumber].type == "bomb" || board[rowNumber][collomNumber].type == "cleared"){
            i--;  
        }else{
            board[rowNumber][collomNumber].type = "bomb";
        }
    }

    clearAndClick(a,b)
    actOnNeighbours(0, a, b, 0, clearAndClick, false)
    drawMinesweeper();
    bombsLeft.innerHTML = undiscovered
}


function checkBeside(i,j){   
    let count = 0;
    for(let x = -1; x < 2; x++){
        for(let y = -1; y < 2; y++){
            if(x != 0 || y != 0 ){
                let xValue = i+x;
                let yValue = j+y;
                if(xValue >= 0 && xValue < height && yValue >= 0 && yValue < width){
                    if(board[xValue][yValue].type == "bomb" ){
                     count++;   
                    }
                }
            }
        }
    }
    if(count == 0){
        actOnNeighbours(0, i, j, 0, select, false)
    }
   
    return count;
}


function actOnNeighbours(radius, i,j,bombsRemaining, action, returnOnFirst){

    actionTaken = false

    for(let x = -1 - radius; x < 2 + radius; x++){
        for(let y = -1 - radius ; y < 2 + radius; y++){
            if(x != 0 || y != 0 ){
                let xValue = i+x;
                let yValue = j+y;
                if(xValue >= 0 && xValue < height && yValue >= 0 && yValue < width){
                    actionTaken = action(xValue, yValue,bombsRemaining, i, j)
                    if(returnOnFirst && actionTaken){
                        return true
                    }
                }
            }
        }
    }

    return actionTaken
}


function flagUndiscovered(xValue, yValue, bombsRemaining, i, j){
    if(isUnclickedTile(xValue,yValue)){
        flagButton(xValue,yValue);
        return true                        
    }
    return false
}

function clickUndiscovered(xValue, yValue, bombsRemaining, i, j){
    if(isUnclickedTile(xValue,yValue)){
        board[xValue][yValue].button.click()
        return true
    }
    return false
}


function startSolver(){ // full solve: guesses for itself
    debugMode = false
    runSolver()
}

function startDebugSolver(){ // debug: stops at each guess so the player can pick the tile
    debugMode = true
    runSolver()
}

function runSolver(){
    endGuessPause()
    if(placeFlags){
        clickFlagsButton.click()
    }
    clearSolver()
    solverLoader.style.visibility = "visible";
    solver = setInterval(solveTick, 10);
}


function solve(){

    if(firstClick){
        var i = Math.floor(Math.random() * 10);
        var j = Math.floor(Math.random() * 10);
        board[i][j].button.click()
    }

    let solution = true
    if(gameInProgress ){
        
        solution = false
        findButton:
        for(let i = 0; i < height; i++){
            for(let j = 0; j < width; j++){

                if(board[i][j].bombsTouching == null || board[i][j].bombsTouching == 0){ // only check square that have a number
                    continue;
                }

                var bombTiles = board[i][j].bombsTouching;
                var undiscoveredTiles = 0

                for(let x = -1; x < 2; x++){
                    for(let y = -1; y < 2; y++){
                        if(x != 0 || y != 0 ){
                            let xValue = i+x;
                            let yValue = j+y;
                            if(xValue >= 0 && xValue < height && yValue >= 0 && yValue < width){
                                if(isUnclickedTile(xValue,yValue)){
                                    undiscoveredTiles++; // the number of tiles around that have an unknown stes
                                }

                                if(board[xValue][yValue].flagged){
                                    bombTiles--; // the number of tiles around which are flagged (bombs)
                                }
                            }
                        }
                    }
                }

                if(bombTiles == undiscoveredTiles){ // the remaining tiles are all bombs
                    solution = actOnNeighbours(0,i,j,bombTiles,flagUndiscovered, true)
                    if(solution){
                        break findButton
                    }
                }

                if((bombTiles == 0 && undiscoveredTiles > 0)){ // the reamining tiles are safe
                    solution = actOnNeighbours(0,i,j,bombTiles,clickUndiscovered, true)
                    if(solution){
                        break findButton
                    }
                }

                if(undiscoveredTiles > 0 && bombTiles == 1){
                    solution = actOnNeighbours(0,i,j,bombTiles,solveNeighbourLimit, true)
                    if(solution){
                        break findButton
                    }
                }

            }
        }
    }
    if(!solution) solution = solveSubsets()
    if(!solution) bruteForce()
}

function solveTick(){ // marks clicks made by the solver, so a mine it hits is reported as its own
    aiMove = true
    try{
        solve()
    }finally{
        aiMove = false
    }
}

function isTouching(i1, j1, i2, j2){
    return (Math.max(Math.abs(i1 - i2), Math.abs(j1 - j2)) == 1)
}

function solveNeighbourLimit(a,b,bombsRemaining, i, j){ // a neighbouring tile may need a shared tiles, making non shared tiles safe

    let radius = 1
    let shared = 0
    let notShared = 0
    let bombs = board[a][b].bombsTouching

    if(!(bombs > 0)){
        return false
    }

    for(let x = (-1 - radius); x < (2 + radius); x++){
        for(let y = (-1 - radius); y < (2 + radius); y++){
            
            let xValue = i+x;
            let yValue = j+y;
            if(xValue >= 0 && xValue < height && yValue >= 0 && yValue < width){

                if(isUnclickedTile(xValue,yValue)){
                    if(isTouching(xValue, yValue, a, b) && isTouching(xValue, yValue, i, j)){
                        shared += 1
                    }else if (isTouching(xValue, yValue, a, b) && !isTouching(xValue, yValue, i, j)){
                        notShared += 1
                    }
                }else if(board[xValue][yValue].flagged){
                    if(isTouching(xValue, yValue, a, b)){
                        bombs--
                    }
                }
            }
        }
    }

    if((notShared < bombs && shared > 0) ){
        for(let x = -1; x < 2; x++){
            for(let y = -1; y < 2; y++){
                let xValue = i+x;
                let yValue = j+y;
                if(xValue >= 0 && xValue < height && yValue >= 0 && yValue < width){
                    if(isTouching(xValue, yValue, a, b)){
                        continue
                    }
                    if(isUnclickedTile(xValue,yValue)){
                        board[xValue][yValue].button.click()
                        return true
                    }
                }
            }
        }
    }

    return false
}

function isTouchingBomb(i,j){
    if(board[i][j].bombsTouching != 0 && board[i][j].bombsTouching != null){
        return true
    }
    return false
}

function isUnclickedTile(i,j){
    return (board[i][j].bombsTouching == null && (!board[i][j].flagged) && board[i][j].type != "cleared")
}



const ENUMERATION_BUDGET = 1000000 // search nodes per move; past this the AI guesses at random

function frontierConstraints(){ // one entry per revealed number that still touches unknown tiles
    const constraints = []
    for(let i = 0; i < height; i++){
        for(let j = 0; j < width; j++){
            if(!isTouchingBomb(i,j)) continue
            let mines = board[i][j].bombsTouching
            const cells = []
            for(let x = -1; x < 2; x++){
                for(let y = -1; y < 2; y++){
                    const a = i + x
                    const b = j + y
                    if((x == 0 && y == 0) || a < 0 || a >= height || b < 0 || b >= width) continue
                    if(board[a][b].flagged){
                        mines--
                    }else if(isUnclickedTile(a,b)){
                        cells.push(a * width + b)
                    }
                }
            }
            if(cells.length > 0) constraints.push({cells, set: new Set(cells), mines})
        }
    }
    return constraints
}

function solveSubsets(){ // subset rule: if A's unknowns all touch B, B's extra unknowns hold (B - A) mines
    const constraints = frontierConstraints()
    for(const a of constraints){
        for(const b of constraints){
            if(b.cells.length <= a.cells.length || !a.cells.every(id => b.set.has(id))) continue
            const extra = b.cells.filter(id => !a.set.has(id))
            const need = b.mines - a.mines
            if(need == 0 || need == extra.length){
                const i = Math.floor(extra[0] / width)
                const j = extra[0] % width
                if(need == 0){
                    board[i][j].button.click()
                }else{
                    flagButton(i, j)
                }
                return true
            }
        }
    }
    return false
}

function components(constraints){ // groups of unknown tiles linked through a shared number
    const parent = new Map()
    const find = id => (parent.get(id) === id ? id : find(parent.get(id)))
    for(const c of constraints){
        for(const id of c.cells) if(!parent.has(id)) parent.set(id, id)
        for(const id of c.cells) parent.set(find(id), find(c.cells[0]))
    }
    const groups = new Map()
    for(const id of parent.keys()){
        const root = find(id)
        if(!groups.has(root)) groups.set(root, {cells: [], cons: []})
        groups.get(root).cells.push(id)
    }
    for(const c of constraints) groups.get(find(c.cells[0])).cons.push(c)
    return [...groups.values()]
}

function countConfigurations(comp, budget){ // N[f]: arrangements with f mines; T[k][f]: those where cell k is a mine
    const cells = comp.cells.sort((a, b) => a - b)
    const index = new Map(cells.map((id, k) => [id, k]))
    const n = cells.length
    const need = []
    const left = []
    const mined = []
    const cellCons = cells.map(() => [])
    comp.cons.forEach((c, ci) => {
        need.push(c.mines)
        left.push(c.cells.length)
        mined.push(0)
        for(const id of c.cells) cellCons[index.get(id)].push(ci)
    })
    const val = new Uint8Array(n)
    const N = new Float64Array(n + 1)
    const T = cells.map(() => new Float64Array(n + 1))
    let aborted = false

    const search = (k, f) => {
        if(aborted) return
        if(--budget.left < 0){
            aborted = true
            return
        }
        if(k == n){
            N[f]++
            for(let t = 0; t < n; t++) if(val[t]) T[t][f]++
            return
        }
        for(const v of [1, 0]){
            for(const ci of cellCons[k]){
                left[ci]--
                mined[ci] += v
            }
            let ok = true
            for(const ci of cellCons[k]){
                if(mined[ci] > need[ci] || mined[ci] + left[ci] < need[ci]) ok = false
            }
            if(ok){
                val[k] = v
                search(k + 1, f + v)
            }
            for(const ci of cellCons[k]){
                left[ci]++
                mined[ci] -= v
            }
        }
    }
    search(0, 0)
    return aborted ? null : {cells, N, T}
}

function normalise(m){ // scale so the largest count is 1; the same scale cancels in every ratio
    const s = Math.max(...m.N)
    if(!(s > 0)) return false
    m.N = m.N.map(x => x / s)
    m.T = m.T.map(t => t.map(x => x / s))
    return true
}

function polyMul(a, b){
    const out = new Float64Array(a.length + b.length - 1)
    for(let i = 0; i < a.length; i++){
        if(a[i] == 0) continue
        for(let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j]
    }
    return out
}

function tileAt(id){
    return board[Math.floor(id / width)][id % width]
}

function askForGuess(odds){ // no proof left
    let best = null
    for(const [id, p] of odds){
        if(best === null || p < odds.get(best)) best = id
    }
    if(!debugMode){
        guessAt(best, odds.get(best))
        return
    }
    clearSolver()
    awaitingPick = true
    for(const [id, p] of odds){
        const button = tileAt(id).button
        const label = p < 0.001 ? "<0.1%" : (p * 100).toFixed(1) + "%"
        button.innerHTML = label
        button.style.fontSize = "8px"
        button.title = label + " chance of a mine"
        if(id === best) button.style.outline = "2px solid red"
    }
    debugButtonEl.textContent = "Pick a tile"
}

function guessAt(id, p){ // full solve's guess with no proof behind it; a loss message shows its odds
    randomClick = true
    randomProb = p
    tileAt(id).button.click()
    randomClick = false
}

function endGuessPause(){ // removes the odds labels; runs before the player's pick is processed
    if(!awaitingPick) return
    awaitingPick = false
    for(let i = 0; i < height; i++){
        for(let j = 0; j < width; j++){
            if(board[i][j].bombsTouching == null && board[i][j].type != "cleared"){
                const button = board[i][j].button
                button.innerHTML = ""
                button.title = ""
                button.style.outline = ""
                button.style.fontSize = ""
            }
        }
    }
    debugButtonEl.textContent = "Debug"
}

function bruteForce(){
    if(!gameInProgress) return

    const constraints = frontierConstraints()
    const frontier = new Set(constraints.flatMap(c => c.cells))
    const unknown = []
    const interior = []
    for(let i = 0; i < height; i++){
        for(let j = 0; j < width; j++){
            if(isUnclickedTile(i,j)){
                const id = i * width + j
                unknown.push(id)
                if(!frontier.has(id)) interior.push(id)
            }
        }
    }
    if(unknown.length == 0) return

    const density = undiscovered / unknown.length
    const guessRandomly = () => {
        console.log("Search too large for an exact answer, asking the player")
        askForGuess(new Map(unknown.map(id => [id, density])))
    }

    const budget = {left: ENUMERATION_BUDGET}
    const models = []
    for(const comp of components(constraints)){
        const m = countConfigurations(comp, budget)
        if(!m || !normalise(m)){
            guessRandomly()
            return
        }
        models.push(m)
    }

    // Weight each arrangement by the ways the other mines can fill the interior tiles.
    const mineLeft = undiscovered
    const I = interior.length
    const logFact = [0]
    for(let n = 1; n <= unknown.length; n++) logFact[n] = logFact[n - 1] + Math.log(n)
    const weight = F => {
        const k = mineLeft - F
        return (k < 0 || k > I) ? 0 : Math.exp(logFact[I] - logFact[k] - logFact[I - k])
    }

    let all = Float64Array.of(1)
    for(const m of models) all = polyMul(all, m.N)
    let Z = 0
    let expectedInFrontier = 0
    for(let F = 0; F < all.length; F++){
        const w = all[F] * weight(F)
        Z += w
        expectedInFrontier += w * F
    }
    if(!(Z > 0) || !isFinite(Z)){
        guessRandomly()
        return
    }

    const prob = new Map()
    models.forEach((m, c) => {
        let others = Float64Array.of(1)
        models.forEach((o, d) => {
            if(d !== c) others = polyMul(others, o.N)
        })
        m.cells.forEach((id, k) => {
            const conv = polyMul(m.T[k], others)
            let mass = 0
            for(let F = 0; F < conv.length; F++) mass += conv[F] * weight(F)
            prob.set(id, mass / Z)
        })
    })
    const interiorProb = I > 0 ? (mineLeft - expectedInFrontier / Z) / I : 1

    let safe = null
    let mine = null
    for(const [id, p] of prob){
        if(p < 1e-9){
            safe = id
            break
        }
        if(p > 1 - 1e-9 && mine === null) mine = id
    }

    if(safe !== null){
        tileAt(safe).button.click()
        return
    }
    if(mine !== null){
        flagButton(Math.floor(mine / width), mine % width)
        return
    }
    const odds = new Map()
    for(const id of unknown) odds.set(id, frontier.has(id) ? prob.get(id) : interiorProb)
    askForGuess(odds)
}

createBoard();



