'use strict';
// Données statiques : muscles, équipements, exercices, aliments, rangs, badges.

const MUSCLES = {
  chest: 'Pectoraux', back: 'Dos', shoulders: 'Épaules', biceps: 'Biceps',
  triceps: 'Triceps', forearms: 'Avant-bras', traps: 'Trapèzes', abs: 'Abdos',
  quads: 'Quadriceps', hamstrings: 'Ischios', glutes: 'Fessiers', calves: 'Mollets'
};

const EQUIP = { barre: 'Barre', machine: 'Machine', poulie: 'Poulie', halteres: 'Haltères', pdc: 'Poids du corps' };

// Ce que chaque profil d'équipement autorise
const EQUIP_PROFILES = {
  gym: { label: 'Salle complète', desc: 'Barres, machines, poulies', allow: ['barre', 'machine', 'poulie', 'halteres', 'pdc'] },
  dumbbell: { label: 'Quelques haltères', desc: 'Haltères + poids du corps', allow: ['halteres', 'pdc'] },
  bodyweight: { label: 'Poids du corps', desc: 'Aucun matériel', allow: ['pdc'] }
};

// id, n = nom, p = muscles principaux, s = secondaires, eq = équipement, c = polyarticulaire, st = étapes
const EXERCISES = [
  // Pectoraux
  { id: 'bench', n: 'Développé couché barre', p: ['chest'], s: ['triceps', 'shoulders'], eq: 'barre', c: 1, st: ['Allonge-toi, omoplates serrées, pieds au sol.', 'Descends la barre au milieu de la poitrine en contrôlant.', 'Pousse jusqu\'à bras tendus sans décoller les fesses.'] },
  { id: 'incline-db', n: 'Développé incliné haltères', p: ['chest'], s: ['shoulders', 'triceps'], eq: 'halteres', c: 1, st: ['Banc incliné à 30°, haltères au-dessus des épaules.', 'Descends les coudes à environ 45° du buste.', 'Pousse en rapprochant légèrement les haltères.'] },
  { id: 'db-bench', n: 'Développé couché haltères', p: ['chest'], s: ['triceps', 'shoulders'], eq: 'halteres', c: 1, st: ['Allongé, haltères tenus au-dessus de la poitrine.', 'Descends jusqu\'à sentir l\'étirement des pecs.', 'Remonte en expirant.'] },
  { id: 'chest-press', n: 'Presse pectoraux machine', p: ['chest'], s: ['triceps'], eq: 'machine', c: 1, st: ['Règle le siège : poignées à hauteur de poitrine.', 'Pousse sans verrouiller les coudes.', 'Reviens lentement.'] },
  { id: 'cable-fly', n: 'Écarté à la poulie', p: ['chest'], s: [], eq: 'poulie', c: 0, st: ['Poulies hautes, un pas en avant.', 'Ramène les mains devant toi, bras légèrement fléchis.', 'Ouvre lentement jusqu\'à l\'étirement.'] },
  { id: 'db-fly', n: 'Écarté couché haltères', p: ['chest'], s: [], eq: 'halteres', c: 0, st: ['Allongé, bras au-dessus de la poitrine.', 'Ouvre en arc de cercle, coudes souples.', 'Referme en serrant les pecs.'] },
  { id: 'pushup', n: 'Pompes', p: ['chest'], s: ['triceps', 'shoulders', 'abs'], eq: 'pdc', c: 1, st: ['Mains un peu plus larges que les épaules, corps gainé.', 'Descends la poitrine près du sol.', 'Pousse en gardant le corps aligné.'] },
  { id: 'dips', n: 'Dips', p: ['chest', 'triceps'], s: ['shoulders'], eq: 'pdc', c: 1, st: ['En appui sur les barres, bras tendus.', 'Descends en penchant le buste vers l\'avant.', 'Remonte jusqu\'à bras tendus.'] },
  // Dos
  { id: 'pullup', n: 'Tractions', p: ['back'], s: ['biceps', 'forearms'], eq: 'pdc', c: 1, st: ['Suspends-toi, prise un peu plus large que les épaules.', 'Tire la poitrine vers la barre.', 'Redescends bras tendus en contrôlant.'] },
  { id: 'lat-pulldown', n: 'Tirage vertical', p: ['back'], s: ['biceps'], eq: 'poulie', c: 1, st: ['Assis, cuisses bloquées, prise large.', 'Tire la barre vers le haut de la poitrine.', 'Remonte lentement.'] },
  { id: 'bb-row', n: 'Rowing barre', p: ['back'], s: ['biceps', 'traps'], eq: 'barre', c: 1, st: ['Buste penché à 45°, dos plat.', 'Tire la barre vers le nombril.', 'Redescends sans arrondir le dos.'] },
  { id: 'db-row', n: 'Rowing haltère un bras', p: ['back'], s: ['biceps'], eq: 'halteres', c: 1, st: ['Une main et un genou sur le banc.', 'Tire l\'haltère vers la hanche.', 'Descends bras tendu.'] },
  { id: 'cable-row', n: 'Tirage horizontal poulie', p: ['back'], s: ['biceps', 'traps'], eq: 'poulie', c: 1, st: ['Assis, dos droit, bras tendus.', 'Tire la poignée vers le ventre.', 'Serre les omoplates puis relâche.'] },
  { id: 'deadlift', n: 'Soulevé de terre', p: ['back', 'hamstrings', 'glutes'], s: ['traps', 'forearms'], eq: 'barre', c: 1, st: ['Barre au-dessus du milieu du pied, dos plat.', 'Pousse dans le sol et tends les hanches.', 'Repose la barre en gardant le dos neutre.'] },
  { id: 'inverted-row', n: 'Rowing inversé', p: ['back'], s: ['biceps'], eq: 'pdc', c: 1, st: ['Sous une barre basse ou une table solide.', 'Tire la poitrine vers la barre, corps gainé.', 'Redescends lentement.'] },
  { id: 'db-pullover', n: 'Pull-over haltère', p: ['back'], s: ['chest'], eq: 'halteres', c: 0, st: ['Allongé, haltère tenu à deux mains au-dessus.', 'Descends derrière la tête, bras légèrement fléchis.', 'Ramène au-dessus de la poitrine.'] },
  // Épaules
  { id: 'ohp', n: 'Développé militaire barre', p: ['shoulders'], s: ['triceps', 'traps'], eq: 'barre', c: 1, st: ['Debout, barre sur le haut de la poitrine.', 'Pousse au-dessus de la tête, fessiers serrés.', 'Redescends en contrôlant.'] },
  { id: 'db-press', n: 'Développé épaules haltères', p: ['shoulders'], s: ['triceps'], eq: 'halteres', c: 1, st: ['Assis, haltères à hauteur des oreilles.', 'Pousse vers le haut.', 'Redescends jusqu\'aux oreilles.'] },
  { id: 'machine-press', n: 'Développé épaules machine', p: ['shoulders'], s: ['triceps'], eq: 'machine', c: 1, st: ['Règle le siège : poignées à hauteur d\'épaules.', 'Pousse sans cambrer.', 'Reviens lentement.'] },
  { id: 'lateral', n: 'Élévations latérales', p: ['shoulders'], s: [], eq: 'halteres', c: 0, st: ['Debout, haltères le long du corps.', 'Monte les bras sur les côtés jusqu\'aux épaules.', 'Redescends lentement.'] },
  { id: 'cable-lateral', n: 'Élévation latérale poulie', p: ['shoulders'], s: [], eq: 'poulie', c: 0, st: ['Poulie basse, poignée dans la main opposée.', 'Monte le bras sur le côté.', 'Redescends en contrôlant.'] },
  { id: 'rear-fly', n: 'Oiseau haltères', p: ['shoulders'], s: ['traps'], eq: 'halteres', c: 0, st: ['Buste penché, haltères sous la poitrine.', 'Ouvre les bras sur les côtés.', 'Serre les omoplates puis redescends.'] },
  { id: 'face-pull', n: 'Face pull', p: ['shoulders'], s: ['traps'], eq: 'poulie', c: 0, st: ['Corde à hauteur du visage.', 'Tire vers le front en écartant les mains.', 'Reviens lentement.'] },
  { id: 'pike-pushup', n: 'Pompes piquées', p: ['shoulders'], s: ['triceps'], eq: 'pdc', c: 1, st: ['Hanches hautes, corps en V inversé.', 'Descends la tête vers le sol.', 'Pousse pour remonter.'] },
  // Biceps
  { id: 'bb-curl', n: 'Curl barre', p: ['biceps'], s: ['forearms'], eq: 'barre', c: 0, st: ['Debout, prise en supination.', 'Monte la barre sans bouger les coudes.', 'Redescends lentement.'] },
  { id: 'db-curl', n: 'Curl haltères', p: ['biceps'], s: ['forearms'], eq: 'halteres', c: 0, st: ['Haltères le long du corps, paumes vers l\'avant.', 'Fléchis les coudes.', 'Redescends en contrôlant.'] },
  { id: 'hammer', n: 'Curl marteau', p: ['biceps', 'forearms'], s: [], eq: 'halteres', c: 0, st: ['Paumes face à face.', 'Monte les haltères en gardant les coudes fixes.', 'Redescends lentement.'] },
  { id: 'cable-curl', n: 'Curl poulie', p: ['biceps'], s: [], eq: 'poulie', c: 0, st: ['Poulie basse, barre droite.', 'Fléchis les coudes.', 'Redescends en résistant.'] },
  { id: 'chinup', n: 'Tractions supination', p: ['biceps', 'back'], s: [], eq: 'pdc', c: 1, st: ['Prise serrée, paumes vers toi.', 'Monte le menton au-dessus de la barre.', 'Redescends bras tendus.'] },
  // Triceps
  { id: 'pushdown', n: 'Extension triceps corde', p: ['triceps'], s: [], eq: 'poulie', c: 0, st: ['Coudes collés au corps.', 'Pousse la corde vers le bas en écartant.', 'Remonte lentement.'] },
  { id: 'oh-ext', n: 'Extension nuque haltère', p: ['triceps'], s: [], eq: 'halteres', c: 0, st: ['Haltère tenu à deux mains au-dessus de la tête.', 'Descends derrière la nuque.', 'Tends les bras.'] },
  { id: 'skull', n: 'Barre au front', p: ['triceps'], s: [], eq: 'barre', c: 0, st: ['Allongé, barre au-dessus du visage.', 'Fléchis les coudes vers le front.', 'Tends les bras.'] },
  { id: 'diamond', n: 'Pompes diamant', p: ['triceps'], s: ['chest'], eq: 'pdc', c: 1, st: ['Mains rapprochées sous la poitrine.', 'Descends coudes le long du corps.', 'Pousse.'] },
  { id: 'bench-dips', n: 'Dips sur banc', p: ['triceps'], s: ['shoulders'], eq: 'pdc', c: 0, st: ['Mains sur un banc derrière toi.', 'Descends en fléchissant les coudes.', 'Remonte.'] },
  // Quadriceps
  { id: 'squat', n: 'Squat barre', p: ['quads', 'glutes'], s: ['hamstrings', 'abs'], eq: 'barre', c: 1, st: ['Barre sur les trapèzes, pieds largeur d\'épaules.', 'Descends hanches en arrière, genoux dans l\'axe.', 'Remonte en poussant dans le sol.'] },
  { id: 'leg-press', n: 'Presse à cuisses', p: ['quads'], s: ['glutes'], eq: 'machine', c: 1, st: ['Pieds largeur d\'épaules sur la plateforme.', 'Descends jusqu\'à 90°.', 'Pousse sans verrouiller les genoux.'] },
  { id: 'goblet', n: 'Goblet squat', p: ['quads', 'glutes'], s: ['abs'], eq: 'halteres', c: 1, st: ['Haltère contre la poitrine.', 'Descends entre les talons.', 'Remonte buste droit.'] },
  { id: 'lunge', n: 'Fentes haltères', p: ['quads', 'glutes'], s: ['hamstrings'], eq: 'halteres', c: 1, st: ['Grand pas en avant.', 'Descends le genou arrière près du sol.', 'Pousse pour revenir.'] },
  { id: 'bulgarian', n: 'Squat bulgare', p: ['quads', 'glutes'], s: [], eq: 'halteres', c: 1, st: ['Pied arrière sur un banc.', 'Descends sur la jambe avant.', 'Remonte en poussant dans le talon.'] },
  { id: 'leg-ext', n: 'Leg extension', p: ['quads'], s: [], eq: 'machine', c: 0, st: ['Rouleau sur le bas des tibias.', 'Tends les jambes.', 'Redescends lentement.'] },
  { id: 'bw-squat', n: 'Squat au poids du corps', p: ['quads', 'glutes'], s: [], eq: 'pdc', c: 1, st: ['Pieds largeur d\'épaules, bras devant.', 'Descends cuisses parallèles au sol.', 'Remonte.'] },
  { id: 'split-squat', n: 'Fentes alternées', p: ['quads', 'glutes'], s: ['hamstrings'], eq: 'pdc', c: 1, st: ['Debout, mains sur les hanches.', 'Pas en avant, descends.', 'Reviens et change de jambe.'] },
  // Ischios / fessiers
  { id: 'rdl', n: 'Soulevé de terre roumain', p: ['hamstrings', 'glutes'], s: ['back'], eq: 'barre', c: 1, st: ['Genoux légèrement fléchis.', 'Pousse les hanches en arrière, barre le long des cuisses.', 'Remonte en serrant les fessiers.'] },
  { id: 'db-rdl', n: 'Roumain haltères', p: ['hamstrings', 'glutes'], s: [], eq: 'halteres', c: 1, st: ['Haltères devant les cuisses.', 'Bascule le buste, dos plat.', 'Remonte en poussant les hanches.'] },
  { id: 'leg-curl', n: 'Leg curl', p: ['hamstrings'], s: [], eq: 'machine', c: 0, st: ['Rouleau au-dessus des talons.', 'Fléchis les jambes.', 'Reviens lentement.'] },
  { id: 'sl-rdl', n: 'Roumain sur une jambe', p: ['hamstrings', 'glutes'], s: [], eq: 'pdc', c: 0, st: ['Debout sur une jambe.', 'Bascule le buste, jambe libre en arrière.', 'Reviens debout.'] },
  { id: 'hip-thrust', n: 'Hip thrust', p: ['glutes'], s: ['hamstrings'], eq: 'barre', c: 1, st: ['Haut du dos sur un banc, barre sur les hanches.', 'Monte les hanches.', 'Serre les fessiers en haut.'] },
  { id: 'glute-bridge', n: 'Pont fessier', p: ['glutes'], s: ['hamstrings'], eq: 'pdc', c: 0, st: ['Allongé, genoux fléchis.', 'Monte les hanches.', 'Redescends lentement.'] },
  { id: 'kickback', n: 'Kickback poulie', p: ['glutes'], s: [], eq: 'poulie', c: 0, st: ['Sangle à la cheville.', 'Pousse la jambe en arrière.', 'Reviens en contrôlant.'] },
  // Mollets
  { id: 'calf-machine', n: 'Mollets debout machine', p: ['calves'], s: [], eq: 'machine', c: 0, st: ['Avant du pied sur la marche.', 'Monte sur la pointe.', 'Descends talons bas.'] },
  { id: 'db-calf', n: 'Mollets haltères', p: ['calves'], s: [], eq: 'halteres', c: 0, st: ['Haltères en main, sur une marche.', 'Monte sur la pointe.', 'Descends lentement.'] },
  { id: 'bw-calf', n: 'Mollets au poids du corps', p: ['calves'], s: [], eq: 'pdc', c: 0, st: ['Sur une marche.', 'Monte sur la pointe.', 'Descends lentement.'] },
  // Abdos
  { id: 'plank', n: 'Gainage', p: ['abs'], s: [], eq: 'pdc', c: 0, st: ['Sur les avant-bras, corps aligné.', 'Serre abdos et fessiers.', 'Tiens la position (reps = secondes).'] },
  { id: 'crunch', n: 'Crunch', p: ['abs'], s: [], eq: 'pdc', c: 0, st: ['Allongé, genoux fléchis.', 'Enroule le haut du dos.', 'Redescends lentement.'] },
  { id: 'leg-raise', n: 'Relevé de jambes suspendu', p: ['abs'], s: ['forearms'], eq: 'pdc', c: 0, st: ['Suspendu à une barre.', 'Monte les jambes à 90°.', 'Redescends sans balancer.'] },
  { id: 'cable-crunch', n: 'Crunch à la poulie', p: ['abs'], s: [], eq: 'poulie', c: 0, st: ['À genoux, corde derrière la tête.', 'Enroule le buste vers le sol.', 'Remonte lentement.'] },
  { id: 'russian', n: 'Russian twist', p: ['abs'], s: [], eq: 'pdc', c: 0, st: ['Assis, buste incliné, pieds levés.', 'Tourne le buste d\'un côté à l\'autre.', 'Garde le dos droit.'] },
  { id: 'climber', n: 'Mountain climbers', p: ['abs'], s: ['shoulders'], eq: 'pdc', c: 0, st: ['Position de pompe.', 'Ramène les genoux vers la poitrine en alternant.', 'Garde les hanches basses.'] },
  // Trapèzes / avant-bras
  { id: 'shrug', n: 'Shrugs haltères', p: ['traps'], s: ['forearms'], eq: 'halteres', c: 0, st: ['Haltères le long du corps.', 'Monte les épaules vers les oreilles.', 'Redescends lentement.'] },
  { id: 'farmer', n: 'Marche du fermier', p: ['forearms', 'traps'], s: ['abs'], eq: 'halteres', c: 0, st: ['Haltères lourds en main.', 'Marche, buste droit.', 'Reps = mètres ou secondes.'] }
];

