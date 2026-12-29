// Circle width grows 1.85 times for each step of magnitude.
export const radius = (mag, factor = 1) => 2.3 * 1.85 ** (mag - 4) * factor;
