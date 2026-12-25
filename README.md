# BROWSE · site, commande et administration

Le site du café : un film qui avance avec le doigt sur l'accueil, la carte, le panier avec son code à scanner, l'espace serveur et l'espace responsable.
Il utilise **la même base de données que le projet `restaurant`** : mêmes comptes, mêmes produits, collections, suppléments, tables et commandes. La partie 3D des plats n'est pas utilisée ici, et elle n'est jamais modifiée.

| Adresse | Pour qui |
| --- | --- |
| `/` et `/carte` | les clients |
| `/panier` | le client montre son code, puis suit sa commande |
| `/serveur` | le serveur se connecte, scanne le code et valide |
| `/admin` | le responsable : tableau de bord, commandes, produits, collections, salle, réglages |

## Mettre en ligne (Vercel)

1. Importer ce dépôt : Vercel reconnaît Next.js tout seul, il n'y a rien à régler.
2. Lancer le déploiement : le site s'ouvre tout de suite avec la carte d'exemple.
3. Ajouter les variables ci-dessous (**Settings, Environment Variables**), puis relancer le déploiement (**Redeploy**) pour ouvrir les commandes et l'admin.

| Variable | Valeur |
| --- | --- |
| `MONGODB_URI` | la même que dans le projet `restaurant` |
| `AUTH_SECRET` | un long texte secret (`npx auth secret`) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | les mêmes que dans le projet `restaurant` |
| `RESTAURANT_SLUG` | `browse` (le nom court du café dans la base) |
| `APP_URL` | l'adresse du site, par exemple `https://browse.exemple.com` |
| `CAFE_TIME_ZONE` | facultatif : le fuseau horaire du café, `Africa/Casablanca` par défaut |

Sans base de données, le site s'ouvre quand même avec la carte d'exemple. C'est pratique pour le montrer, mais les paniers n'ont pas de code.

## Première ouverture

1. Aller sur `/admin` et se connecter avec `ADMIN_EMAIL` et `ADMIN_PASSWORD`.
2. Créer le café et le compte de son gérant.
3. Dans **Produits**, ajouter un produit ou choisir « Utiliser la carte d'exemple ». Les noms, descriptions et prix de cet exemple sont inventés : tout se modifie. Les photos sont en format vertical 4:5, par exemple 1200 × 1500 pixels : la carte les affiche en entier.
4. Dans **Salle**, ajouter les tables, imprimer leurs QR codes, puis ajouter chaque serveur et lui donner son code ou sa carte.

Si le café existe déjà dans `restaurant`, il suffit de mettre son nom court dans `RESTAURANT_SLUG` : sa carte apparaît tout de suite.

## Se connecter

| Qui | Comment | Durée |
| --- | --- | --- |
| Serveur | il choisit son nom et tape son code à 6 chiffres, ou scanne son QR code | jusqu'à ce qu'il se déconnecte (60 jours au plus) |
| Responsable | e-mail et mot de passe, ou son propre code créé dans **Réglages** (QR code et code-barres) | 18 heures |

- Un serveur ne voit que les commandes qu'il a validées. Le responsable les voit toutes.
- Les codes sont dans **Salle**, on peut les revoir et les imprimer. « Changer le code » annule l'ancien et déconnecte ses téléphones.
- Après 5 mauvais codes, le nom est bloqué 5 minutes, puis de plus en plus longtemps. Le QR code continue de marcher.
- Les codes sont calculés à partir de `AUTH_SECRET` : ils ne sont pas dans la base, et ils changent tous si cette variable change.

## Le parcours d'une commande

1. Le client compose son panier. Un code de 4 lettres, un QR code et un code-barres s'affichent. Ils restent les mêmes s'il change son panier.
2. Le serveur scanne avec son téléphone ou une douchette, ou tape les 4 lettres. Il choisit la table et valide.
3. La commande arrive dans `/admin` et dans l'admin du projet `restaurant`. Le client la suit sur son téléphone.

Les prix sont toujours recalculés par le serveur à partir de la base.

## Changer le film

Il faut une vidéo verticale (9:16) et `ffmpeg`.

```bash
npm run film -- ma-video.mp4
```

La commande remplace les images de `public/film`. Il reste à régler :

- les scènes dans `src/content/film.js` : une par catégorie, avec le début et la fin de sa pause. Les numéros sont ceux des images de la vidéo (secondes × images par seconde) ;
- leur rythme dans `src/components/home/hero/timeline.js`.

Pour un film plus fluide, mesurer ensuite le mouvement entre les images (Python, `numpy` et `opencv-python`) :

```bash
python3 scripts/motion.py
```

Le verre du début (`glass.webp` et la liste `GLASS`) ne vaut que pour la vidéo actuelle : avec une autre vidéo, le film commence directement par sa première image.
Le produit vendu pendant chaque scène se choisit dans **Réglages**. Sa catégorie donne le titre.

## Travailler sur le site

```bash
npm install
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

| Dossier | Contenu |
| --- | --- |
| `src/components/home/hero` | le film de l'accueil |
| `src/components/{menu,cart}` | la carte et le panier |
| `src/components/{staff,admin}` | l'espace serveur et l'espace responsable |
| `src/models` | les mêmes collections que `restaurant`, plus `carttickets` et `staffmembers` |
| `src/lib/prompt.js` | le modèle de prompt photo, copié depuis la fiche d'un produit |

Polices : Fraunces et Sofia Sans, sous licence libre (`src/fonts/OFL.txt`).
