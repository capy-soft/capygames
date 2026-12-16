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
    title: "How to Play Nonogram — Rules, Tips & a Free Daily Puzzle",
    h1: "How to play Nonogram",
    intro: "A nonogram (also called a picross, griddler or paint-by-numbers puzzle) is a logic puzzle where number clues reveal a hidden picture. Capygames has a new 10×10 nonogram every day, free to play in your browser.",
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
      "Never guess. Every Capygames nonogram can be solved with logic alone.",
    ],
    faq: [
      ["Is a nonogram the same as picross?", "Yes. Picross, griddlers, hanjie, paint by numbers and nonograms are all names for the same kind of puzzle."],
      ["How long does a daily nonogram take?", "Most players finish the 10×10 daily in 3 to 10 minutes. Try Nonomini, the 5×5 version, for a one-minute warm-up."],
      ["Can I play past nonograms?", "Yes. Every past daily puzzle stays in the archive, which Premium members can play."],
    ],
  },
  nonomini: {
    title: "Nonomini — A Free Daily 5×5 Mini Nonogram",
    h1: "How to play Nonomini",
    intro: "Nonomini is a bite-size 5×5 nonogram. It has the same rules as a full nonogram on a smaller grid, which makes it the quickest daily puzzle on Capygames and a good way to learn nonograms.",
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
      ["Is Nonomini good for beginners?", "Yes. It teaches the overlap and line-sum techniques you'll use on bigger nonograms, in about a minute."],
    ],
  },
  sudoku: {
    title: "Free Daily Sudoku Online — Rules, Tips & Today's Puzzle",
    h1: "How to play Sudoku",
    intro: "Sudoku is the classic 9×9 number puzzle. Capygames publishes a fresh Sudoku every day with notes, undo and mistake highlighting. It's free, there are no ads, and you don't need to download anything.",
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
      ["Does every Sudoku have one solution?", "Yes. Every Capygames Sudoku has exactly one solution, and you can reach it by logic without guessing."],
      ["What does 'assisted' mean on my time?", "If you use hints, your solve still counts toward your history but isn't eligible for best times or friend leaderboards."],
      ["When does the daily Sudoku change?", "Every day at midnight UTC, for every player at the same moment."],
    ],
  },
  bridges: {
    title: "How to Play Bridges (Hashiwokakero) — Free Daily Puzzle",
    h1: "How to play Bridges",
    intro: "Bridges, also known as Hashiwokakero or Hashi, is a logic puzzle where you connect islands with bridges. Each island's number tells you how many bridges must touch it. There's a new Bridges puzzle every day on Capygames.",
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
      "Avoid closing off small groups. If two 1s are connected to each other, they can never reach the rest of the map.",
      "Tap an island, then a neighbour, to cycle between no bridge, one bridge and two bridges.",
    ],
    faq: [
      ["What does Hashiwokakero mean?", "It's Japanese for \"build bridges!\". The puzzle was popularised by the Japanese publisher Nikoli."],
      ["Can bridges go diagonally?", "No. Bridges only run in straight horizontal or vertical lines."],
    ],
  },
  kakuro: {
    title: "How to Play Kakuro — Rules, Sum Tips & a Free Daily Kakuro",
    h1: "How to play Kakuro",
    intro: "Kakuro is a number crossword. Instead of words, you fill runs of cells with digits that add up to the clues. If you like Sudoku and arithmetic, Kakuro is your next favourite, and Capygames has a new one every day.",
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
      ["Is Kakuro harder than Sudoku?", "It uses similar logic plus simple addition. Small Kakuro grids like the daily one are a gentle introduction."],
      ["Why can't digits repeat in a run?", "That's the rule that makes each sum's combinations limited, and the limited combinations are what make the puzzle solvable by logic."],
    ],
  },
};
