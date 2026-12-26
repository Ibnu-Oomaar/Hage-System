/*
 * Isometric projection for the illustrations. x runs down to the right, y down
 * to the left and z up.
 */
const COS = 0.866
const SIN = 0.5
const round = (n) => Math.round(n * 100) / 100

export const iso = (x, y, z = 0) => [round((x - y) * COS), round((x + y) * SIN - z)]
export const shape = (...points) => `M${points.map((point) => iso(...point).join(' ')).join('L')}Z`

/* Transforms that lay flat drawings onto a face. Inside, u runs right and v runs down (or back, on top). */
export const onLeft = (x, y, z) => `matrix(${COS} ${SIN} 0 1 ${iso(x, y, z).join(' ')})`
export const onRight = (x, y, z) => `matrix(${COS} ${-SIN} 0 1 ${iso(x, y, z).join(' ')})`
export const at = (x, y, z = 0) => `translate(${iso(x, y, z).join(' ')})`
