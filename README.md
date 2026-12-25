# BaseStation

BaseStation est un prototype de jeu 3D libre dans un entrepôt de recherche. La scène est reconstruite avec Three.js et ne dépend pas du GLB de collision présent à la racine du dépôt.

## Contenu

- Hall central avec annuaire des salles.
- Laboratoire de chimie avec postes de réaction.
- Atelier d’ingénierie avec banc de test et bras robotisé.
- Mini-datacenter avec racks, ventilateur et console de guidage.
- Salle silencieuse avec console info et atténuation du bourdonnement.
- Laboratoire de biologie avec imprimante 3D de tissues vivants, scanner CL1 et spécimens.
- Extérieur avec lanceur de fusée amateur, ravitaillement et animation de lancement.
- Agrandissement réversible de la pièce courante avec `R`.

## Tester sans terminal

Ouvrir `BaseStation.html` directement dans Chrome. Ce fichier contient le jeu, le CSS et le JavaScript dans un seul document : aucun `npm install`, serveur ou dossier `assets` n’est nécessaire. Il faut un navigateur avec WebGL. Le fonctionnement sur Chromebook reste à valider sur l’appareil.

## Lancer en local

Prérequis : Node.js 22 ou plus récent et npm.

```bash
npm install
```

```bash
npm run dev
```

Ouvrir `http://127.0.0.1:5173` dans un navigateur avec WebGL.

## Contrôles

- `Z`, `Q`, `S`, `D` ou les touches WASD/flèches : se déplacer.
- Souris : regarder autour de soi après avoir cliqué dans le jeu.
- `Maj` : se déplacer plus vite.
- `E` : utiliser le matériel ou la console proche.
- `R` : agrandir ou restaurer la pièce courante.
- `Échap` : libérer la souris.

Pour la fusée, activer une console de guidage dans le datacenter ou la salle silencieuse avec `E`, faire le plein à la borne extérieure si nécessaire, puis utiliser le lanceur.

## Build statique pour Neocities

```bash
npm test
```

```bash
npm run build
```

Le dossier `dist/` contient le site autonome à importer sur Neocities : `index.html` et le dossier `assets/`. Les chemins du build sont relatifs, donc le jeu peut aussi être servi depuis une URL de projet. Ne pas importer `node_modules/`, `src/` ou les fichiers de configuration sur Neocities.

Le build statique a été vérifié dans le sandbox. Le fonctionnement WebGL sur ton Chromebook et l’import réel sur Neocities doivent encore être validés sur tes appareils.

## Vérifications

```bash
npm test
```

```bash
npm run build
```

```bash
git diff --check
```