// Exercices supplémentaires
EXERCISES.push(
  { id: 'front-squat', n: 'Squat avant (front squat)', p: ['quads'], s: ['glutes', 'abs'], eq: 'barre', c: 1, st: ['Barre posée sur l\'avant des épaules, coudes hauts.', 'Descends buste droit, genoux vers l\'avant.', 'Remonte en gardant les coudes levés.'] },
  { id: 'hack-squat', n: 'Hack squat', p: ['quads'], s: ['glutes'], eq: 'machine', c: 1, st: ['Dos contre le dossier, épaules sous les appuis.', 'Descends jusqu\'à 90° ou plus bas.', 'Pousse dans les talons.'] },
  { id: 'db-front-squat', n: 'Squat avant haltères', p: ['quads'], s: ['glutes', 'abs'], eq: 'halteres', c: 1, st: ['Haltères sur les épaules, coudes devant.', 'Descends buste droit.', 'Remonte en poussant dans le sol.'] },
  { id: 'sumo-squat', n: 'Squat sumo', p: ['quads', 'glutes'], s: ['hamstrings'], eq: 'pdc', c: 1, st: ['Pieds très écartés, pointes vers l\'extérieur.', 'Descends genoux dans l\'axe des pieds.', 'Remonte en serrant les fessiers.'] },
  { id: 'jump-squat', n: 'Squat sauté', p: ['quads', 'glutes'], s: ['calves'], eq: 'pdc', c: 1, st: ['Descends en squat.', 'Saute de façon explosive.', 'Réception souple, enchaîne.'] },
  { id: 'step-up', n: 'Montées sur banc', p: ['quads', 'glutes'], s: ['hamstrings'], eq: 'pdc', c: 1, st: ['Un pied sur un banc ou une marche.', 'Monte en poussant sur la jambe du haut.', 'Redescends en contrôlant.'] },
  { id: 'walking-lunge', n: 'Fentes marchées', p: ['quads', 'glutes'], s: ['hamstrings'], eq: 'pdc', c: 1, st: ['Grand pas en avant, descends.', 'Enchaîne avec l\'autre jambe en avançant.', 'Buste droit tout du long.'] },
  { id: 'reverse-lunge', n: 'Fentes arrière', p: ['quads', 'glutes'], s: [], eq: 'pdc', c: 1, st: ['Recule une jambe.', 'Descends le genou arrière près du sol.', 'Reviens debout.'] },
  { id: 'hex-deadlift', n: 'Soulevé de terre trap bar', p: ['quads', 'glutes', 'back'], s: ['hamstrings', 'traps'], eq: 'barre', c: 1, st: ['Au centre de la trap bar, dos plat.', 'Pousse dans le sol pour te relever.', 'Redescends en contrôlant.'] },
  { id: 'sumo-deadlift', n: 'Soulevé de terre sumo', p: ['glutes', 'hamstrings'], s: ['quads', 'back'], eq: 'barre', c: 1, st: ['Pieds écartés, mains entre les jambes.', 'Pousse les genoux vers l\'extérieur et tends les hanches.', 'Redescends dos plat.'] },
  { id: 'good-morning', n: 'Good morning', p: ['hamstrings'], s: ['back', 'glutes'], eq: 'barre', c: 1, st: ['Barre sur les trapèzes, genoux souples.', 'Bascule le buste vers l\'avant, dos plat.', 'Remonte en poussant les hanches.'] },
  { id: 'seated-leg-curl', n: 'Leg curl assis', p: ['hamstrings'], s: [], eq: 'machine', c: 0, st: ['Rouleau derrière les chevilles.', 'Ramène les talons sous le siège.', 'Reviens lentement.'] },
  { id: 'db-hip-thrust', n: 'Hip thrust haltère', p: ['glutes'], s: ['hamstrings'], eq: 'halteres', c: 1, st: ['Dos sur un banc, haltère sur les hanches.', 'Monte les hanches.', 'Serre les fessiers en haut.'] },
  { id: 'sl-bridge', n: 'Pont fessier une jambe', p: ['glutes'], s: ['hamstrings'], eq: 'pdc', c: 0, st: ['Allongé, une jambe tendue en l\'air.', 'Monte les hanches sur l\'autre jambe.', 'Redescends lentement.'] },
  { id: 'abduction', n: 'Abduction machine', p: ['glutes'], s: [], eq: 'machine', c: 0, st: ['Assis, coussins à l\'extérieur des genoux.', 'Écarte les jambes.', 'Reviens lentement.'] },
  { id: 'kb-swing', n: 'Kettlebell swing', p: ['glutes', 'hamstrings'], s: ['back', 'shoulders'], eq: 'halteres', c: 1, st: ['Kettlebell entre les jambes, dos plat.', 'Projette les hanches vers l\'avant.', 'Laisse redescendre et enchaîne.'] },
  { id: 'barbell-calf', n: 'Mollets à la barre', p: ['calves'], s: [], eq: 'barre', c: 0, st: ['Barre sur les trapèzes.', 'Monte sur la pointe des pieds.', 'Redescends lentement.'] },
  { id: 'incline-bench', n: 'Développé incliné barre', p: ['chest'], s: ['shoulders', 'triceps'], eq: 'barre', c: 1, st: ['Banc incliné à 30°.', 'Descends la barre sur le haut des pecs.', 'Pousse jusqu\'à bras tendus.'] },
  { id: 'decline-bench', n: 'Développé décliné', p: ['chest'], s: ['triceps'], eq: 'barre', c: 1, st: ['Banc décliné, pieds bloqués.', 'Descends la barre sur le bas des pecs.', 'Pousse.'] },
  { id: 'close-bench', n: 'Développé couché prise serrée', p: ['triceps', 'chest'], s: ['shoulders'], eq: 'barre', c: 1, st: ['Mains écartées de la largeur des épaules.', 'Descends coudes le long du corps.', 'Pousse.'] },
  { id: 'pec-deck', n: 'Pec deck', p: ['chest'], s: [], eq: 'machine', c: 0, st: ['Avant-bras ou mains sur les poignées.', 'Ramène les bras devant toi.', 'Ouvre lentement.'] },
  { id: 'incline-db-fly', n: 'Écarté incliné haltères', p: ['chest'], s: [], eq: 'halteres', c: 0, st: ['Banc incliné, haltères au-dessus.', 'Ouvre en arc de cercle.', 'Referme en serrant.'] },
  { id: 'incline-pushup', n: 'Pompes inclinées', p: ['chest'], s: ['triceps'], eq: 'pdc', c: 1, st: ['Mains sur un banc ou une marche.', 'Descends la poitrine vers le support.', 'Pousse.'] },
  { id: 'decline-pushup', n: 'Pompes déclinées', p: ['chest'], s: ['shoulders', 'triceps'], eq: 'pdc', c: 1, st: ['Pieds surélevés sur un banc.', 'Descends la poitrine vers le sol.', 'Pousse.'] },
  { id: 'tbar-row', n: 'Rowing T-bar', p: ['back'], s: ['biceps', 'traps'], eq: 'barre', c: 1, st: ['Buste penché, dos plat.', 'Tire la barre vers la poitrine.', 'Redescends lentement.'] },
  { id: 'chest-row', n: 'Rowing haltères buste appuyé', p: ['back'], s: ['biceps'], eq: 'halteres', c: 1, st: ['Ventre contre un banc incliné.', 'Tire les haltères vers les hanches.', 'Redescends bras tendus.'] },
  { id: 'close-pulldown', n: 'Tirage vertical prise serrée', p: ['back'], s: ['biceps'], eq: 'poulie', c: 1, st: ['Poignée serrée, buste légèrement en arrière.', 'Tire vers le haut de la poitrine.', 'Remonte lentement.'] },
  { id: 'neutral-pullup', n: 'Tractions prise neutre', p: ['back'], s: ['biceps'], eq: 'pdc', c: 1, st: ['Paumes face à face.', 'Monte le menton au-dessus des poignées.', 'Redescends bras tendus.'] },
  { id: 'back-ext', n: 'Extensions lombaires', p: ['back'], s: ['glutes', 'hamstrings'], eq: 'machine', c: 0, st: ['Hanches sur le coussin.', 'Descends le buste, dos plat.', 'Remonte jusqu\'à l\'alignement.'] },
  { id: 'arnold', n: 'Développé Arnold', p: ['shoulders'], s: ['triceps'], eq: 'halteres', c: 1, st: ['Haltères devant le visage, paumes vers toi.', 'Pousse en tournant les paumes vers l\'avant.', 'Redescends en inversant.'] },
  { id: 'push-press', n: 'Push press', p: ['shoulders'], s: ['triceps', 'quads'], eq: 'barre', c: 1, st: ['Barre sur le haut de la poitrine.', 'Petite flexion des jambes puis impulsion.', 'Pousse la barre au-dessus de la tête.'] },
  { id: 'upright-row', n: 'Tirage menton haltères', p: ['shoulders', 'traps'], s: [], eq: 'halteres', c: 0, st: ['Haltères devant les cuisses.', 'Monte les coudes jusqu\'aux épaules.', 'Redescends lentement.'] },
  { id: 'cable-rear-fly', n: 'Oiseau à la poulie', p: ['shoulders'], s: ['traps'], eq: 'poulie', c: 0, st: ['Poulies croisées à hauteur d\'épaules.', 'Ouvre les bras vers l\'arrière.', 'Reviens lentement.'] },
  { id: 'ez-curl', n: 'Curl barre EZ', p: ['biceps'], s: ['forearms'], eq: 'barre', c: 0, st: ['Prise sur les angles de la barre EZ.', 'Monte sans bouger les coudes.', 'Redescends lentement.'] },
  { id: 'preacher', n: 'Curl pupitre', p: ['biceps'], s: [], eq: 'barre', c: 0, st: ['Bras posés sur le pupitre.', 'Monte la barre.', 'Redescends jusqu\'à bras presque tendus.'] },
  { id: 'concentration', n: 'Curl concentré', p: ['biceps'], s: [], eq: 'halteres', c: 0, st: ['Assis, coude contre l\'intérieur de la cuisse.', 'Monte l\'haltère.', 'Redescends lentement.'] },
  { id: 'incline-curl', n: 'Curl incliné haltères', p: ['biceps'], s: [], eq: 'halteres', c: 0, st: ['Dos sur un banc incliné, bras pendants.', 'Monte les haltères.', 'Redescends complètement.'] },
  { id: 'machine-curl', n: 'Curl machine', p: ['biceps'], s: [], eq: 'machine', c: 0, st: ['Bras sur le pupitre de la machine.', 'Fléchis les coudes.', 'Reviens lentement.'] },
  { id: 'kickback-tri', n: 'Kickback triceps', p: ['triceps'], s: [], eq: 'halteres', c: 0, st: ['Buste penché, coude collé au corps.', 'Tends le bras vers l\'arrière.', 'Reviens lentement.'] },
  { id: 'cable-oh-ext', n: 'Extension triceps nuque poulie', p: ['triceps'], s: [], eq: 'poulie', c: 0, st: ['Dos à la poulie, corde derrière la tête.', 'Tends les bras vers l\'avant.', 'Reviens lentement.'] },
  { id: 'wrist-curl', n: 'Curl poignets', p: ['forearms'], s: [], eq: 'halteres', c: 0, st: ['Avant-bras sur les cuisses, paumes vers le haut.', 'Monte les poignets.', 'Redescends lentement.'] },
  { id: 'bicycle', n: 'Crunch vélo', p: ['abs'], s: [], eq: 'pdc', c: 0, st: ['Allongé, mains derrière la tête.', 'Ramène coude vers genou opposé.', 'Alterne en pédalant.'] },
  { id: 'lying-leg-raise', n: 'Relevé de jambes au sol', p: ['abs'], s: [], eq: 'pdc', c: 0, st: ['Allongé, jambes tendues.', 'Monte les jambes à la verticale.', 'Redescends sans toucher le sol.'] },
  { id: 'ab-wheel', n: 'Roue abdominale', p: ['abs'], s: ['shoulders', 'back'], eq: 'pdc', c: 0, st: ['À genoux, mains sur la roue.', 'Roule vers l\'avant, dos gainé.', 'Reviens en contractant les abdos.'] },
  { id: 'burpee', n: 'Burpees', p: ['quads', 'chest'], s: ['shoulders', 'abs'], eq: 'pdc', c: 1, st: ['Descends en squat, mains au sol.', 'Saute en planche puis reviens.', 'Saute bras en l\'air.'] },
  { id: 'box-jump', n: 'Box jump', p: ['quads', 'glutes'], s: ['calves'], eq: 'pdc', c: 1, st: ['Face à une box stable.', 'Saute à pieds joints dessus.', 'Redescends en marchant.'] }
);
const EX = Object.fromEntries(EXERCISES.map(e => [e.id, e]));

