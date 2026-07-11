/* Beépített tartalék-adatcsomag arra az esetre, ha a Riot Data Dragon nem
   érhető el (nincs hálózat / letiltott CDN). Csak jól ismert bajnokok,
   megbízható alap-attribútumokkal. Normál használatban az oldal mindig az
   élő, legfrissebb patch-adatokból dolgozik — ez itt csak vészmegoldás,
   ezért az approximate jelző kikapcsolja a statisztika-trivia kategóriákat
   (mozgási sebesség, Riot-nehézség). */

export const FALLBACK_VERSION = 'offline';

// c(id, név, címkék, erőforrás, támadótáv, mozgási seb., fizikai, varázs, nehézség)
function c(id, name, tags, partype, attackRange, moveSpeed, attack, magic, riotDifficulty) {
  return { id, name, title: '', tags, partype, attackRange, moveSpeed, attack, magic, riotDifficulty };
}

export const FALLBACK_CHAMPIONS = [
  // — Mana-használók —
  c('Ahri', 'Ahri', ['Mage', 'Assassin'], 'Mana', 550, 330, 3, 8, 5),
  c('Amumu', 'Amumu', ['Tank', 'Mage'], 'Mana', 125, 335, 2, 8, 3),
  c('Anivia', 'Anivia', ['Mage', 'Support'], 'Mana', 600, 325, 1, 10, 10),
  c('Annie', 'Annie', ['Mage'], 'Mana', 625, 335, 2, 10, 3),
  c('Ashe', 'Ashe', ['Marksman', 'Support'], 'Mana', 600, 325, 7, 2, 4),
  c('Blitzcrank', 'Blitzcrank', ['Tank', 'Fighter'], 'Mana', 125, 325, 4, 5, 4),
  c('Brand', 'Brand', ['Mage'], 'Mana', 550, 340, 2, 9, 4),
  c('Caitlyn', 'Caitlyn', ['Marksman'], 'Mana', 650, 325, 8, 2, 6),
  c('Darius', 'Darius', ['Fighter', 'Tank'], 'Mana', 175, 340, 9, 1, 2),
  c('Diana', 'Diana', ['Fighter', 'Mage'], 'Mana', 150, 345, 4, 8, 4),
  c('Draven', 'Draven', ['Marksman'], 'Mana', 550, 330, 9, 1, 8),
  c('Ekko', 'Ekko', ['Assassin', 'Mage'], 'Mana', 125, 340, 5, 8, 8),
  c('Ezreal', 'Ezreal', ['Marksman', 'Mage'], 'Mana', 550, 325, 7, 6, 7),
  c('Fizz', 'Fizz', ['Assassin', 'Fighter'], 'Mana', 175, 335, 4, 8, 6),
  c('Galio', 'Galio', ['Tank', 'Mage'], 'Mana', 150, 335, 1, 9, 5),
  c('Gragas', 'Gragas', ['Fighter', 'Mage'], 'Mana', 125, 330, 4, 8, 5),
  c('Janna', 'Janna', ['Support', 'Mage'], 'Mana', 550, 325, 2, 9, 7),
  c('JarvanIV', 'Jarvan IV', ['Tank', 'Fighter'], 'Mana', 175, 340, 8, 3, 5),
  c('Jinx', 'Jinx', ['Marksman'], 'Mana', 525, 325, 9, 2, 6),
  c('Karma', 'Karma', ['Mage', 'Support'], 'Mana', 525, 335, 1, 9, 5),
  c('Kassadin', 'Kassadin', ['Assassin', 'Mage'], 'Mana', 150, 335, 3, 9, 8),
  c('Leona', 'Leona', ['Tank', 'Support'], 'Mana', 125, 335, 4, 5, 4),
  c('Lissandra', 'Lissandra', ['Mage'], 'Mana', 550, 325, 2, 10, 6),
  c('Lucian', 'Lucian', ['Marksman'], 'Mana', 500, 335, 8, 2, 6),
  c('Lulu', 'Lulu', ['Support', 'Mage'], 'Mana', 550, 330, 3, 9, 5),
  c('Lux', 'Lux', ['Mage', 'Support'], 'Mana', 550, 330, 2, 10, 5),
  c('Malphite', 'Malphite', ['Tank', 'Fighter'], 'Mana', 125, 335, 5, 7, 2),
  c('MissFortune', 'Miss Fortune', ['Marksman'], 'Mana', 550, 325, 8, 4, 1),
  c('Morgana', 'Morgana', ['Mage', 'Support'], 'Mana', 450, 335, 1, 9, 1),
  c('Nami', 'Nami', ['Support', 'Mage'], 'Mana', 550, 335, 2, 9, 5),
  c('Nasus', 'Nasus', ['Fighter', 'Tank'], 'Mana', 125, 350, 8, 5, 6),
  c('Nautilus', 'Nautilus', ['Tank', 'Fighter'], 'Mana', 175, 325, 5, 6, 6),
  c('Orianna', 'Orianna', ['Mage', 'Support'], 'Mana', 525, 325, 2, 9, 7),
  c('Pantheon', 'Pantheon', ['Fighter', 'Assassin'], 'Mana', 175, 345, 9, 1, 4),
  c('Ryze', 'Ryze', ['Mage', 'Fighter'], 'Mana', 550, 340, 2, 10, 7),
  c('Sejuani', 'Sejuani', ['Tank', 'Fighter'], 'Mana', 150, 340, 5, 6, 4),
  c('Singed', 'Singed', ['Tank', 'Fighter'], 'Mana', 125, 345, 3, 8, 5),
  c('Sivir', 'Sivir', ['Marksman'], 'Mana', 500, 335, 9, 1, 4),
  c('Sona', 'Sona', ['Support', 'Mage'], 'Mana', 550, 325, 2, 9, 4),
  c('Soraka', 'Soraka', ['Support', 'Mage'], 'Mana', 550, 325, 1, 9, 3),
  c('Swain', 'Swain', ['Mage', 'Fighter'], 'Mana', 525, 335, 2, 9, 8),
  c('Syndra', 'Syndra', ['Mage'], 'Mana', 550, 330, 2, 10, 8),
  c('Thresh', 'Thresh', ['Support', 'Fighter'], 'Mana', 450, 330, 5, 6, 7),
  c('Tristana', 'Tristana', ['Marksman', 'Assassin'], 'Mana', 525, 325, 9, 1, 4),
  c('TwistedFate', 'Twisted Fate', ['Mage'], 'Mana', 525, 330, 4, 8, 9),
  c('Twitch', 'Twitch', ['Marksman', 'Assassin'], 'Mana', 550, 330, 9, 3, 6),
  c('Varus', 'Varus', ['Marksman', 'Mage'], 'Mana', 575, 330, 7, 5, 2),
  c('Veigar', 'Veigar', ['Mage'], 'Mana', 550, 340, 2, 10, 7),
  c('Viktor', 'Viktor', ['Mage'], 'Mana', 525, 335, 2, 10, 9),
  c('Xerath', 'Xerath', ['Mage'], 'Mana', 525, 340, 1, 10, 8),
  c('Ziggs', 'Ziggs', ['Mage'], 'Mana', 550, 325, 2, 9, 4),
  c('Zilean', 'Zilean', ['Support', 'Mage'], 'Mana', 550, 335, 2, 9, 6),
  c('Zyra', 'Zyra', ['Mage', 'Support'], 'Mana', 575, 340, 2, 9, 7),

  // — Energia-használók —
  c('Akali', 'Akali', ['Assassin'], 'Energia', 125, 345, 5, 8, 7),
  c('Kennen', 'Kennen', ['Mage', 'Marksman'], 'Energia', 550, 335, 4, 8, 4),
  c('LeeSin', 'Lee Sin', ['Fighter', 'Assassin'], 'Energia', 125, 345, 8, 3, 6),
  c('Shen', 'Shen', ['Tank'], 'Energia', 125, 340, 3, 4, 3),
  c('Zed', 'Zed', ['Assassin'], 'Energia', 125, 345, 9, 1, 7),

  // — Erőforrás nélkül —
  c('Garen', 'Garen', ['Fighter', 'Tank'], 'Nincs', 175, 340, 8, 1, 1),
  c('Katarina', 'Katarina', ['Assassin', 'Mage'], 'Nincs', 125, 335, 4, 9, 8),
  c('Riven', 'Riven', ['Fighter', 'Assassin'], 'Nincs', 125, 340, 9, 1, 8),
  c('Viego', 'Viego', ['Assassin', 'Fighter'], 'Nincs', 200, 345, 8, 2, 5),

  // — Düh (Fury/Rage) —
  c('Renekton', 'Renekton', ['Fighter', 'Tank'], 'Düh', 125, 345, 8, 2, 3),
  c('Shyvana', 'Shyvana', ['Fighter', 'Tank'], 'Düh', 125, 350, 7, 5, 4),
  c('Tryndamere', 'Tryndamere', ['Fighter', 'Assassin'], 'Düh', 125, 345, 10, 2, 5),

  // — Áramlás —
  c('Yasuo', 'Yasuo', ['Fighter', 'Assassin'], 'Áramlás', 175, 345, 9, 2, 10),
  c('Yone', 'Yone', ['Assassin', 'Fighter'], 'Áramlás', 175, 345, 7, 5, 8),
];
