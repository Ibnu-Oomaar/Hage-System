export function slugFromTitle(value) {
    const slug = String(value || '')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    return slug || 'assessment';
}

export async function uniqueSlugFor(Model, title, excludedId = null) {
    const base = slugFromTitle(title);
    let candidate = base;
    let suffix = 2;
    const filter = (slug) => ({
        slug,
        ...(excludedId ? { _id: { $ne: excludedId } } : {}),
    });

    while (await Model.exists(filter(candidate))) {
        candidate = `${base}-${suffix}`;
        suffix += 1;
    }

    return candidate;
}