// Valeurs pour 100 g
const FOODS = [
  ['Blanc de poulet cuit', 165, 31, 0, 3.6], ['Steak haché 5 %', 125, 21, 0, 5], ['Saumon', 208, 20, 0, 13],
  ['Thon en boîte au naturel', 116, 26, 0, 1], ['Œuf entier', 143, 13, 0.7, 10], ['Blanc d\'œuf', 52, 11, 0.7, 0.2],
  ['Fromage blanc 0 %', 46, 8, 4, 0.2], ['Skyr', 63, 11, 4, 0.2], ['Yaourt grec', 97, 9, 4, 5],
  ['Lait demi-écrémé', 46, 3.3, 4.8, 1.6], ['Whey (poudre)', 380, 78, 8, 5], ['Tofu', 120, 13, 2, 7],
  ['Riz blanc cuit', 130, 2.7, 28, 0.3], ['Pâtes cuites', 157, 5.8, 31, 0.9], ['Flocons d\'avoine', 372, 13, 59, 7],
  ['Pain complet', 247, 13, 41, 3.4], ['Baguette', 270, 9, 55, 1.5], ['Pomme de terre cuite', 87, 1.9, 20, 0.1],
  ['Patate douce cuite', 90, 2, 21, 0.1], ['Quinoa cuit', 120, 4.4, 21, 1.9], ['Lentilles cuites', 116, 9, 20, 0.4],
  ['Pois chiches cuits', 164, 9, 27, 2.6], ['Banane', 89, 1.1, 23, 0.3], ['Pomme', 52, 0.3, 14, 0.2],
  ['Orange', 47, 0.9, 12, 0.1], ['Fruits rouges', 50, 1, 12, 0.3], ['Brocoli', 34, 2.8, 7, 0.4],
  ['Haricots verts', 31, 1.8, 7, 0.1], ['Salade verte', 15, 1.4, 2.9, 0.2], ['Tomate', 18, 0.9, 3.9, 0.2],
  ['Avocat', 160, 2, 9, 15], ['Amandes', 579, 21, 22, 50], ['Beurre de cacahuète', 588, 25, 20, 50],
  ['Huile d\'olive', 884, 0, 0, 100], ['Emmental', 380, 28, 0, 30], ['Mozzarella', 280, 22, 2, 22],
  ['Chocolat noir 70 %', 598, 7.8, 46, 43], ['Pizza margherita', 266, 11, 33, 10], ['Burger', 254, 13, 24, 12],
  ['Frites', 312, 3.4, 41, 15], ['Jus d\'orange', 45, 0.7, 10, 0.2], ['Miel', 304, 0.3, 82, 0]
].map(([n, kcal, p, c, f]) => ({ n, kcal, p, c, f }));

