# Guide d'intégration — Back-end PHP/MySQL
## Plateforme No Kill Eau Douce — FADIL KHAOULA 2025-2026

---

## Structure des fichiers à déployer

```
votre-projet/
├── index.html
├── a-propos.html
├── especes-zones.html
├── blog.html
├── galerie.html
├── espace-membre.html
├── evenements.html
├── contact.html
├── admin.html
├── assets_css_styles.css        ← inchangé
├── assets_js_app.js             ← inchangé
│
├── api.php                      ← NOUVEAU (copier depuis backend/)
├── config/
│   └── database.php             ← NOUVEAU (adapter vos identifiants)
├── data/
│   └── static-data.json         ← NOUVEAU (données statiques)
└── uploads/
    └── media/                   ← NOUVEAU (créé auto au 1er upload)
```

---

## Étape 1 — Importer la base de données

```bash
# Via terminal
mysql -u root -p < no_kill_database.sql

# Ou via phpMyAdmin :
# Base de données → Importer → no_kill_database.sql
```

---

## Étape 2 — Configurer la connexion

Ouvrir `config/database.php` et adapter :

```php
define('DB_USER', 'votre_utilisateur_mysql');
define('DB_PASS', 'votre_mot_de_passe');
```

---

## Étape 3 — Générer le hash du mot de passe admin

Créer un fichier temporaire `gen_hash.php` à la racine :

```php
<?php
echo password_hash('Admin2026!', PASSWORD_BCRYPT);
```

Ouvrir `http://localhost/gen_hash.php`, copier le résultat,
puis dans phpMyAdmin exécuter :

```sql
UPDATE admin
SET password_hash = 'VOTRE_HASH_ICI'
WHERE email = 'admin@nokill.local';
```

Supprimer `gen_hash.php` ensuite.

---

## Étape 4 — Permissions upload

```bash
chmod 755 uploads/
chmod 755 uploads/media/
```

---

## Tableau de bord des endpoints API

| Action | Méthode | Rôle requis | Description |
|---|---|---|---|
| `get_stats` | GET | Public | Compteurs accueil + KPI admin |
| `get_static` | GET | Public | Espèces, zones, FAQ (JSON) |
| `get_static&key=especes` | GET | Public | Uniquement les espèces |
| `get_static&key=faq` | GET | Public | Uniquement la FAQ |
| `register_member` | POST | Public | Inscription membre |
| `login_member` | POST | Public | Connexion membre |
| `logout_member` | POST | Membre | Déconnexion |
| `get_current_member` | GET | Public | Session membre actif |
| `update_profile` | POST | Membre | Modifier profil |
| `get_articles` | GET | Public | Articles approuvés |
| `add_article` | POST | Public | Soumettre un article |
| `add_comment` | POST | Public | Ajouter un commentaire |
| `delete_comment` | POST | Membre/Admin | Supprimer commentaire |
| `get_media` | GET | Public | Médias approuvés |
| `upload_media` | POST | Public | Upload photo/vidéo |
| `get_events` | GET | Public | Liste des événements |
| `add_registration` | POST | Public | S'inscrire à un événement |
| `subscribe_newsletter` | POST | Public | S'abonner newsletter |
| `send_contact` | POST | Public | Envoyer message contact |
| `login_admin` | POST | Public | Connexion admin |
| `logout_admin` | POST | Admin | Déconnexion admin |
| `get_members` | POST | Admin | Liste membres |
| `delete_member` | POST | Admin | Supprimer un membre |
| `approve_article` | POST | Admin | Valider un article |
| `delete_article` | POST | Admin | Supprimer un article |
| `approve_media` | POST | Admin | Valider un média |
| `delete_media` | POST | Admin | Supprimer un média |
| `add_event` | POST | Admin | Créer un événement |
| `delete_event` | POST | Admin | Supprimer un événement |
| `get_registrations` | POST | Admin | Toutes les inscriptions |
| `delete_registration` | POST | Admin | Supprimer inscription |
| `get_newsletters` | POST | Admin | Liste abonnés |
| `delete_newsletter` | POST | Admin | Supprimer abonné |
| `get_contacts` | POST | Admin | Messages de contact |
| `read_contact` | POST | Admin | Marquer lu |
| `delete_contact` | POST | Admin | Supprimer message |

---

## Exemples d'appels JS (remplacement du localStorage)

### Compteurs accueil (remplace `updateCounters`)

```javascript
fetch('api.php?action=get_stats')
  .then(r => r.json())
  .then(res => {
    if (res.success) {
      $('#heroArticles').text(res.data.articles);
      $('#heroMembers').text(res.data.membres);
      $('#heroEvents').text(res.data.evenements);
      $('#heroMedia').text(res.data.media);
    }
  });
```

### Inscription membre

```javascript
fetch('api.php?action=register_member', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    nom: 'Jean Dupont',
    email: 'jean@exemple.fr',
    mot_de_passe: 'MotDePasse123',
    confirmation: 'MotDePasse123'
  })
}).then(r => r.json()).then(res => {
  if (res.success) {
    // res.data contient { id, nom, email, joinedAt }
    setFeedback('#registerFeedback', res.message, 'success');
  } else {
    setFeedback('#registerFeedback', res.message, 'error');
  }
});
```

### Upload média (formulaire multipart)

```javascript
const formData = new FormData();
formData.append('titre',  $('#mediaTitle').val());
formData.append('auteur', $('#mediaAuthor').val());
formData.append('type',   $('#mediaType').val());
formData.append('zone',   $('#mediaZone').val());
formData.append('fichier', $('#mediaFile')[0].files[0]);

fetch('api.php?action=upload_media', {
  method: 'POST',
  body: formData   // PAS de Content-Type header : laissé automatique
}).then(r => r.json()).then(res => {
  setFeedback('#mediaFeedback', res.message, res.success ? 'success' : 'error');
});
```

### Données statiques JSON (espèces)

```javascript
// Remplace data.species du localStorage
fetch('api.php?action=get_static&key=especes')
  .then(r => r.json())
  .then(res => {
    if (res.success) renderSpeciesFromAPI(res.data);
  });
```

---

## Répartition données MySQL / JSON (conforme cahier des charges)

| Données | Stockage | Raison |
|---|---|---|
| Utilisateurs | MySQL | Dynamique, authentification |
| Articles | MySQL | Dynamique, modération |
| Commentaires | MySQL | Dynamique, lié aux articles |
| Médias galerie | MySQL | Dynamique, upload fichiers |
| Événements | MySQL | Dynamique, admin |
| Inscriptions | MySQL | Dynamique, contrainte unicité |
| Messages contact | MySQL | Dynamique, suivi lu/non lu |
| Newsletter | MySQL | Dynamique, emails uniques |
| **Espèces** | **JSON** | Référentiel stable |
| **Zones de pêche** | **JSON** | Référentiel stable |
| **FAQ** | **JSON** | Contenu éditorial stable |
| **Paramètres site** | **JSON** | Config générale |

---

## Sécurité implémentée

- Mots de passe hashés avec `password_hash()` bcrypt
- Sessions PHP natives (`nk_session`)
- Requêtes préparées PDO (protection injection SQL)
- Validation emails côté serveur
- Vérification extensions fichiers upload
- Limite taille fichier 10 Mo
- Actions admin protégées par `$_SESSION['admin']`
- CORS configuré

---

*Projet Développement Digital 1A — FADIL KHAOULA 2025-2026*
