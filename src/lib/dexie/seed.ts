import { dexie } from "@/lib/dexie/dexie";
import { Accomplishment, Entry, Goal, User } from "@/types/models";

const SEED_FLAG = "journal:seeded-v2";

export const SEED_USERS: [User, User] = [
    { id: "journal-user-one", name: "Mira" },
    { id: "journal-user-two", name: "Sol" },
];

let userSeeding: Promise<void> | null = null;

export function seedUsersIfMissing() {
    if (userSeeding) return userSeeding;

    userSeeding = (async () => {
        const existing = await dexie.user.toArray();
        const missing = SEED_USERS.filter((seed) => !existing.some((user) => user.id === seed.id));
        if (missing.length) await dexie.user.bulkPut(missing);
    })();

    return userSeeding;
}

type GoalSeed = {
    title: string;
    description: string;
    targetOffsetDays: number;
    accomplishedOffsetDays?: number;
};

type MilestoneSeed = {
    goal: number;
    title: string;
    offsetDays: number;
    description: string;
};

const MIRA_GOALS: GoalSeed[] = [
    { title: "Write every morning before the world wakes", description: "Fifteen quiet minutes with a notebook and no phone. The point is not a perfect sentence — it is showing up.", targetOffsetDays: 45 },
    { title: "Run a half marathon without hating the last kilometer", description: "Train slowly, sleep properly, and learn to enjoy the long Sunday mornings.", targetOffsetDays: 120, accomplishedOffsetDays: -18 },
    { title: "Read one book a month, slowly", description: "No speed-reading, no finishing for the sake of it. Underline what stays with me and write about it.", targetOffsetDays: 365 },
    { title: "Learn to make bread by feel", description: "Flour, water, salt, time. I want to understand the dough well enough to stop measuring everything.", targetOffsetDays: 90 },
    { title: "Call someone I love every Sunday", description: "A real conversation, not a message. Keep the ritual gentle enough to last.", targetOffsetDays: 180 },
    { title: "Declutter the apartment one shelf at a time", description: "Nothing dramatic. Just a little more room to breathe each weekend.", targetOffsetDays: 100 },
    { title: "Swim at the lake before the end of summer", description: "Cold water, early light, and the feeling of being completely awake.", targetOffsetDays: 60, accomplishedOffsetDays: -42 },
    { title: "Save for a trip to the coast", description: "Small transfers every payday. The train ride is part of the gift.", targetOffsetDays: 240 },
    { title: "Keep a garden alive through the season", description: "Herbs on the windowsill, a few pots on the balcony, and a willingness to learn from what dies.", targetOffsetDays: 150 },
    { title: "Go one whole week without scrolling in bed", description: "Protect the first and last hour of the day. Replace it with music, pages, and sleep.", targetOffsetDays: 30, accomplishedOffsetDays: -9 },
    { title: "Cook a new recipe every Friday", description: "Something from a book, something from a friend, something slightly outside my comfort zone.", targetOffsetDays: 120 },
    { title: "Finish the ceramic bowl I started last winter", description: "It has been waiting on the shelf, half-finished. Give it an evening and a second chance.", targetOffsetDays: 40 },
    { title: "Walk the long way home once a week", description: "A different street, a slower pace, no podcast. Let the city surprise me.", targetOffsetDays: 90 },
    { title: "Make a playlist for each season", description: "Songs that feel like open windows, first frost, and the last warm evening of September.", targetOffsetDays: 75 },
    { title: "Get back to the piano", description: "Thirty minutes a day. Start with scales, end with the song I always loved.", targetOffsetDays: 180 },
    { title: "Write down three good things before sleeping", description: "A small practice for noticing what is already here.", targetOffsetDays: 60 },
    { title: "Plan a birthday dinner without overthinking it", description: "A table, a few people I love, and food that can be made ahead.", targetOffsetDays: 35, accomplishedOffsetDays: -6 },
    { title: "Take a portrait of someone every month", description: "One photograph, with permission and attention. A tiny archive of faces I know.", targetOffsetDays: 365 },
    { title: "Repair the old sweater instead of replacing it", description: "One loose seam, one missing button. A small act of keeping.", targetOffsetDays: 25, accomplishedOffsetDays: -12 },
    { title: "Spend a whole afternoon outside", description: "No errands and no agenda. A blanket, a book, and somewhere with trees.", targetOffsetDays: 50 },
];

