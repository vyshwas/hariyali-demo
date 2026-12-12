/* Product details shown on the product page (buyer app) and used by the nursery app.
   General plant-care knowledge, written plainly; not advice for a specific plant. Load after market-data.js.
   Each plant: names, description, facts (category, type, flowering, pets), care, fun facts, common problems.
   Each planter / soil: description and specification rows. */
(function () {
  var D = HD;

  D.info = {
    snake: {
      names: ['Sansevieria', "Mother-in-law's tongue", "Viper's bowstring hemp"],
      latin: 'Dracaena trifasciata (formerly Sansevieria trifasciata)',
      about: 'Called snake plant for its upright, sword-shaped leaves, and mother-in-law\'s tongue for their sharp edges. The leaves are thick and fleshy, deep green with light grey-green bands. It stores water in its leaves, so it copes with missed waterings, low light and air conditioning.',
      facts: [['Category', 'Houseplant'], ['Plant type', 'Evergreen, succulent-like'], ['Flowering', 'Rarely indoors'], ['Pets', 'Mildly toxic to cats and dogs if chewed']],
      care: [
        ['Watering', 'When the soil is dry all the way down, about every 2 to 3 weeks. Less in winter.'],
        ['Light', 'Low to bright indirect light. Avoid harsh afternoon sun.'],
        ['Soil', 'Well-draining mix, such as potting mix with sand or cocopeat.'],
        ['Pruning', 'Cut damaged leaves at the base with a clean blade.'],
        ['Propagation', 'Divide the clump, or root leaf cuttings in soil or water.'],
        ['Repotting', 'Every 3 to 5 years, or when roots crowd the pot.']
      ],
      fun: [
        'One of the plants included in NASA\'s 1989 Clean Air Study.',
        'It opens its pores at night to save water, like many desert plants.',
        'Older plants sometimes send up a stalk of small, sweet-smelling flowers.',
        'Its leaf fibres were once used to make bowstrings and rope.'
      ],
      issues: [
        ['Root rot', 'The most common problem, caused by watering too often. Leaves turn soft and mushy at the base.'],
        ['Roots dying back', 'Soil that stays wet has no air for the roots and lets soil fungus grow.'],
        ['Leaf spots', 'Fungal problems such as red leaf spot and southern blight, usually in damp, crowded conditions.'],
        ['Curling leaves', 'Often thirst, or pests such as thrips or mites. Check under the leaves.']
      ]
    },
    zz: {
      names: ['Zanzibar gem', 'Emerald palm', 'ZZ'],
      latin: 'Zamioculcas zamiifolia',
      about: 'Glossy, dark green leaves on upright stems that grow from thick underground stems (rhizomes) which store water. It handles low light and long gaps between waterings better than almost any houseplant.',
      facts: [['Category', 'Houseplant'], ['Plant type', 'Evergreen'], ['Flowering', 'Rarely indoors'], ['Pets', 'Toxic to cats and dogs if chewed']],
      care: [
        ['Watering', 'When the soil is completely dry, about every 2 to 3 weeks.'],
        ['Light', 'Low to bright indirect light. Grows faster with more light.'],
        ['Soil', 'Well-draining potting mix. A clay pot helps it dry out.'],
        ['Pruning', 'Remove yellow stems at the base.'],
        ['Propagation', 'Divide the rhizomes, or root single leaves in soil (slow).'],
        ['Repotting', 'Every 2 to 3 years, when rhizomes press against the pot.']
      ],
      fun: [
        'The thick rhizomes can keep the plant going for weeks without water.',
        'Its shiny leaves look almost artificial, which is why people often touch them to check.',
        'It is in the same family as the peace lily and the money plant.',
        'New stems come up curled and slowly unfold.'
      ],
      issues: [
        ['Yellow leaves', 'Usually too much water. Let the soil dry fully before watering again.'],
        ['Root rot', 'Rhizomes turn soft in soil that stays wet.'],
        ['Leaning, stretched stems', 'Too little light. Move it closer to a window.'],
        ['Brown tips', 'Dry air or a sudden change in watering.']
      ]
    },
    aglaonema: {
      names: ['Chinese evergreen', 'Aglaonema', 'Lucky plant'],
      latin: 'Aglaonema (many varieties)',
      about: 'Broad leaves patterned in green, silver, pink or red, depending on the variety. It brings colour to rooms with medium light and stays compact.',
      facts: [['Category', 'Houseplant'], ['Plant type', 'Evergreen'], ['Flowering', 'Occasionally, small and hidden'], ['Pets', 'Toxic to cats and dogs if chewed']],
      care: [
        ['Watering', 'When the top 2 to 3 cm of soil is dry, about once a week.'],
        ['Light', 'Medium indirect light. Red and pink types need a little more light.'],
        ['Soil', 'Airy, well-draining potting mix.'],
        ['Pruning', 'Pinch off flower stalks and yellow leaves to keep it bushy.'],
        ['Propagation', 'Divide the clump or root stem cuttings in water.'],
        ['Repotting', 'Every 2 to 3 years, in spring.']
      ],
      fun: [
        'In parts of Asia it is given as a plant that brings good luck.',
        'The colourful types come from growers crossing varieties for decades.',
        'It grows slowly, so it keeps its shape for a long time.',
        'It dislikes cold air more than it dislikes low light.'
      ],
      issues: [
        ['Yellow lower leaves', 'Too much water, or simply old leaves dropping.'],
        ['Brown, crisp edges', 'Cold draughts, direct air conditioning or dry air.'],
        ['Mealybugs', 'White cottony spots where leaves meet stems. Wipe off with soapy water.'],
        ['Faded colour', 'Too little light for a coloured variety.']
      ]
    },
    peacelily: {
      names: ['Peace lily', 'White sails', 'Spath'],
      latin: 'Spathiphyllum',
      about: 'Dark green leaves with white, sail-like flowers that rise above them. It droops visibly when thirsty and perks up within hours of watering, so it tells you when it needs water.',
      facts: [['Category', 'Houseplant'], ['Plant type', 'Evergreen'], ['Flowering', 'Yes, white flowers'], ['Pets', 'Toxic to cats and dogs if chewed']],
      care: [
        ['Watering', 'When the top 2 to 3 cm of soil is dry, or when leaves start to droop.'],
        ['Light', 'Low to medium indirect light. More light means more flowers.'],
        ['Soil', 'Moisture-holding but well-draining potting mix.'],
        ['Pruning', 'Cut finished flowers and yellow leaves at the base.'],
        ['Propagation', 'Divide the clump when repotting.'],
        ['Repotting', 'Every 1 to 2 years, when roots fill the pot.']
      ],
      fun: [
        'The white "flower" is a leaf-like sheath wrapped around the real tiny flowers.',
        'One of the plants included in NASA\'s 1989 Clean Air Study.',
        'It is not a true lily; it is related to the money plant.',
        'Flowers turn green as they age before fading.'
      ],
      issues: [
        ['Brown leaf tips', 'Dry air or salts from tap water. Use filtered or rested water.'],
        ['Yellow leaves', 'Usually overwatering, sometimes old leaves.'],
        ['No flowers', 'Too little light. Move it to a brighter spot without direct sun.'],
        ['Root rot', 'Soil that stays soggy. Make sure the pot drains.']
      ]
    },
    pothos: {
      names: ['Money plant', "Devil's ivy", 'Marble Queen'],
      latin: "Epipremnum aureum 'Marble Queen'",
      about: 'A trailing vine with heart-shaped leaves streaked in cream and green. Known in India as the money plant. It grows quickly, trails from shelves or climbs a moss pole, and roots easily in water.',
      facts: [['Category', 'Houseplant'], ['Plant type', 'Evergreen climber'], ['Flowering', 'No, not indoors'], ['Pets', 'Toxic to cats and dogs if chewed']],
      care: [
        ['Watering', 'When the top 2 to 3 cm of soil is dry, about once a week.'],
        ['Light', 'Bright indirect light keeps the cream patterns. Copes with medium light.'],
        ['Soil', 'Any well-draining potting mix.'],
        ['Pruning', 'Trim long vines to make it fuller; cuttings can be rooted.'],
        ['Propagation', 'Stem cuttings with a node root in water in 2 to 3 weeks.'],
        ['Repotting', 'Every 1 to 2 years.']
      ],
      fun: [
        'It is called the money plant in India and often kept for good luck.',
        'In the wild its leaves can grow larger than a dinner plate.',
        'A cutting in a glass of water can live for months.',
        'It is in the same family as the ZZ plant and the peace lily.'
      ],
      issues: [
        ['Losing its cream colour', 'Too little light. Leaves turn plain green.'],
        ['Yellow leaves', 'Overwatering, or soil that does not drain.'],
        ['Brown spots', 'Usually root rot from wet soil, sometimes sunburn.'],
        ['Mealybugs and mites', 'Check where leaves meet stems; wipe with soapy water.']
      ]
    },
    fiddle: {
      names: ['Fiddle-leaf fig', 'Banjo fig', 'Ficus lyrata'],
      latin: 'Ficus lyrata',
      about: 'Large, violin-shaped leaves on an upright stem. A tall statement plant for a bright corner. It likes a steady routine and can drop leaves after a move or a cold draught.',
      facts: [['Category', 'Houseplant'], ['Plant type', 'Evergreen tree'], ['Flowering', 'No, not indoors'], ['Pets', 'Toxic to cats and dogs; sap can irritate skin']],
      care: [
        ['Watering', 'When the top 5 cm of soil is dry, about once a week. Water deeply.'],
        ['Light', 'Bright indirect light, with some gentle morning sun.'],
        ['Soil', 'Rich, well-draining potting mix.'],
        ['Pruning', 'Cut the top to make it branch; wear gloves for the sap.'],
        ['Propagation', 'Stem cuttings or air layering.'],
        ['Repotting', 'Every 1 to 2 years while young, then refresh the top soil.']
      ],
      fun: [
        'In the wild it grows into a tree over 10 metres tall.',
        'It turns its leaves towards the light, so rotate it now and then.',
        'Wiping the big leaves helps it catch more light.',
        'It is a fig, related to the banyan and peepal.'
      ],
      issues: [
        ['Dropping leaves', 'A move, a cold draught or a sudden change in light.'],
        ['Brown spots in the middle of leaves', 'Usually root rot from overwatering.'],
        ['Brown, dry edges', 'Too little water or very dry air.'],
        ['Spider mites', 'Fine webbing under leaves; wash leaves and raise humidity.']
      ]
    },

    /* Planters and soil */
    'pot-terracotta': {
      about: 'A classic baked-clay pot. Clay breathes, so soil dries faster: good for snake plants, ZZ plants and anything that dislikes wet roots.',
      spec: [['Material', 'Baked clay (terracotta)'], ['Size', '6 inches (15 cm) across'], ['Drainage hole', 'Yes'], ['Best for', 'Snake plant, ZZ plant, succulents'], ['Tip', 'Soak in water for an hour before first use.']]
    },
    'pot-ceramic': {
      about: 'A glazed ceramic planter for a table or shelf. Heavier and steadier than plastic, and it holds moisture longer than clay.',
      spec: [['Material', 'Glazed stoneware'], ['Size', '5 inches (13 cm) across'], ['Drainage hole', 'Yes'], ['Best for', 'Small aglaonema, pothos, table plants'], ['Tip', 'Use a saucer indoors to protect furniture.']]
    },
    'pot-plastic': {
      about: 'A light, reusable nursery pot with several drainage holes. Slip it inside a decorative planter, or use it as is.',
      spec: [['Material', 'Recycled plastic'], ['Size', '6 inches (15 cm) across'], ['Drainage holes', 'Yes, several'], ['Best for', 'Repotting, balconies, growing on'], ['Tip', 'Easy to lift out of a decorative pot for watering.']]
    },
    'soil-mix': {
      about: 'Ready-to-use potting mix for indoor plants. Light and well-draining, so roots get air as well as water.',
      spec: [['Contents', 'Garden soil, cocopeat, compost and perlite'], ['Weight', '5 kg'], ['Best for', 'Most houseplants'], ['Covers', 'About 3 to 4 medium pots'], ['Tip', 'Mix in extra sand for snake plants and succulents.']]
    },
    'soil-vermi': {
      about: 'Vermicompost (worm castings): a gentle organic fertiliser that improves soil and feeds plants slowly.',
      spec: [['Contents', 'Sieved worm castings'], ['Weight', '2 kg'], ['How to use', 'One to two handfuls per pot every 1 to 2 months'], ['Best for', 'All plants'], ['Tip', 'Mix into the top layer of soil, then water.']]
    }
  };
})();
