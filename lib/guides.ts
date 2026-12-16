/** Long-form "how to play" content per game — the site's main organic-search landing pages. */
export interface Guide {
  title: string;        // page <title>
  h1: string;
  intro: string;
  rules: string[];
  tips: string[];
  faq: [string, string][];
}

export const GUIDES: Record<string, Guide> = {
  nonogram: {
    title: "How to Play Nonogram — Rules & Tips | Capygames",
    h1: "How to play Nonogram",
    intro: "A nonogram (also called picross or griddlers) is a logic puzzle where number clues reveal a hidden picture. A new 10×10 grid drops daily on Capygames.",
    rules: [
      "Each row and column has a clue: a list of numbers.",
      "Each number is the length of an unbroken run of filled squares in that line, in order.",
      "Runs are separated by at least one empty square.",
      "A clue of 0 means the whole line is empty.",
      "Fill squares until every row and column matches its clue — the picture appears when you're done.",
    ],
    tips: [
      "Start with big clues. In a 10-wide row, a clue of 8 must cover the middle 6 squares wherever it sits.",
      "Add up a line's clues plus the gaps between them. If the total equals the line length, the line is fully determined.",
      "Mark squares you know are empty with an X (right-click or long-press) so you can see the remaining space.",
      "Work back and forth: every square you fill in a row gives you a new constraint in its column.",
      "Never guess. Every grid solves by logic alone.",
    ],
    faq: [
      ["Is a nonogram the same as picross?", "Yes. Picross, griddlers, hanjie and paint by numbers are all the same puzzle."],
      ["What's a good time?", "Most players finish the 10×10 in 3 to 10 minutes. Under 3 is fast."],
      ["Is it the same puzzle for everyone?", "Yes. Everyone gets the same grid each day, so times are directly comparable."],
    ],
  },
  nonomini: {
    title: "Nonomini — Daily 5×5 Mini Nonogram | Capygames",
    h1: "How to play Nonomini",
    intro: "Nonomini is a 5×5 nonogram: same rules, smaller grid. The fastest daily on Capygames — a sprint.",
    rules: [
      "Every row and column has a clue listing the lengths of its runs of filled squares, in order.",
      "Runs in the same line are separated by at least one empty square.",
      "Fill the grid so every line matches its clue to reveal a small picture.",
    ],
    tips: [
      "A clue of 5 fills the whole line. A clue of 0 empties it.",
      "Clues like 3 1 or 1 3 in a 5-wide line leave only one arrangement: 3 + 1 + one gap = 5.",
      "A clue of 4 always fills the middle three squares.",
    ],
    faq: [
      ["How is Nonomini different from Nonogram?", "Only in size: Nonomini is 5×5 and Nonogram is 10×10. The rules are identical."],
      ["What's a good time?", "Under a minute is solid. Top solvers finish in seconds."],
    ],
  },
  sudoku: {
    title: "Daily Sudoku Online — Rules & Speed Tips | Capygames",
    h1: "How to play Sudoku",
    intro: "The classic 9×9 number puzzle. One new grid daily, the same for every player, with notes and undo. Solve it clean and fast.",
    rules: [
      "Fill every empty cell with a digit from 1 to 9.",
      "Each row must contain every digit 1–9 exactly once.",
      "Each column must contain every digit 1–9 exactly once.",
      "Each of the nine 3×3 boxes must contain every digit 1–9 exactly once.",
    ],
    tips: [
      "Scan for singles: a cell where only one digit fits, or a digit with only one possible cell left in its row, column or box.",
      "Use notes (pencil marks) to track the candidates for each cell.",
      "Look for pairs. If two cells in a unit can only hold the same two digits, remove those digits from the rest of that unit.",
      "Work box by box for digits that already appear many times on the board.",
    ],
    faq: [
      ["Does every Sudoku have one solution?", "Yes. Exactly one solution, reachable by logic."],
      ["What does 'assisted' mean on my time?", "Hints keep the solve in your history but rule it out of best times and leaderboards."],
      ["Is it the same puzzle for everyone?", "Yes. Everyone plays the same grid each day, so times are directly comparable."],
    ],
  },
  bridges: {
    title: "How to Play Bridges (Hashiwokakero) — Rules & Tips | Capygames",
    h1: "How to play Bridges",
    intro: "Bridges (Hashiwokakero, or Hashi) is a logic puzzle: connect islands so each has exactly its number of bridges. New grid daily.",
    rules: [
      "Draw horizontal or vertical bridges between islands.",
      "Each island needs exactly as many bridges as its number.",
      "At most two bridges can join the same pair of islands.",
      "Bridges can't cross each other or pass over islands.",
      "When you're done, every island must be connected into one group.",
    ],
    tips: [
      "An island showing 8 has four neighbours, and needs a double bridge to each of them.",
      "An island with only one neighbour must send all of its bridges to that neighbour.",
      "Don't isolate groups. Two 1s joined together can never reach the rest of the map.",
      "Tap an island, then a neighbour, to cycle between no bridge, one bridge and two bridges.",
    ],
    faq: [
      ["What does Hashiwokakero mean?", "It's Japanese for \"build bridges!\". The puzzle was popularised by the Japanese publisher Nikoli."],
      ["Can bridges go diagonally?", "No. Bridges only run in straight horizontal or vertical lines."],
    ],
  },
  kakuro: {
    title: "How to Play Kakuro — Rules & Sum Tips | Capygames",
    h1: "How to play Kakuro",
    intro: "Kakuro is a number crossword: fill each run with digits that add up to its clue. New grid daily.",
    rules: [
      "Fill each white cell with a digit from 1 to 9.",
      "A clue above a run gives that run's total going down. A clue to its left gives the total going across.",
      "Digits in a run must add up to its clue.",
      "A digit can't repeat within the same run.",
    ],
    tips: [
      "Learn the unique sums: 3 in two cells is always 1+2, 4 is 1+3, 16 is 7+9 and 17 is 8+9.",
      "In three cells, 6 is always 1+2+3 and 24 is always 7+8+9.",
      "Where a down run and an across run cross, the shared cell must fit both sets of possible digits.",
      "Use notes to keep track of the candidates for each cell.",
    ],
    faq: [
      ["Is Kakuro harder than Sudoku?", "Similar logic, plus addition. Memorising the unique sums is what makes you fast."],
      ["Why can't digits repeat in a run?", "It limits each sum to a few combinations, which is what makes the puzzle solvable by logic."],
    ],
  },
};