const SOL_GOALS: GoalSeed[] = [
    { title: "Draw one small thing every day", description: "A cup, a shoe, a face on the train. A sketchbook full of ordinary evidence.", targetOffsetDays: 365 },
    { title: "Cycle to the other side of the city", description: "Learn the roads, bring water, and take the long way back.", targetOffsetDays: 90, accomplishedOffsetDays: -24 },
    { title: "Learn enough Spanish to order dinner and chat", description: "Not perfection — just enough to be warm and understood at a table.", targetOffsetDays: 200 },
    { title: "Build a shelf that actually stays level", description: "Measure twice, make a mess, learn why the instructions exist.", targetOffsetDays: 60 },
    { title: "Send a handwritten letter once a month", description: "A page, a stamp, and the particular kindness of something slow.", targetOffsetDays: 365 },
    { title: "Visit the museum with no schedule", description: "Wander until something stops me, then stay with it for a while.", targetOffsetDays: 45, accomplishedOffsetDays: -16 },
    { title: "Practice guitar until the chords stop hurting", description: "Short sessions, patient fingers, and one song I can play all the way through.", targetOffsetDays: 150 },
    { title: "Make peace with early mornings", description: "Not every day — just often enough to see the city before it starts talking.", targetOffsetDays: 75 },
    { title: "Grow tomatoes in the sunniest corner", description: "A couple of plants, a cheap trellis, and the patience to wait for July.", targetOffsetDays: 160 },
    { title: "Put together a photo book of the last three years", description: "Print the good ones, include the imperfect ones, and write the dates on the back.", targetOffsetDays: 120 },
    { title: "Take a cold shower each morning for a month", description: "Thirty days of small discomfort, just to see what I learn about myself.", targetOffsetDays: 30, accomplishedOffsetDays: -35 },
    { title: "Cook a meal for friends without a recipe", description: "Trust the ingredients, keep it simple, and let everyone eat before it gets cold.", targetOffsetDays: 80 },
    { title: "Fix the squeaky door", description: "A tiny domestic victory that has been waiting far too long.", targetOffsetDays: 20, accomplishedOffsetDays: -4 },
    { title: "Walk the coastal path in one day", description: "Pack a sandwich, wear the good shoes, and stop often to look at the water.", targetOffsetDays: 110 },
    { title: "Keep a common-place book of good lines", description: "A sentence from a book, a receipt, a note from a friend. Things worth keeping close.", targetOffsetDays: 365 },
    { title: "Learn the names of the birds near the window", description: "Start with the obvious ones. Let the rest come slowly.", targetOffsetDays: 90 },
    { title: "Clean out the old hard drive", description: "Keep what matters, let go of the rest, and back up the things I would miss.", targetOffsetDays: 55 },
    { title: "Watch the sunrise from the rooftop", description: "One morning, one thermos, no alarm repeating until I finally get up.", targetOffsetDays: 40, accomplishedOffsetDays: -28 },
    { title: "Make a small map of favorite places", description: "Cafés, benches, bookshops, and the corner where the light lands at six.", targetOffsetDays: 70 },
    { title: "Finish the scarf before winter", description: "It is mostly done. The last rows just need an evening and some patience.", targetOffsetDays: 65 },
];