const RANKS = [
  { n: 'Rookie', xp: 0 }, { n: 'Débutant', xp: 500 }, { n: 'Régulier', xp: 1500 }, { n: 'Confirmé', xp: 3500 },
  { n: 'Athlète', xp: 6500 }, { n: 'Élite', xp: 11000 }, { n: 'Légende', xp: 17000 }, { n: 'GOAT', xp: 25000 }
];

const GOALS = {
  muscle: { label: 'Prendre du muscle', icon: '💪', sets: 3, reps: '8-12', iso: '10-15', rest: 90, kcal: 1.1 },
  strength: { label: 'Gagner en force', icon: '🏋️', sets: 4, reps: '5', iso: '8-10', rest: 150, kcal: 1.05 },
  fatloss: { label: 'Perdre du gras', icon: '🔥', sets: 3, reps: '10-12', iso: '12-15', rest: 60, kcal: 0.8 },
  fitness: { label: 'Être en forme', icon: '⚡', sets: 3, reps: '10', iso: '12', rest: 75, kcal: 1 }
};

const DAY_TYPES = {
  full: { n: 'Full body', slots: ['quads', 'chest', 'back', 'shoulders', 'hamstrings', 'biceps', 'triceps', 'abs'] },
  push: { n: 'Poussée', slots: ['chest', 'shoulders', 'chest', 'triceps', 'shoulders', 'triceps', 'chest'] },
  pull: { n: 'Tirage', slots: ['back', 'back', 'biceps', 'back', 'biceps', 'traps', 'abs'] },
  legs: { n: 'Jambes', slots: ['quads', 'hamstrings', 'quads', 'glutes', 'hamstrings', 'calves', 'abs'] },
  upper: { n: 'Haut du corps', slots: ['chest', 'back', 'shoulders', 'back', 'chest', 'biceps', 'triceps'] },
  lower: { n: 'Bas du corps', slots: ['quads', 'hamstrings', 'glutes', 'quads', 'calves', 'abs', 'hamstrings'] }
};

