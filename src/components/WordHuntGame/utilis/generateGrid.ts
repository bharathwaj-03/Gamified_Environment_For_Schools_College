
//utils/generateGrid.ts
type Direction = "horizontal" | "vertical" | "diagonal" | "diagonalUp" | "verticalUp" | "horizontalLeft" | "horizontalRight" | "diagonalDown" | "diagonalUpLeft";

export function generateGrid(
  answer: string
): { grid: string[][]; answerCells: [number, number][] } {
  const answerLen = answer.length;
  // Increased max grid size to 15x15 as requested
  const gridSize = Math.max(8, Math.min(15, answerLen + 4));
  const grid: string[][] = Array.from({ length: gridSize }, () =>
    Array(gridSize).fill("")
  );

  // Enhanced direction options including new directions
  const directions: Direction[] = [
    "horizontal", 
    "vertical", 
    "diagonal", 
    "diagonalUp",
    "verticalUp",
    "horizontalLeft", 
    "horizontalRight",
    "diagonalDown",
    "diagonalUpLeft"
  ];
  const dir = directions[Math.floor(Math.random() * directions.length)];

  let startRow = 0, startCol = 0;

  // Calculate valid starting positions based on direction
  switch (dir) {
    case "horizontal":
    case "horizontalRight":
      startRow = Math.floor(Math.random() * gridSize);
      startCol = Math.floor(Math.random() * (gridSize - answerLen + 1));
      break;
    case "horizontalLeft":
      startRow = Math.floor(Math.random() * gridSize);
      startCol = Math.floor(Math.random() * (gridSize - answerLen + 1)) + answerLen - 1;
      break;
    case "vertical":
      startRow = Math.floor(Math.random() * (gridSize - answerLen + 1));
      startCol = Math.floor(Math.random() * gridSize);
      break;
    case "verticalUp":
      startRow = Math.floor(Math.random() * (gridSize - answerLen + 1)) + answerLen - 1;
      startCol = Math.floor(Math.random() * gridSize);
      break;
    case "diagonal":
    case "diagonalDown":
      startRow = Math.floor(Math.random() * (gridSize - answerLen + 1));
      startCol = Math.floor(Math.random() * (gridSize - answerLen + 1));
      break;
    case "diagonalUp":
      startRow = Math.floor(Math.random() * (gridSize - answerLen + 1)) + answerLen - 1;
      startCol = Math.floor(Math.random() * (gridSize - answerLen + 1));
      break;
    case "diagonalUpLeft":
      startRow = Math.floor(Math.random() * (gridSize - answerLen + 1)) + answerLen - 1;
      startCol = Math.floor(Math.random() * (gridSize - answerLen + 1)) + answerLen - 1;
      break;
  }

  const answerCells: [number, number][] = [];

  // Place the answer in the grid
  for (let i = 0; i < answerLen; i++) {
    let row = startRow, col = startCol;

    switch (dir) {
      case "horizontal":
      case "horizontalRight":
        col += i;
        break;
      case "horizontalLeft":
        col -= i;
        break;
      case "vertical":
        row += i;
        break;
      case "verticalUp":
        row -= i;
        break;
      case "diagonal":
      case "diagonalDown":
        row += i;
        col += i;
        break;
      case "diagonalUp":
        row -= i;
        col += i;
        break;
      case "diagonalUpLeft":
        row -= i;
        col -= i;
        break;
    }

    grid[row][col] = answer[i].toUpperCase();
    answerCells.push([row, col]);
  }

  // Fill empty cells with random letters
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (!grid[r][c]) {
        grid[r][c] = alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }
  }

  return { grid, answerCells };
}