const MIRA_MILESTONES: MilestoneSeed[] = [
    { goal: 0, title: "Filled the first page before breakfast", description: "A small, unpolished paragraph about the light on the kitchen wall. It counted.", offsetDays: 120 },
    { goal: 0, title: "Wrote through a busy week", description: "Five mornings in a row, even when the sentences were tired.", offsetDays: 85 },
    { goal: 0, title: "Kept a notebook in my bag", description: "No more waiting for the perfect desk. Thoughts are easier to catch on the move.", offsetDays: 40 },
    { goal: 1, title: "Ran ten kilometers without stopping", description: "Slow, steady, and surprisingly calm toward the end.", offsetDays: 112 },
    { goal: 1, title: "Completed the half marathon", description: "The last kilometer hurt, but I kept going and laughed at the finish line.", offsetDays: 18 },
    { goal: 2, title: "Finished a short novel in one sitting", description: "It was the right book at the right time. I underlined six lines.", offsetDays: 95 },
    { goal: 2, title: "Started a reading notebook", description: "A page for each book, with the sentences I do not want to lose.", offsetDays: 52 },
    { goal: 3, title: "Made a loaf that rose properly", description: "The kitchen smelled like a bakery for an hour. I took a photograph before cutting it.", offsetDays: 77 },
    { goal: 3, title: "Baked without measuring the flour", description: "It felt less like a recipe and more like a conversation with the dough.", offsetDays: 21 },
    { goal: 4, title: "A long call on Sunday evening", description: "We talked about ordinary things for ninety minutes. Those are the good ones.", offsetDays: 64 },
    { goal: 5, title: "Cleared the kitchen shelf", description: "Three bags out, one beautiful space in. The cups finally have room.", offsetDays: 70 },
    { goal: 5, title: "Let go of old paperwork", description: "Kept only what mattered. It felt lighter than expected.", offsetDays: 31 },
    { goal: 6, title: "Swam in the lake at dawn", description: "Cold, clear, and completely worth the early alarm.", offsetDays: 42 },
    { goal: 7, title: "Opened a separate savings account", description: "A small name on a small account, and the trip suddenly felt real.", offsetDays: 130 },
    { goal: 7, title: "Reached the first savings target", description: "One-third of the way there. The coast is getting closer.", offsetDays: 48 },
    { goal: 8, title: "The basil survived a heatwave", description: "I watered it every evening and it forgave me for forgetting once.", offsetDays: 88 },
    { goal: 8, title: "Harvested the first handful of mint", description: "Used it in tea and felt absurdly proud.", offsetDays: 36 },
    { goal: 9, title: "A full week without bedtime scrolling", description: "The first three nights were hard. The last four were quiet and lovely.", offsetDays: 9 },
    { goal: 10, title: "Cooked a recipe from scratch", description: "Something with lentils, lemon, and far too much parsley. Delicious.", offsetDays: 62 },
    { goal: 11, title: "Finished the ceramic bowl", description: "A little uneven, completely mine. It now holds my keys.", offsetDays: 26 },
    { goal: 12, title: "Walked home by the river", description: "Twenty extra minutes and a sky worth slowing down for.", offsetDays: 54 },
    { goal: 13, title: "Finished the autumn playlist", description: "Fourteen songs, arranged exactly right for a grey afternoon.", offsetDays: 33 },
    { goal: 14, title: "Played the old song all the way through", description: "The chords were shaky, but the melody stayed.", offsetDays: 47 },
    { goal: 15, title: "Thirty days of good things", description: "A full page of small joys. I reread it on a difficult evening.", offsetDays: 29 },
    { goal: 16, title: "Hosted the birthday dinner", description: "Simple food, a long table, and everyone stayed until the candles burned low.", offsetDays: 6 },
    { goal: 17, title: "Took a portrait in the rain", description: "An umbrella, a blank wall, and a smile that made the whole frame work.", offsetDays: 58 },
    { goal: 18, title: "Sewed the missing button", description: "Ten minutes of work, years of wearing it left.", offsetDays: 12 },
    { goal: 19, title: "Spent an afternoon in the park", description: "A book, a blanket, and no checking the time until the light changed.", offsetDays: 15 },
];

