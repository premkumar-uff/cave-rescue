(() => {
  const TILE_SIZE = 40;
  const COLS = 24;
  const ROWS = 13; // 960 x 520 (+ 20px top/bottom margin inside 960x540)

  // Tile legend:
  // '#' = solid cave wall
  // 'B' = breakable cracked boulder (clear with Drill #2)
  // 'G' = gas vent hazard (disabled by matching switch)
  // '.' = empty air
  // 'S' = spawn point
  // 'E' = exit extraction beacon
  // 'X' = trapped explorer

  const LEVELS = [
    {
      id: 1,
      name: "Level 1: Guided Descent",
      subtitle: "Learn to use Rope, Drill, and Medkit to reach trapped explorers",
      timeLimit: 110,
      strictCap: false,
      charges: { rope: 6, drill: 6, medkit: 4 },
      map: [
        "########################",
        "#......................#",
        "#..S................E..#",
        "#####......####...######",
        "#..........#..#........#",
        "#...X......#..B...X....#",
        "#######....####...######",
        "#......................#",
        "#......BB........##....#",
        "#..##..##..###...##..X.#",
        "#..##......###...#######",
        "#......................#",
        "########################",
      ],
      switches: [],
      doors: [],
      vents: [],
      prompts: [
        { x: 160, y: 120, text: "[1] Rope to climb or drop" },
        { x: 560, y: 205, text: "[2] Drill cracked rock" },
        { x: 200, y: 215, text: "[3] Medkit near explorer" },
        { x: 820, y: 365, text: "Rescue all, then reach EXIT" },
      ],
    },
    {
      id: 2,
      name: "Level 2: Pressure Vault",
      subtitle: "Secondary switches + strict equipment cap!",
      timeLimit: 95,
      strictCap: true,
      charges: { rope: 3, drill: 3, medkit: 3 },
      map: [
        "########################",
        "#..S................E..#",
        "#####.....######..######",
        "#.........#....#.......#",
        "#...B.....#..X.#...B...#",
        "#######...######...#####",
        "#......................#",
        "#...###..........###...#",
        "#...#.#...####...#.#...#",
        "#...#.#...#..#...#.#.X.#",
        "#.X.#.#...#..#...#.#.###",
        "#...#.#...#..#...#.#...#",
        "########################",
      ],
      switches: [
        { id: "gateA", col: 7, row: 1, label: "GATE A", color: "#38bdf8" },
        { id: "ventB", col: 14, row: 6, label: "VENT B", color: "#f59e0b" },
      ],
      doors: [
        { id: "gateA", col: 10, row: 3, h: 2, color: "#38bdf8", open: false },
      ],
      vents: [
        { id: "ventB", col: 18, row: 6, color: "#22c55e", active: true },
        { id: "ventB", col: 19, row: 6, color: "#22c55e", active: true },
      ],
      prompts: [
        { x: 300, y: 60, text: "Step on switches to unlock" },
        { x: 560, y: 235, text: "Strict Cap: Spend charges wisely!" },
      ],
    },
  ];

  window.CaveLevels = {
    TILE_SIZE,
    COLS,
    ROWS,
    LEVELS,
  };
})();
