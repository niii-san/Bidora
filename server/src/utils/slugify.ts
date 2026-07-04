// URL-safe slug: lowercased, non-alphanumerics collapsed to single hyphens
export function slugify(input: string): string {
    return (
        input
            .toLowerCase()
            .trim()
            .replace(/[^\p{L}\p{N}]+/gu, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 90) || "item"
    );
}
