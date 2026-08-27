// Chess Game - Complete Implementation with All Rules

class ChessGame {
    constructor() {
        this.board = this.initializeBoard();
        this.currentPlayer = 'white';
        this.selectedSquare = null;
        this.moveHistory = [];
        this.gameOver = false;
        this.enPassantTarget = null;
        this.castlingRights = {
            white: { kingside: true, queenside: true },
            black: { kingside: true, queenside: true }
        };
        
        this.pieceSymbols = {
            white: { king: '♔', queen: '♕', rook: '♖', bishop: '♗', knight: '♘', pawn: '♙' },
            black: { king: '♚', queen: '♛', rook: '♜', bishop: '♝', knight: '♞', pawn: '♟' }
        };
        
        this.renderBoard();
        this.attachEventListeners();
        this.updateUI();
    }
    
    initializeBoard() {
        const board = Array(8).fill(null).map(() => Array(8).fill(null));
        
        // Set up pawns
        for (let i = 0; i < 8; i++) {
            board[1][i] = { type: 'pawn', color: 'black' };
            board[6][i] = { type: 'pawn', color: 'white' };
        }
        
        // Set up other pieces
        const backRow = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
        for (let i = 0; i < 8; i++) {
            board[0][i] = { type: backRow[i], color: 'black' };
            board[7][i] = { type: backRow[i], color: 'white' };
        }
        
        return board;
    }
    