const SOL_MILESTONES: MilestoneSeed[] = [
    { goal: 0, title: "Drew the cup on the kitchen table", description: "Its handle was odd and I liked it. The first of many small things.", offsetDays: 140 },
    { goal: 0, title: "Filled a whole sketchbook page", description: "Six tiny objects from one morning commute.", offsetDays: 96 },
    { goal: 0, title: "Sketched a stranger on the train", description: "Quick lines, then a quiet smile when they noticed.", offsetDays: 38 },
    { goal: 1, title: "Cycled across the bridge", description: "The wind was fierce and I felt about ten feet tall.", offsetDays: 112 },
    { goal: 1, title: "Reached the other side of the city", description: "Twenty-two kilometers, one flat tire, and a very good sandwich.", offsetDays: 24 },
    { goal: 2, title: "Ordered dinner entirely in Spanish", description: "The waiter understood me. I understood the dessert. A real milestone.", offsetDays: 101 },
    { goal: 2, title: "Had a ten-minute conversation", description: "Slow, imperfect, warm. Enough to keep going.", offsetDays: 44 },
    { goal: 3, title: "Cut the boards without splitting them", description: "Measure twice really is the whole trick.", offsetDays: 74 },
    { goal: 3, title: "Hung the shelf", description: "It is level. I checked three times and then stopped checking.", offsetDays: 19 },
    { goal: 4, title: "Sent the first letter", description: "Two pages, one stamp, and a small square of paper I found in a drawer.", offsetDays: 128 },
    { goal: 4, title: "Received a reply", description: "It arrived on a Tuesday and I read it twice before opening it properly.", offsetDays: 61 },
    { goal: 5, title: "Wandered the museum for three hours", description: "No map, no list. I stopped at a tiny painting and stayed a long time.", offsetDays: 16 },
    { goal: 6, title: "Played one chord cleanly", description: "It only took three weeks and a lot of patience from the neighbors.", offsetDays: 118 },
    { goal: 6, title: "Played the whole song", description: "Not perfectly, but from beginning to end without stopping.", offsetDays: 35 },
    { goal: 7, title: "Saw the city quiet", description: "Coffee at six, empty streets, and a sense that the day belonged to me.", offsetDays: 49 },
    { goal: 8, title: "Planted the tomato seedlings", description: "Four little pots on the sunniest windowsill.", offsetDays: 132 },
    { goal: 8, title: "The first fruit turned red", description: "Small, crooked, and the best thing I have grown.", offsetDays: 41 },
    { goal: 9, title: "Printed the photographs", description: "A shoebox of moments. Some blurry, all worth keeping.", offsetDays: 86 },
    { goal: 9, title: "Wrote the dates on the back", description: "It turns out I remember more when the pages tell me when I was there.", offsetDays: 23 },
    { goal: 10, title: "Finished thirty cold mornings", description: "The last one was still shocking. I did it anyway.", offsetDays: 35 },
    { goal: 11, title: "Cooked for six friends", description: "Soup, bread, and a chaotic table. Nobody asked for the recipe.", offsetDays: 57 },
    { goal: 12, title: "Fixed the squeaky door", description: "A drop of oil and the house is at peace again.", offsetDays: 4 },
    { goal: 13, title: "Walked half the coastal path", description: "Turned back at the headland with the tide coming in. The other half can wait.", offsetDays: 66 },
    { goal: 14, title: "Started the common-place book", description: "A notebook with a line from a poem on the first page.", offsetDays: 91 },
    { goal: 15, title: "Identified three birds at the window", description: "A blackbird, a tit, and something I am still pretending to know.", offsetDays: 39 },
    { goal: 16, title: "Cleared the old hard drive", description: "Found a folder of photographs I had forgotten. Kept all of it.", offsetDays: 28 },
    { goal: 17, title: "Watched the sunrise from the roof", description: "Thermos, blanket, and the city slowly turning gold.", offsetDays: 28 },
    { goal: 18, title: "Drew the map of favorite places", description: "Eleven marks, three of them cafés. I know exactly where to go now.", offsetDays: 14 },
    { goal: 19, title: "Finished the scarf", description: "The last rows took an evening. It is warm and slightly crooked.", offsetDays: 9 },
];

