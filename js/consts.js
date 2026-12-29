// Geometry constants shared by the game and the motif generators.
export const SP = 1.25, SIZE = 1.1;       // slot pitch, cube edge
// Content is built for the SOLVED cube where the cells touch: pitch CP = SIZE, half extent CR.
// It is cut into cells without any gap, so in the solved cube every cut object joins up again seamlessly.
export const CP = SIZE, CR = 1.5*SIZE;

// How many cubes one edge has: 3 (27 cubes) or 2 (8 cubes). Pictures always fill the same space -CR..CR; only the cuts differ.
// CELL is the edge of one cut cell in that space. The cells are then resized by GRID/3, so that every cube has the edge SIZE.
export let GRID = 3, CELL = CP;
// Screen-plane cut: whatever lies nearer to the eye than this (view space) is not drawn. 1e9 = no cut.
export const cutZ = {value:1e9};
// Sphere cut: whatever lies outside this ball (view space: middle and radius) is not drawn. Radius 1e9 = no cut.
export const cutBall = {value:{x:0, y:0, z:0, w:1e9}};
// The own look of the scans, steered by the two thumb circles (all 0 .. 1): from which brightness on tissue is seen, how dense it is,
// where the colours of the rainbow start, how strong they are.
export const look = {value:{x:.3, y:.5, z:.5, w:.6}};
export const setGrid = n => { GRID = n === 2 ? 2 : 3; CELL = GRID === 3 ? CP : 2*CR/GRID; };
export const cellCentre = i => (i - (GRID-1)/2)*CELL;
