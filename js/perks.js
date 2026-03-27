const PERK_DEFINITIONS = [
    {
        id: 'overclock',
        name: 'OVERCLOCK',
        rarity: 'COMMON',
        description: 'Fire rate up by one step.',
        maxStacks: 4,
        apply(game) {
            game.player.fireRate = Math.max(3, game.player.fireRate - 1);
        }
    },
    {
        id: 'impact-rounds',
        name: 'IMPACT ROUNDS',
        rarity: 'COMMON',
        description: 'Bullets deal +1 damage.',
        maxStacks: 3,
        apply(game) {
            game.player.bulletDamage += 1;
            game.player.bulletSize = Math.min(8, game.player.bulletSize + 0.5);
        }
    },
    {
        id: 'hull-plating',
        name: 'HULL PLATING',
        rarity: 'COMMON',
        description: 'Max HP +20 and repair 20.',
        maxStacks: 3,
        apply(game) {
            game.player.maxHealth += 20;
            game.player.heal(20);
        }
    },
    {
        id: 'afterburners',
        name: 'AFTERBURNERS',
        rarity: 'COMMON',
        description: 'Move faster and dodge easier.',
        maxStacks: 2,
        apply(game) {
            game.player.speed += 0.75;
        }
    },
    {
        id: 'score-drive',
        name: 'SCORE DRIVE',
        rarity: 'COMMON',
        description: 'Combat and survival score +15%.',
        maxStacks: 3,
        apply(game) {
            game.scoreMultiplier += 0.15;
        }
    },
    {
        id: 'twin-cannon',
        name: 'TWIN CANNON',
        rarity: 'RARE',
        description: 'Adds a second firing lane.',
        maxStacks: 1,
        apply(game) {
            game.player.shotCount = 2;
        }
    },
    {
        id: 'wide-array',
        name: 'WIDE ARRAY',
        rarity: 'RARE',
        description: 'Permanent 3-shot spread.',
        maxStacks: 1,
        apply(game) {
            game.player.baseSpreadCount = 3;
        }
    },
    {
        id: 'repair-drones',
        name: 'REPAIR DRONES',
        rarity: 'RARE',
        description: 'Passive repair after staying safe.',
        maxStacks: 2,
        apply(game) {
            game.player.regenInterval = game.player.regenInterval === 0
                ? 210
                : Math.max(90, game.player.regenInterval - 40);
            game.player.regenAmount += 1;
            game.player.regenCapRatio = Math.min(1, Math.max(0.5, game.player.regenCapRatio + 0.2));
            game.player.regenTimer = game.player.regenInterval;
        }
    },
    {
        id: 'combo-capacitor',
        name: 'COMBO CAPACITOR',
        rarity: 'RARE',
        description: 'Longer combo window and bigger chain gains.',
        maxStacks: 2,
        apply(game) {
            game.comboWindow += 45;
            game.comboStep = Math.min(0.35, game.comboStep + 0.05);
        }
    }
];

export function getPerkDefinition(id) {
    return PERK_DEFINITIONS.find((perk) => perk.id === id) || null;
}

export function rollPerkOffers(perkCounts, count = 3) {
    const available = PERK_DEFINITIONS.filter((perk) => (perkCounts[perk.id] || 0) < perk.maxStacks);
    const shuffled = [...available];

    for (let i = shuffled.length - 1; i > 0; i--) {
        const swapIndex = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[i]];
    }

    return shuffled.slice(0, Math.min(count, shuffled.length)).map((perk) => ({
        ...perk,
        currentStack: perkCounts[perk.id] || 0
    }));
}

export function listActivePerks(perkCounts) {
    return PERK_DEFINITIONS
        .filter((perk) => perkCounts[perk.id])
        .map((perk) => ({
            id: perk.id,
            name: perk.name,
            stacks: perkCounts[perk.id],
            rarity: perk.rarity
        }));
}