const MIRA_ENTRIES: { title: string; content: string }[] = [
    {
        title: "The light this morning",
        content:
            "The kitchen wall was bright before I had even made coffee. I stood there for a minute with the mug in my hand, watching the light move slowly across the tiles. It is strange how a morning can feel like a gift if I stop long enough to notice it.",
    },
    {
        title: "A note about slowing down",
        content:
            "I rushed through the whole day and then remembered, at the very end, that nothing was actually urgent. Tomorrow I want to leave a little more space between things. Not a grand change — just one breath before I answer, one pause before I leave the house.",
    },
    {
        title: "Sunday, after the call",
        content: "We talked about work and weather and the neighbor's dog, and somehow it was exactly what I needed. There is a kind of love that sounds like ordinary news. I want to remember to make more time for it.",
    },
    {
        title: "Rain on the window",
        content: "It rained all afternoon, steady and unremarkable. I made tea, read a chapter twice, and felt completely content. I used to think days like this were wasted. Now I think they might be the point.",
    },
    {
        title: "Ten kilometers",
        content: "Ran ten kilometers this morning. The first three felt awkward, the middle five felt easy, and the last two were mostly stubbornness. But I finished, and the shower afterward felt like a small celebration.",
    },
    { title: "The loaf", content: "Bread is patience made edible. I kept poking the dough when I should have left it alone, but the crust turned golden anyway. The apartment smelled like a place where someone lives well." },
    {
        title: "Small things from the walk",
        content: "A red bicycle leaning against a wall. Someone practicing violin in an open window. A dog asleep in a patch of sun. I took no photographs because I wanted to keep the afternoon in my eyes instead.",
    },
    {
        title: "A difficult evening",
        content:
            "I felt quiet and a little lost tonight, for no reason I can name. I cooked something simple, washed the dishes, and wrote this. That is all. It is enough to have marked the feeling without letting it become the whole story.",
    },
    { title: "Good things, number one", content: "The first basil leaf big enough to pick. I put it in a bowl of noodles and felt absurdly pleased with myself. Growth is slower than I want and more satisfying than I expected." },
    {
        title: "The book I finished",
        content:
            "I finished the novel on the train and sat still for two stations after the last page. It made me want to write more carefully and read more slowly. I underlined a sentence about attention and copied it into the back of this notebook.",
    },
    {
        title: "Before the half marathon",
        content: "Three days to go. I am trying not to overthink it. The training has been honest, the mornings have been cold, and I have shown up more often than I have missed. Whatever happens on Sunday, that part is already mine.",
    },
    {
        title: "After the half marathon",
        content: "I did it. The last kilometer hurt, but I kept going and laughed when I saw the finish line. There is a photograph of me with a paper cup of water and a look I do not recognize. I think it is pride.",
    },
    { title: "The apartment, slowly", content: "Cleared one shelf today. It took twenty minutes and changed the whole feeling of the kitchen. I am learning that a home does not need a makeover; it just needs a little less noise." },
    { title: "A Sunday without plans", content: "No errands, no errands, no errands. I kept writing it in the margin of the page like a instruction. In the end I walked to the market, bought flowers I did not need, and came home happy." },
    {
        title: "What I want to remember",
        content: "Not the big days. The in-between ones. A friend's laugh in a crowded room. Cold lake water at dawn. The sound of the door when everyone is finally home. These are the things I want to be able to reach for when I am old.",
    },
    {
        title: "On the piano",
        content:
            "Thirty minutes at the piano felt like thirty minutes of untangling something. The scales are still clumsy, but the old song is starting to sound like itself again. I stopped before I got frustrated, which might be the real progress.",
    },
    { title: "The dinner", content: "The table was too small and the candles were too tall, but everyone stayed late. Nobody noticed the soup was a little salty. I keep thinking about the sound of everyone talking at once." },
    {
        title: "A week without scrolling",
        content: "Seven nights without my phone in bed. The first two were restless. By the fourth I was sleeping better. By the seventh I had read thirty pages and remembered what it feels like to wake up before the alarm.",
    },
    { title: "The repaired sweater", content: "I sewed the loose seam and replaced the missing button. It took less time than deciding to do it. The sweater is back in rotation, warmer than before, if that is possible." },
    {
        title: "Notes from the park",
        content: "Spent the whole afternoon outside with a book I barely opened. I watched a dog chase leaves and an old man feed ducks with great seriousness. I want to have afternoons like this more often, without earning them.",
    },
];

