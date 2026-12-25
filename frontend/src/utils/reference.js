/** A short, readable handle for a record, e.g. ASM_3F9A2C. */
export const referenceOf = (prefix, id) => `${prefix}_${String(id).slice(-6).toUpperCase()}`