const SPLITS = {
  2: { types: ['full', 'full'], dows: [1, 4] },
  3: { types: ['full', 'full', 'full'], dows: [1, 3, 5] },
  4: { types: ['upper', 'lower', 'upper', 'lower'], dows: [1, 2, 4, 5] },
  5: { types: ['push', 'pull', 'legs', 'upper', 'lower'], dows: [1, 2, 3, 5, 6] },
  6: { types: ['push', 'pull', 'legs', 'push', 'pull', 'legs'], dows: [1, 2, 3, 4, 5, 6] }
};

const DOW = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const DOW_LONG = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const MEALS = { breakfast: 'Petit-déjeuner', lunch: 'Déjeuner', dinner: 'Dîner', snack: 'Collations' };

// Illustrations : « Exercise data by RepDB (repdb.co) », offre gratuite (crédit obligatoire).
// [planche, ligne, nb de lignes, nb d'images] — planche img/ex-<muscle>.webp, colonne 1 = départ, colonne 2 = fin.
const EX_IMG = {"bench":["chest",0,14,2],"incline-db":["chest",1,14,2],"db-bench":["chest",2,14,2],"chest-press":["chest",3,14,2],"cable-fly":["chest",4,14,2],"db-fly":["chest",5,14,2],"pushup":["chest",6,14,2],"dips":["chest",7,14,2],"incline-bench":["chest",8,14,2],"decline-bench":["chest",9,14,2],"pec-deck":["chest",10,14,2],"incline-db-fly":["chest",11,14,2],"incline-pushup":["chest",12,14,2],"decline-pushup":["chest",13,14,2],"pullup":["back",0,13,2],"lat-pulldown":["back",1,13,2],"bb-row":["back",2,13,2],"db-row":["back",3,13,2],"cable-row":["back",4,13,2],"deadlift":["back",5,13,2],"inverted-row":["back",6,13,2],"db-pullover":["back",7,13,2],"tbar-row":["back",8,13,2],"chest-row":["back",9,13,2],"close-pulldown":["back",10,13,2],"neutral-pullup":["back",11,13,2],"back-ext":["back",12,13,2],"ohp":["shoulders",0,12,2],"db-press":["shoulders",1,12,2],"machine-press":["shoulders",2,12,2],"lateral":["shoulders",3,12,2],"cable-lateral":["shoulders",4,12,2],"rear-fly":["shoulders",5,12,2],"face-pull":["shoulders",6,12,2],"pike-pushup":["shoulders",7,12,2],"arnold":["shoulders",8,12,2],"push-press":["shoulders",9,12,2],"upright-row":["shoulders",10,12,2],"cable-rear-fly":["shoulders",11,12,2],"bb-curl":["biceps",0,10,2],"db-curl":["biceps",1,10,2],"hammer":["biceps",2,10,2],"cable-curl":["biceps",3,10,2],"chinup":["biceps",4,10,2],"ez-curl":["biceps",5,10,2],"preacher":["biceps",6,10,2],"concentration":["biceps",7,10,2],"incline-curl":["biceps",8,10,2],"machine-curl":["biceps",9,10,2],"pushdown":["triceps",0,8,2],"oh-ext":["triceps",1,8,2],"skull":["triceps",2,8,2],"diamond":["triceps",3,8,2],"bench-dips":["triceps",4,8,2],"close-bench":["triceps",5,8,2],"kickback-tri":["triceps",6,8,2],"cable-oh-ext":["triceps",7,8,2],"squat":["quads",0,19,2],"leg-press":["quads",1,19,2],"goblet":["quads",2,19,2],"lunge":["quads",3,19,2],"bulgarian":["quads",4,19,2],"leg-ext":["quads",5,19,2],"bw-squat":["quads",6,19,2],"split-squat":["quads",7,19,2],"front-squat":["quads",8,19,2],"hack-squat":["quads",9,19,2],"db-front-squat":["quads",10,19,2],"sumo-squat":["quads",11,19,2],"jump-squat":["quads",12,19,2],"step-up":["quads",13,19,2],"walking-lunge":["quads",14,19,2],"reverse-lunge":["quads",15,19,2],"hex-deadlift":["quads",16,19,2],"burpee":["quads",17,19,1],"box-jump":["quads",18,19,2],"rdl":["hamstrings",0,6,2],"db-rdl":["hamstrings",1,6,2],"leg-curl":["hamstrings",2,6,2],"sl-rdl":["hamstrings",3,6,2],"good-morning":["hamstrings",4,6,2],"seated-leg-curl":["hamstrings",5,6,2],"hip-thrust":["glutes",0,8,2],"glute-bridge":["glutes",1,8,2],"kickback":["glutes",2,8,2],"sumo-deadlift":["glutes",3,8,2],"db-hip-thrust":["glutes",4,8,2],"sl-bridge":["glutes",5,8,2],"abduction":["glutes",6,8,2],"kb-swing":["glutes",7,8,2],"calf-machine":["calves",0,4,2],"db-calf":["calves",1,4,2],"bw-calf":["calves",2,4,2],"barbell-calf":["calves",3,4,2],"plank":["abs",0,9,1],"crunch":["abs",1,9,2],"leg-raise":["abs",2,9,2],"cable-crunch":["abs",3,9,2],"russian":["abs",4,9,2],"climber":["abs",5,9,2],"bicycle":["abs",6,9,2],"lying-leg-raise":["abs",7,9,2],"ab-wheel":["abs",8,9,2],"shrug":["traps",0,1,2],"farmer":["forearms",0,2,1],"wrist-curl":["forearms",1,2,2]};