const SOL_ENTRIES: { title: string; content: string }[] = [
    {
        title: "The cup",
        content:
            "Drew the cup on the kitchen table this morning. The handle was wrong, so I drew it again. The second one was wrong in a more interesting way. There is something good about paying attention to an object nobody usually looks at.",
    },
    {
        title: "On the bridge",
        content: "Cycled over the bridge with the wind pushing from behind. For a few seconds the hill felt easy and the whole city opened up. I remember thinking: this is what being alive feels like when you stop negotiating.",
    },
    {
        title: "A conversation in Spanish",
        content:
            "Ordered dinner without switching to English. The waiter asked a question I only half understood, and I answered with a sentence that was probably wrong but sounded confident. We both smiled. That is most of language, I think.",
    },
    {
        title: "The shelf",
        content: "The shelf is up and, against all odds, level. I put three books on it and stepped back like an idiot. There is a particular satisfaction in making something with your hands that does not immediately fall over.",
    },
    {
        title: "Museum afternoon",
        content: "Went to the museum with no plan. Spent twenty minutes in front of a tiny painting of a boat. I could not tell you the artist's name, but I remember the gray water and the feeling of being the only person in the room.",
    },
    { title: "Early, before the city", content: "Coffee at six. Empty streets. A bakery opening and the smell of warm bread spilling onto the pavement. I am beginning to understand why people guard the morning so fiercely." },
    { title: "The old guitar", content: "Fingers hurt, chords buzzed, and I kept going anyway. One chord finally sounded clean today — just one — and it was enough to make me want to come back tomorrow." },
    { title: "Letter number one", content: "Wrote a letter by hand because email has become too easy. Two pages about nothing important, which is exactly what I wanted to say. I hope it arrives on a dull day and makes it less dull." },
    {
        title: "Tomatoes",
        content:
            "Four small plants on the windowsill. I watered them too much at first, then too little, then found something like the right amount. There is a useful lesson in there somewhere, but right now I am just happy they are alive.",
    },
    {
        title: "Prints",
        content:
            "Printed the photographs from the last three years. Some are blurry, some are crooked, and a few are perfect in ways I did not notice at the time. When I wrote the dates on the back, the whole stack started to feel like a story.",
    },
    {
        title: "Thirty cold mornings",
        content: "The last cold shower was as shocking as the first. I expected to feel transformed. Instead I felt clean and slightly hungry. Still, I did something hard thirty times, and that fact is quietly useful.",
    },
    { title: "Dinner for friends", content: "Soup, bread, and too many chairs around a too-small table. I stopped worrying about the details when everyone started talking over each other. The best meals are mostly the people." },
    { title: "The squeaky door", content: "Fixed the squeaky door with one drop of oil. The house feels different now — calmer, more settled. It is amazing how long we can live with a small annoyance and how good it feels to end it." },
    {
        title: "Coastal path, half",
        content: "Walked to the headland and turned back when the tide started coming in. I did not finish the whole path, but I saw the water change color three times and found a perfect place to sit. That is enough for one day.",
    },
    { title: "Good lines", content: "Started a notebook for sentences I want to keep. The first one is from a poem about attention. The second is written on the back of a receipt. I like that they live together now." },
    { title: "Birds at the window", content: "I finally learned the names of three birds that visit the window. Naming them changed something — they are not background anymore. Now I look for them before I check the time." },
    {
        title: "The photograph on the roof",
        content: "Watched the sunrise from the roof with a thermos and a blanket. The city turned gold slowly, one building at a time. I did not take a photograph; some things are better kept as the version in my head.",
    },
    {
        title: "Favorite places",
        content: "Made a small map of the places I keep returning to. Three cafés, two benches, a bookshop, and a corner where the light lands at six. It turns out I have a much smaller world than I thought — and I like it.",
    },
    { title: "The scarf", content: "Finished the scarf before the first cold evening. It is a little crooked and one end is wider than the other. I wore it anyway, and it felt like being wrapped in a small, stubborn victory." },
    {
        title: "A sketch of the train",
        content: "Drew the inside of the train on the way home. The seats, the window, a stranger's coat. I used to think sketches needed to be good. Now I think they just need to be proof that I was looking.",
    },
];