    renderBoard() {
        const boardElement = document.getElementById('chess-board');
        boardElement.innerHTML = '';
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const square = document.createElement('div');
                square.className = `square ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
                square.dataset.row = row;
                square.dataset.col = col;
                
                const piece = this.board[row][col];
                if (piece) {
                    const pieceElement = document.createElement('span');
                    pieceElement.className = 'piece';
                    pieceElement.textContent = this.pieceSymbols[piece.color][piece.type];
                    pieceElement.draggable = !this.gameOver && piece.color === this.currentPlayer;
                    square.appendChild(pieceElement);
                }
                
                boardElement.appendChild(square);
            }
        }
    }
    
    attachEventListeners() {
        const board = document.getElementById('chess-board');
        
        board.addEventListener('click', (e) => {
            if (this.gameOver) return;
            
            const square = e.target.closest('.square');
            if (!square) return;
            
            const row = parseInt(square.dataset.row);
            const col = parseInt(square.dataset.col);
            
            this.handleSquareClick(row, col);
        });
        
        board.addEventListener('dragstart', (e) => {
            if (this.gameOver) return;
            
            const square = e.target.closest('.square');
            if (!square) return;
            
            const row = parseInt(square.dataset.row);
            const col = parseInt(square.dataset.col);
            const piece = this.board[row][col];
            
            if (piece && piece.color === this.currentPlayer) {
                e.target.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', `${row},${col}`);
            }
        });
        
        board.addEventListener('dragend', (e) => {
            e.target.classList.remove('dragging');
        });
        
        board.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
        });
        
        board.addEventListener('drop', (e) => {
            e.preventDefault();
            
            const square = e.target.closest('.square');
            if (!square) return;
            
            const toRow = parseInt(square.dataset.row);
            const toCol = parseInt(square.dataset.col);
            const [fromRow, fromCol] = e.dataTransfer.getData('text/plain').split(',').map(Number);
            
            this.attemptMove(fromRow, fromCol, toRow, toCol);
        });
        
        document.getElementById('new-game-btn').addEventListener('click', () => {
            this.resetGame();
        });
    }
    
    handleSquareClick(row, col) {
        if (this.selectedSquare) {
            const [fromRow, fromCol] = this.selectedSquare;
            
            if (fromRow === row && fromCol === col) {
                this.clearSelection();
            } else {
                this.attemptMove(fromRow, fromCol, row, col);
            }
        } else {
            const piece = this.board[row][col];
            if (piece && piece.color === this.currentPlayer) {
                this.selectSquare(row, col);
            }
        }
    }
    
    selectSquare(row, col) {
        this.clearSelection();
        this.selectedSquare = [row, col];
        
        const squares = document.querySelectorAll('.square');
        const index = row * 8 + col;
        squares[index].classList.add('selected');
        
        const validMoves = this.getValidMoves(row, col);
        validMoves.forEach(([r, c]) => {
            const moveIndex = r * 8 + c;
            const targetPiece = this.board[r][c];
            if (targetPiece) {
                squares[moveIndex].classList.add('valid-capture');
            } else {
                squares[moveIndex].classList.add('valid-move');
            }
        });
    }
    
    clearSelection() {
        this.selectedSquare = null;
        document.querySelectorAll('.square').forEach(square => {
            square.classList.remove('selected', 'valid-move', 'valid-capture');
        });
    }
    
    attemptMove(fromRow, fromCol, toRow, toCol) {
        const piece = this.board[fromRow][fromCol];
        if (!piece || piece.color !== this.currentPlayer) {
            this.clearSelection();
            return;
        }
        
        const validMoves = this.getValidMoves(fromRow, fromCol);
        const isValidMove = validMoves.some(([r, c]) => r === toRow && c === toCol);
        
        if (isValidMove) {
            // Check for pawn promotion
            if (piece.type === 'pawn' && (toRow === 0 || toRow === 7)) {
                this.showPromotionDialog(fromRow, fromCol, toRow, toCol);
            } else {
                this.makeMove(fromRow, fromCol, toRow, toCol);
            }
        }
        
        this.clearSelection();
    }
    
    makeMove(fromRow, fromCol, toRow, toCol, promotionPiece = null) {
        const piece = this.board[fromRow][fromCol];
        const capturedPiece = this.board[toRow][toCol];
        
        // Handle en passant capture
        if (piece.type === 'pawn' && this.enPassantTarget && 
            toRow === this.enPassantTarget[0] && toCol === this.enPassantTarget[1]) {
            const captureRow = this.currentPlayer === 'white' ? toRow + 1 : toRow - 1;
            this.board[captureRow][toCol] = null;
        }
        
        // Handle castling
        if (piece.type === 'king' && Math.abs(toCol - fromCol) === 2) {
            const rookCol = toCol > fromCol ? 7 : 0;
            const newRookCol = toCol > fromCol ? toCol - 1 : toCol + 1;
            this.board[toRow][newRookCol] = this.board[fromRow][rookCol];
            this.board[fromRow][rookCol] = null;
        }
        
        // Move the piece
        this.board[toRow][toCol] = promotionPiece ? { type: promotionPiece, color: piece.color } : piece;
        this.board[fromRow][fromCol] = null;
        
        // Update en passant target
        if (piece.type === 'pawn' && Math.abs(toRow - fromRow) === 2) {
            this.enPassantTarget = [(fromRow + toRow) / 2, toCol];
        } else {
            this.enPassantTarget = null;
        }
        
        // Update castling rights
        if (piece.type === 'king') {
            this.castlingRights[this.currentPlayer].kingside = false;
            this.castlingRights[this.currentPlayer].queenside = false;
        }
        if (piece.type === 'rook') {
            if (fromCol === 0) this.castlingRights[this.currentPlayer].queenside = false;
            if (fromCol === 7) this.castlingRights[this.currentPlayer].kingside = false;
        }
        
        // Record move
        const moveNotation = this.getMoveNotation(piece, fromRow, fromCol, toRow, toCol, capturedPiece);
        this.moveHistory.push(moveNotation);
        
        // Switch player
        this.currentPlayer = this.currentPlayer === 'white' ? 'black' : 'white';
        
        // Check for game end conditions
        this.checkGameEnd();
        
        // Update display
        this.renderBoard();
        this.updateUI();
    }
    
    getValidMoves(row, col) {
        const piece = this.board[row][col];
        if (!piece) return [];
        
        let possibleMoves = [];
        
        switch (piece.type) {
            case 'pawn':
                possibleMoves = this.getPawnMoves(row, col, piece.color);
                break;
            case 'knight':
                possibleMoves = this.getKnightMoves(row, col, piece.color);
                break;
            case 'bishop':
                possibleMoves = this.getBishopMoves(row, col, piece.color);
                break;
            case 'rook':
                possibleMoves = this.getRookMoves(row, col, piece.color);
                break;
            case 'queen':
                possibleMoves = this.getQueenMoves(row, col, piece.color);
                break;
            case 'king':
                possibleMoves = this.getKingMoves(row, col, piece.color);
                break;
        }
        
        // Filter out moves that would put own king in check
        return possibleMoves.filter(([toRow, toCol]) => {
            return !this.wouldBeInCheck(row, col, toRow, toCol, piece.color);
        });
    }
    
    getPawnMoves(row, col, color) {
        const moves = [];
        const direction = color === 'white' ? -1 : 1;
        const startRow = color === 'white' ? 6 : 1;
        
        // Forward move
        if (this.isValidPosition(row + direction, col) && !this.board[row + direction][col]) {
            moves.push([row + direction, col]);
            
            // Double move from start
            if (row === startRow && !this.board[row + 2 * direction][col]) {
                moves.push([row + 2 * direction, col]);
            }
        }
        
        // Captures
        [-1, 1].forEach(dcol => {
            const newRow = row + direction;
            const newCol = col + dcol;
            if (this.isValidPosition(newRow, newCol)) {
                const target = this.board[newRow][newCol];
                if (target && target.color !== color) {
                    moves.push([newRow, newCol]);
                }
                
                // En passant
                if (this.enPassantTarget && 
                    newRow === this.enPassantTarget[0] && 
                    newCol === this.enPassantTarget[1]) {
                    moves.push([newRow, newCol]);
                }
            }
        });
        
        return moves;
    }
    
    getKnightMoves(row, col, color) {
        const moves = [];
        const offsets = [
            [-2, -1], [-2, 1], [-1, -2], [-1, 2],
            [1, -2], [1, 2], [2, -1], [2, 1]
        ];
        
        offsets.forEach(([drow, dcol]) => {
            const newRow = row + drow;
            const newCol = col + dcol;
            if (this.isValidPosition(newRow, newCol)) {
                const target = this.board[newRow][newCol];
                if (!target || target.color !== color) {
                    moves.push([newRow, newCol]);
                }
            }
        });
        
        return moves;
    }
    
    getBishopMoves(row, col, color) {
        return this.getLineMoves(row, col, color, [[-1, -1], [-1, 1], [1, -1], [1, 1]]);
    }
    
    getRookMoves(row, col, color) {
        return this.getLineMoves(row, col, color, [[-1, 0], [1, 0], [0, -1], [0, 1]]);
    }
    
    getQueenMoves(row, col, color) {
        return this.getLineMoves(row, col, color, [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1], [0, 1],
            [1, -1], [1, 0], [1, 1]
        ]);
    }
    
    getLineMoves(row, col, color, directions) {
        const moves = [];
        
        directions.forEach(([drow, dcol]) => {
            let newRow = row + drow;
            let newCol = col + dcol;
            
            while (this.isValidPosition(newRow, newCol)) {
                const target = this.board[newRow][newCol];
                if (!target) {
                    moves.push([newRow, newCol]);
                } else {
                    if (target.color !== color) {
                        moves.push([newRow, newCol]);
                    }
                    break;
                }
                newRow += drow;
                newCol += dcol;
            }
        });
        
        return moves;
    }
    
    getKingMoves(row, col, color) {
        const moves = [];
        const offsets = [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1], [0, 1],
            [1, -1], [1, 0], [1, 1]
        ];
        
        offsets.forEach(([drow, dcol]) => {
            const newRow = row + drow;
            const newCol = col + dcol;
            if (this.isValidPosition(newRow, newCol)) {
                const target = this.board[newRow][newCol];
                if (!target || target.color !== color) {
                    moves.push([newRow, newCol]);
                }
            }
        });
        
        // Castling
        if (!this.isInCheck(color)) {
            const castleRow = color === 'white' ? 7 : 0;
            
            // Kingside castling
            if (this.castlingRights[color].kingside &&
                !this.board[castleRow][5] && !this.board[castleRow][6] &&
                !this.wouldBeInCheck(row, col, castleRow, 5, color) &&
                !this.wouldBeInCheck(row, col, castleRow, 6, color)) {
                moves.push([castleRow, 6]);
            }
            
            // Queenside castling
            if (this.castlingRights[color].queenside &&
                !this.board[castleRow][1] && !this.board[castleRow][2] && !this.board[castleRow][3] &&
                !this.wouldBeInCheck(row, col, castleRow, 3, color) &&
                !this.wouldBeInCheck(row, col, castleRow, 2, color)) {
                moves.push([castleRow, 2]);
            }
        }
        
        return moves;
    }
    
    isValidPosition(row, col) {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }
    
    wouldBeInCheck(fromRow, fromCol, toRow, toCol, color) {
        // Simulate the move
        const piece = this.board[fromRow][fromCol];
        const capturedPiece = this.board[toRow][toCol];
        this.board[toRow][toCol] = piece;
        this.board[fromRow][fromCol] = null;
        
        const inCheck = this.isInCheck(color);
        
        // Undo the move
        this.board[fromRow][fromCol] = piece;
        this.board[toRow][toCol] = capturedPiece;
        
        return inCheck;
    }
    
    isInCheck(color) {
        // Find king position
        let kingRow, kingCol;
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && piece.type === 'king' && piece.color === color) {
                    kingRow = row;
                    kingCol = col;
                }
            }
        }
        
        // Check if any opponent piece can attack the king
        const opponent = color === 'white' ? 'black' : 'white';
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && piece.color === opponent) {
                    const moves = this.getRawMoves(row, col, piece);
                    if (moves.some(([r, c]) => r === kingRow && c === kingCol)) {
                        return true;
                    }
                }
            }
        }
        
        return false;
    }
    
    getRawMoves(row, col, piece) {
        // Get moves without checking for self-check
        switch (piece.type) {
            case 'pawn':
                return this.getPawnMoves(row, col, piece.color);
            case 'knight':
                return this.getKnightMoves(row, col, piece.color);
            case 'bishop':
                return this.getBishopMoves(row, col, piece.color);
            case 'rook':
                return this.getRookMoves(row, col, piece.color);
            case 'queen':
                return this.getQueenMoves(row, col, piece.color);
            case 'king':
                // For king, only return basic moves to avoid infinite recursion
                const moves = [];
                const offsets = [
                    [-1, -1], [-1, 0], [-1, 1],
                    [0, -1], [0, 1],
                    [1, -1], [1, 0], [1, 1]
                ];
                offsets.forEach(([drow, dcol]) => {
                    const newRow = row + drow;
                    const newCol = col + dcol;
                    if (this.isValidPosition(newRow, newCol)) {
                        const target = this.board[newRow][newCol];
                        if (!target || target.color !== piece.color) {
                            moves.push([newRow, newCol]);
                        }
                    }
                });
                return moves;
        }
    }
    
    hasValidMoves(color) {
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && piece.color === color) {
                    if (this.getValidMoves(row, col).length > 0) {
                        return true;
                    }
                }
            }
        }
        return false;
    }
    
    checkGameEnd() {
        if (!this.hasValidMoves(this.currentPlayer)) {
            this.gameOver = true;
            if (this.isInCheck(this.currentPlayer)) {
                const winner = this.currentPlayer === 'white' ? 'Black' : 'White';
                document.getElementById('game-status').textContent = `Checkmate! ${winner} wins!`;
            } else {
                document.getElementById('game-status').textContent = 'Stalemate!';
            }
        }
    }
    
    showPromotionDialog(fromRow, fromCol, toRow, toCol) {
        const modal = document.getElementById('promotion-modal');
        const piecesContainer = document.getElementById('promotion-pieces');
        piecesContainer.innerHTML = '';
        
        const pieces = ['queen', 'rook', 'bishop', 'knight'];
        pieces.forEach(pieceType => {
            const piece = document.createElement('div');
            piece.className = 'promotion-piece';
            piece.textContent = this.pieceSymbols[this.currentPlayer][pieceType];
            piece.addEventListener('click', () => {
                modal.classList.add('hidden');
                this.makeMove(fromRow, fromCol, toRow, toCol, pieceType);
            });
            piecesContainer.appendChild(piece);
        });
        
        modal.classList.remove('hidden');
    }
    
    getMoveNotation(piece, fromRow, fromCol, toRow, toCol, captured) {
        const files = 'abcdefgh';
        const pieceSymbol = piece.type === 'pawn' ? '' : piece.type[0].toUpperCase();
        const capture = captured ? 'x' : '';
        const from = `${files[fromCol]}${8 - fromRow}`;
        const to = `${files[toCol]}${8 - toRow}`;
        return `${pieceSymbol}${from}${capture}${to}`;
    }
    
    updateUI() {
        // Update turn indicator
        const turnElement = document.getElementById('current-turn');
        turnElement.textContent = this.currentPlayer.charAt(0).toUpperCase() + this.currentPlayer.slice(1);
        turnElement.className = `value ${this.currentPlayer}-turn`;
        
        // Update check warning
        const checkWarning = document.getElementById('check-warning');
        if (!this.gameOver && this.isInCheck(this.currentPlayer)) {
            checkWarning.classList.remove('hidden');
        } else {
            checkWarning.classList.add('hidden');
        }
        
        // Update move history
        const historyElement = document.getElementById('move-history');
        if (this.moveHistory.length === 0) {
            historyElement.innerHTML = '<p class="empty-state">No moves yet</p>';
        } else {
            historyElement.innerHTML = this.moveHistory.map((move, index) => {
                const moveNum = Math.floor(index / 2) + 1;
                const color = index % 2 === 0 ? 'White' : 'Black';
                return `<div class="move-item">${moveNum}. ${color}: ${move}</div>`;
            }).join('');
            
            // Scroll to bottom
            historyElement.scrollTop = historyElement.scrollHeight;
        }
    }
    
    resetGame() {
        this.board = this.initializeBoard();
        this.currentPlayer = 'white';
        this.selectedSquare = null;
        this.moveHistory = [];
        this.gameOver = false;
        this.enPassantTarget = null;
        this.castlingRights = {
            white: { kingside: true, queenside: true },
            black: { kingside: true, queenside: true }
        };
        
        document.getElementById('game-status').textContent = 'In Progress';
        this.renderBoard();
        this.updateUI();
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new ChessGame();
});
