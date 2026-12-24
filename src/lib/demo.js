// Example menu, imported in one click from the admin while the café's own menu is empty.
// Names, descriptions and prices are examples: everything can be edited afterwards.

export const SUPPLEMENTS = [
    { key: 'avoine', name: 'Lait d’avoine', price: 6 },
    { key: 'amande', name: 'Lait d’amande', price: 6 },
    { key: 'shot', name: 'Shot d’espresso', price: 8 },
    { key: 'vanille', name: 'Sirop vanille', price: 5 },
    { key: 'oeuf', name: 'Œuf poché en plus', price: 10 },
    { key: 'saumon', name: 'Saumon fumé', price: 22 },
    { key: 'fruits', name: 'Fruits rouges', price: 12 },
    { key: 'chantilly', name: 'Chantilly', price: 8 },
];

export const COLLECTIONS = [
    { key: 'boissons', name: 'Matcha & Coffee', description: 'Fouettés, versés, brûlés au chalumeau.', image: 'matcha-gobelet' },
    { key: 'brunch', name: 'Brunch All-Day', description: 'Le brunch n’a pas d’heure.', image: 'avocado-toast' },
    { key: 'sweets', name: 'Sweets', description: 'Pour finir, ou pour commencer.', image: 'pancakes-fruits' },
];

const milk = ['avoine', 'amande'];
const sizes = [{ name: 'Moyen', price: 0 }, { name: 'Grand', price: 8 }];

export const DISHES = [
    { name: 'Matcha glacé', collection: 'boissons', price: 38, image: 'matcha-glace', prepTime: 4, tags: ['Signature'], sizes, supplements: ['vanille', ...milk], ingredients: ['Matcha', 'Glaçons'], allergens: [],
        description: 'Matcha fouetté à la minute, versé sur de gros glaçons.' },
    { name: 'Matcha latte', collection: 'boissons', price: 42, image: 'matcha-gobelet', prepTime: 5, tags: [], sizes, supplements: [...milk, 'vanille'], ingredients: ['Matcha', 'Lait', 'Glaçons'], allergens: ['Lait'],
        description: 'Le matcha est versé devant vous, sur le lait bien froid.' },
    { name: 'Latte crème brûlée', collection: 'boissons', price: 48, image: 'latte-brulee', prepTime: 6, tags: ['Signature'], sizes: [], supplements: [...milk, 'shot'], ingredients: ['Espresso', 'Lait', 'Mousse de lait', 'Sucre caramélisé'], allergens: ['Lait'],
        description: 'Latte glacé, mousse épaisse et sucre brûlé qui craque sous la cuillère.' },
    { name: 'Latte cold foam', collection: 'boissons', price: 40, image: 'latte-mousse', prepTime: 5, tags: [], sizes, supplements: [...milk, 'shot', 'vanille'], ingredients: ['Espresso', 'Lait', 'Mousse de lait froide'], allergens: ['Lait'],
        description: 'Café glacé tout doux, coiffé d’une mousse de lait froide.' },
    { name: 'Avocado toast', collection: 'brunch', price: 62, image: 'avocado-toast', prepTime: 12, tags: ['Signature', 'Végétarien'], sizes: [], supplements: ['oeuf', 'saumon'], ingredients: ['Pain de campagne', 'Avocat', 'Œuf poché', 'Jeunes pousses'], allergens: ['Gluten', 'Œufs'],
        description: 'Pain de campagne grillé, avocat écrasé, œuf poché coulant.' },
    { name: 'Pancakes au miel', collection: 'brunch', price: 55, image: 'pancakes-miel', prepTime: 15, tags: ['Signature'], sizes: [], supplements: ['fruits', 'chantilly'], ingredients: ['Pancakes', 'Beurre', 'Miel'], allergens: ['Gluten', 'Lait', 'Œufs'],
        description: 'Cinq pancakes épais, beurre fondant, miel versé encore tiède.' },
    { name: 'Pancakes chocolat & fruits rouges', collection: 'sweets', price: 64, image: 'pancakes-fruits', prepTime: 15, tags: ['Signature'], sizes: [], supplements: ['fruits', 'chantilly'], ingredients: ['Pancakes', 'Chocolat', 'Framboises', 'Myrtilles', 'Mûres'], allergens: ['Gluten', 'Lait', 'Œufs'],
        description: 'Framboises, myrtilles et mûres entre chaque étage, chocolat fondu par-dessus.' },
    { name: 'Brookie aux pépites', collection: 'sweets', price: 32, image: 'brookie', prepTime: 3, tags: [], sizes: [], supplements: ['chantilly'], ingredients: ['Brownie', 'Cookie', 'Pépites de chocolat'], allergens: ['Gluten', 'Lait', 'Œufs'],
        description: 'Moitié brownie fondant, moitié cookie croustillant.' },
    { name: 'Duo matcha & cake marbré', collection: 'sweets', price: 58, image: 'matcha-togo', prepTime: 5, tags: ['Nouveau'], sizes: [], supplements: milk, ingredients: ['Matcha latte', 'Cake marbré'], allergens: ['Gluten', 'Lait', 'Œufs'],
        description: 'Un matcha latte et une belle tranche de cake, prêts à emporter.' },
];

export const TABLES = 12;

// Shaped like the ids of the database, so that a cart started on the example stays valid afterwards
const exampleId = (kind, index) => `${kind}${String(index).padStart(22, '0')}`;
const photo = (name) => `/demo/${name}.webp`;

/** The example menu, as the public pages read it: shown while no database is connected. */
export function exampleMenu() {
    const extras = new Map(SUPPLEMENTS.map((s, i) => [s.key, { _id: exampleId('e5', i), name: s.name, price: s.price, image: null }]));
    const groups = new Map(COLLECTIONS.map((c, i) => [c.key, exampleId('ec', i)]));
    return {
        available: true,
        cafe: { name: 'BROWSE', description: '', address: '', city: '', phone: '', currency: 'DH', openingHours: '', instagram: '', coverImage: '', acceptsOrders: true, filmDishes: {} },
        collections: COLLECTIONS.map((c) => ({ _id: groups.get(c.key), name: c.name, description: c.description, image: photo(c.image) })),
        dishes: DISHES.map((d, i) => ({
            ...d,
            _id: exampleId('ed', i),
            image: photo(d.image),
            images: [],
            collection: groups.get(d.collection),
            supplements: d.supplements.map((s) => extras.get(s)),
            ingredients: d.ingredients.map((name) => ({ name, quantity: '' })),
            calories: null,
        })),
    };
}