function isoDaysAgo(days: number) {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString();
}

function dateInDays(days: number) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().slice(0, 10);
}

function withIndex(number: number, total: number) {
    return `${number.toString().padStart(2, "0")} / ${total.toString().padStart(2, "0")}`;
}

let seeding: Promise<void> | null = null;

export async function seedJournalData() {
    if (typeof window === "undefined") return;
    if (window.localStorage.getItem(SEED_FLAG)) return;
    if (seeding) return seeding;

    seeding = (async () => {
        const [userCount, goalCount, entryCount, accomplishmentCount] = await Promise.all([dexie.user.count(), dexie.goal.count(), dexie.entry.count(), dexie.accomplishment.count()]);

        if (goalCount || entryCount || accomplishmentCount) {
            window.localStorage.setItem(SEED_FLAG, "true");
            return;
        }

        if (userCount < SEED_USERS.length) await dexie.user.bulkPut(SEED_USERS);

        const goals: Goal[] = [];
        const entries: Entry[] = [];
        const accomplishments: Accomplishment[] = [];

        const plans = [
            { user: SEED_USERS[0], goals: MIRA_GOALS, milestones: MIRA_MILESTONES, entries: MIRA_ENTRIES },
            { user: SEED_USERS[1], goals: SOL_GOALS, milestones: SOL_MILESTONES, entries: SOL_ENTRIES },
        ];

        plans.forEach((plan, planIndex) => {
            const userId = plan.user.id;

            plan.goals.forEach((goal, index) => {
                const createdDaysAgo = 150 - index * 4 - planIndex * 3;
                const accomplishedAt = goal.accomplishedOffsetDays !== undefined ? isoDaysAgo(goal.accomplishedOffsetDays) : null;
                goals.push({
                    userId,
                    accomplishedAt,
                    deletedAt: null,
                    title: goal.title,
                    description: goal.description,
                    createdAt: isoDaysAgo(createdDaysAgo),
                    targetDate: dateInDays(goal.targetOffsetDays),
                    updatedAt: isoDaysAgo(Math.max(0, createdDaysAgo - 8)),
                    id: `seed-goal-${planIndex + 1}-${withIndex(index + 1, plan.goals.length).replace(" / ", "-")}`,
                });
            });

            plan.entries.forEach((entry, index) => {
                const daysAgo = 150 - index * 7 - planIndex * 2;
                entries.push({
                    userId,
                    deletedAt: null,
                    title: entry.title,
                    content: entry.content,
                    createdAt: isoDaysAgo(daysAgo),
                    updatedAt: isoDaysAgo(Math.max(0, daysAgo - 1)),
                    id: `seed-entry-${planIndex + 1}-${withIndex(index + 1, plan.entries.length).replace(" / ", "-")}`,
                });
            });

            plan.milestones.forEach((milestone, index) => {
                const goal = plan.goals[milestone.goal];
                if (!goal) return;

                const matchedGoalId = goals.find((item) => item.userId === userId && item.title === goal.title)?.id;
                if (!matchedGoalId) return;

                accomplishments.push({
                    userId,
                    deletedAt: null,
                    goalId: matchedGoalId,
                    title: milestone.title,
                    description: milestone.description,
                    createdAt: isoDaysAgo(milestone.offsetDays),
                    updatedAt: isoDaysAgo(Math.max(0, milestone.offsetDays - 1)),
                    id: `seed-accomplishment-${planIndex + 1}-${withIndex(index + 1, plan.milestones.length).replace(" / ", "-")}`,
                });
            });
        });

        await dexie.transaction("rw", dexie.user, dexie.goal, dexie.entry, dexie.accomplishment, async () => {
            await dexie.goal.bulkPut(goals);
            await dexie.entry.bulkPut(entries);
            await dexie.accomplishment.bulkPut(accomplishments);
        });

        window.localStorage.setItem(SEED_FLAG, "true");
    })();

    return seeding;
}
