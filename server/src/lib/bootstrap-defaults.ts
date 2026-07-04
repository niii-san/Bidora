import { v4 } from "uuid";
import { pgdb, pgSchema } from "../db";
import { slugify } from "../utils/slugify";

// name → children names
const DEFAULT_CATEGORIES: Record<string, string[]> = {
    Electronics: [
        "Mobile phones",
        "Laptops & computers",
        "Cameras & photography",
        "Audio",
        "TVs & video",
        "Video games & consoles"
    ],
    Fashion: [
        "Men's clothing",
        "Women's clothing",
        "Shoes",
        "Watches",
        "Jewellery",
        "Bags & accessories"
    ],
    "Home & Garden": [
        "Furniture",
        "Appliances",
        "Kitchen & dining",
        "Garden & outdoor",
        "Home décor"
    ],
    Vehicles: [
        "Cars",
        "Motorcycles & scooters",
        "Bicycles",
        "Vehicle parts & accessories"
    ],
    "Collectibles & Art": [
        "Coins & currency",
        "Stamps",
        "Antiques",
        "Art",
        "Trading cards"
    ],
    "Sports & Outdoors": [
        "Exercise & fitness",
        "Camping & hiking",
        "Team sports"
    ],
    "Books, Music & Movies": ["Books", "Music", "Movies & TV"],
    "Toys & Hobbies": ["Toys", "Board games", "Models & kits"],
    Other: []
};

// NPR ladder: price < upToAmount → increment; null = catch-all
const DEFAULT_BID_TIERS = [
    { upToAmount: 1_000, increment: 50 },
    { upToAmount: 10_000, increment: 200 },
    { upToAmount: 100_000, increment: 500 },
    { upToAmount: null, increment: 1_000 }
];

/**
 * Idempotent startup seeding: the platform-settings row, the default bid
 * increment ladder and the default category taxonomy. Only ever fills
 * empty tables — never touches admin-edited data.
 */
export async function bootstrapDefaults(): Promise<void> {
    await pgdb
        .insert(pgSchema.platformSettingsTable)
        .values({ id: 1 })
        .onConflictDoNothing();

    const [tier] = await pgdb
        .select()
        .from(pgSchema.bidIncrementTiersTable)
        .limit(1);
    if (!tier) {
        await pgdb
            .insert(pgSchema.bidIncrementTiersTable)
            .values(DEFAULT_BID_TIERS.map((t) => ({ id: v4(), ...t })));
        console.log("Seeded default bid increment tiers");
    }

    const [category] = await pgdb
        .select()
        .from(pgSchema.categoriesTable)
        .limit(1);
    if (!category) {
        let sortOrder = 0;
        for (const [parentName, children] of Object.entries(
            DEFAULT_CATEGORIES
        )) {
            const parentId = v4();
            await pgdb.insert(pgSchema.categoriesTable).values({
                id: parentId,
                name: parentName,
                slug: slugify(parentName),
                parentId: null,
                sortOrder: sortOrder++
            });
            if (children.length > 0) {
                await pgdb.insert(pgSchema.categoriesTable).values(
                    children.map((childName, index) => ({
                        id: v4(),
                        name: childName,
                        slug: slugify(childName),
                        parentId,
                        sortOrder: index
                    }))
                );
            }
        }
        console.log("Seeded default category taxonomy");
    }
}
