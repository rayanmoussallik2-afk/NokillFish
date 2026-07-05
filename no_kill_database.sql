-- ================================================================
--  NO KILL EAU DOUCE — Schéma MySQL complet
--  Cahier des charges : FADIL KHAOULA 2025-2026
--  Conforme à : MLD du cahier des charges + données réelles du JS
--  Version : 2.0  |  Date : 2026-06-09
-- ================================================================

CREATE DATABASE IF NOT EXISTS no_kill_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE no_kill_db;

-- ----------------------------------------------------------------
-- 1. TABLE : admin
--    Compte administrateur unique de la plateforme
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  email         VARCHAR(180)  NOT NULL UNIQUE,
  password_hash VARCHAR(255)  NOT NULL COMMENT 'bcrypt via password_hash()',
  role          VARCHAR(60)   NOT NULL DEFAULT 'Administrateur',
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB COMMENT='Compte administrateur plateforme';

-- Mot de passe démo : Admin2026!  →  générez le hash en PHP :
-- echo password_hash("Admin2026!", PASSWORD_BCRYPT);
INSERT INTO admin (email, password_hash, role) VALUES
  ('admin@nokill.local', '$2y$10$3DDBgilSuXXb/K15hYQPTeaQm7jyGRHbk1Un/qA1t8Ri0mPnKl13S', 'Administrateur');
-- ↑ Mot de passe : Admin2026!


-- ----------------------------------------------------------------
-- 2. TABLE : utilisateurs  (espace-membre)
--    Correspond à la collection JS : data.members
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS utilisateurs (
  id              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  nom             VARCHAR(120)  NOT NULL,
  email           VARCHAR(180)  NOT NULL UNIQUE,
  mot_de_passe    VARCHAR(255)  NOT NULL COMMENT 'bcrypt',
  date_inscription DATE         NOT NULL DEFAULT (CURRENT_DATE),
  created_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_util_email (email)
) ENGINE=InnoDB COMMENT='Membres inscrits — espace-membre.html';

-- Donnée de démo présente dans le JS
INSERT INTO utilisateurs (nom, email, mot_de_passe, date_inscription) VALUES
  ('Salma Idrissi', 'salma@nkill.ma',
   '$2y$10$bbyd59w7xB5Z2GhN9gQoCOIc8Kazfpif4DlKjzK1u87pW1W4YeGI6', '2026-05-31');
-- ↑ Mot de passe : Salma2026!


-- ----------------------------------------------------------------
-- 3. TABLE : especes  (données statiques JSON → référentiel MySQL)
--    Correspond à : data.species  +  MLD espece(id_espece, nom, description)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS especes (
  id_espece   INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  nom         VARCHAR(120)  NOT NULL,
  description TEXT          NOT NULL,
  difficulte  ENUM('Accessible','Moyenne','Élevée') NOT NULL DEFAULT 'Moyenne',
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_espece)
) ENGINE=InnoDB COMMENT='Fiches espèces — especes-zones.html';

INSERT INTO especes (nom, description, difficulte) VALUES
  ('Truite fario',
   'Espèce emblématique des cours d\'eau frais.', 'Moyenne'),
  ('Brochet',
   'Prédateur puissant, idéal pour la sensibilisation No Kill.', 'Élevée'),
  ('Black-bass',
   'Recherche précise et relâche soigneux recommandés.', 'Moyenne'),
  ('Barbeau',
   'Poisson combatif des grandes rivières.', 'Accessible'),
  ('Omble',
   'Espèce fragile des eaux froides de montagne.', 'Élevée');


-- ----------------------------------------------------------------
-- 4. TABLE : zones  (données statiques JSON → référentiel MySQL)
--    MLD : zone(id_zone, nom, description)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS zones (
  id_zone    INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  nom        VARCHAR(60)   NOT NULL UNIQUE
             COMMENT 'riviere | lac | montagne',
  description TEXT,
  PRIMARY KEY (id_zone)
) ENGINE=InnoDB COMMENT='Zones de pêche — especes-zones.html';

INSERT INTO zones (nom, description) VALUES
  ('riviere',  'Cours d\'eau doux, courant, idéal pour la truite et le barbeau.'),
  ('lac',      'Plan d\'eau calme, idéal pour le brochet et le black-bass.'),
  ('montagne', 'Eaux froides d\'altitude, habitat de l\'omble.');


-- ----------------------------------------------------------------
-- 5. TABLE : espece_zone  (relation N–N espèce ↔ zone)
--    MLD : espece_zone(id_espece, id_zone)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS espece_zone (
  id_espece  INT UNSIGNED NOT NULL,
  id_zone    INT UNSIGNED NOT NULL,
  PRIMARY KEY (id_espece, id_zone),
  FOREIGN KEY (id_espece) REFERENCES especes(id_espece) ON DELETE CASCADE,
  FOREIGN KEY (id_zone)   REFERENCES zones(id_zone)    ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Association espèce ↔ zone (N-N)';

-- Associations issues du JS (zone stockée en texte dans le JS)
INSERT INTO espece_zone (id_espece, id_zone) VALUES
  (1, 1),  -- Truite fario  → rivière
  (2, 2),  -- Brochet       → lac
  (3, 2),  -- Black-bass    → lac
  (4, 1),  -- Barbeau       → rivière
  (5, 3);  -- Omble         → montagne


-- ----------------------------------------------------------------
-- 6. TABLE : articles  (blog)
--    MLD : article(id_article, id_user, titre, contenu, date_publication)
--    Champ approved ajouté : modération admin (comme dans le JS)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS articles (
  id_article       INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  id_user          INT UNSIGNED  NULL
                   COMMENT 'NULL si article ajouté sans compte',
  titre            VARCHAR(255)  NOT NULL,
  auteur           VARCHAR(120)  NOT NULL DEFAULT 'Anonyme',
  auteur_email     VARCHAR(180)  NULL,
  contenu          LONGTEXT      NOT NULL,
  approved         TINYINT(1)    NOT NULL DEFAULT 0
                   COMMENT '0=en attente, 1=validé admin',
  date_publication DATE          NOT NULL DEFAULT (CURRENT_DATE),
  created_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_article),
  FOREIGN KEY (id_user) REFERENCES utilisateurs(id) ON DELETE SET NULL,
  INDEX idx_art_approved (approved),
  INDEX idx_art_user (id_user)
) ENGINE=InnoDB COMMENT='Articles du blog';

INSERT INTO articles (titre, auteur, contenu, approved, date_publication) VALUES
  ('Pourquoi la pêche No Kill protège la biodiversité',
   'Équipe No Kill',
   'Le relâcher rapide du poisson limite l\'impact sur les populations locales et sensibilise les pêcheurs à des gestes plus responsables.',
   1, '2026-05-01'),
  ('5 gestes pour manipuler un poisson sans le blesser',
   'Club Eau Douce',
   'Mouiller les mains, réduire le temps hors de l\'eau, utiliser des hameçons adaptés et remettre le poisson calmement dans son milieu.',
   1, '2026-05-10');


-- ----------------------------------------------------------------
-- 7. TABLE : commentaires  (liés aux articles)
--    MLD : commentaire(id_commentaire, id_article, id_user, contenu, date)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS commentaires (
  id_commentaire   INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  id_article       INT UNSIGNED  NOT NULL,
  id_user          INT UNSIGNED  NULL
                   COMMENT 'NULL si commentaire anonyme',
  auteur           VARCHAR(120)  NULL
                   COMMENT 'Nom affiché (objet comment.author du JS)',
  auteur_email     VARCHAR(180)  NULL,
  contenu          TEXT          NOT NULL,
  date_commentaire DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_commentaire),
  FOREIGN KEY (id_article) REFERENCES articles(id_article) ON DELETE CASCADE,
  FOREIGN KEY (id_user)    REFERENCES utilisateurs(id)     ON DELETE SET NULL,
  INDEX idx_com_article (id_article)
) ENGINE=InnoDB COMMENT='Commentaires du blog';

INSERT INTO commentaires (id_article, auteur, contenu) VALUES
  (1, NULL, 'Très utile pour expliquer le concept.'),
  (1, NULL, 'Un bon sujet pour la présentation universitaire.'),
  (2, NULL, 'Les conseils sont clairs.'),
  (2, NULL, 'Le point sur les mains mouillées est essentiel.');


-- ----------------------------------------------------------------
-- 8. TABLE : media  (galerie photos / vidéos)
--    MLD : media(id_media, id_user, url_media, type_media, date_upload)
--    Champs supplémentaires : titre, auteur, zone, approved (modération)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS media (
  id_media     INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  id_user      INT UNSIGNED  NULL,
  titre        VARCHAR(255)  NOT NULL,
  auteur       VARCHAR(120)  NOT NULL,
  auteur_email VARCHAR(180)  NULL,
  url_media    VARCHAR(500)  NULL COMMENT 'Chemin fichier uploadé',
  type_media   ENUM('photo','video') NOT NULL DEFAULT 'photo',
  zone         VARCHAR(120)  NULL,
  approved     TINYINT(1)    NOT NULL DEFAULT 0
               COMMENT '0=en attente validation admin',
  date_upload  DATE          NOT NULL DEFAULT (CURRENT_DATE),
  created_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_media),
  FOREIGN KEY (id_user) REFERENCES utilisateurs(id) ON DELETE SET NULL,
  INDEX idx_media_type     (type_media),
  INDEX idx_media_approved (approved)
) ENGINE=InnoDB COMMENT='Galerie photos et vidéos — galerie.html';

INSERT INTO media (titre, auteur, type_media, zone, approved) VALUES
  ('Matin sur la rivière', 'Admin No Kill', 'photo', 'Rivière', 1),
  ('Initiation en club',   'Admin No Kill', 'video', 'Lac',     1);


-- ----------------------------------------------------------------
-- 9. TABLE : evenements
--    MLD : evenement(id_event, titre, description, date_event, lieu)
--    Champ seats ajouté : places disponibles (présent dans le JS)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS evenements (
  id_event    INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  titre       VARCHAR(255)  NOT NULL,
  description TEXT          NULL,
  date_event  DATE          NOT NULL,
  lieu        VARCHAR(120)  NOT NULL,
  seats       SMALLINT UNSIGNED NOT NULL DEFAULT 20
              COMMENT 'Nombre de places disponibles',
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_event),
  INDEX idx_ev_date (date_event)
) ENGINE=InnoDB COMMENT='Événements et concours — evenements.html';

INSERT INTO evenements (titre, date_event, lieu, seats) VALUES
  ('Atelier relâcher en douceur',  '2026-05-06', 'Rabat',    20),
  ('Concours photo nature',        '2026-05-18', 'Ifrane',   35),
  ('Journée nettoyage des berges', '2026-06-01', 'Khenifra', 50);


-- ----------------------------------------------------------------
-- 10. TABLE : inscriptions  (utilisateur ↔ événement N–N)
--     MLD : inscription(id_user, id_event, date_inscription)
--     Champ name/email ajouté : inscription sans compte possible
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inscriptions (
  id_inscription INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  id_user        INT UNSIGNED  NULL
                 COMMENT 'NULL si inscription sans compte',
  id_event       INT UNSIGNED  NOT NULL,
  nom            VARCHAR(120)  NOT NULL,
  email          VARCHAR(180)  NOT NULL,
  date_inscription DATETIME   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_inscription),
  UNIQUE KEY uq_inscription (id_event, email),
  FOREIGN KEY (id_user)  REFERENCES utilisateurs(id) ON DELETE SET NULL,
  FOREIGN KEY (id_event) REFERENCES evenements(id_event) ON DELETE CASCADE,
  INDEX idx_ins_event (id_event),
  INDEX idx_ins_email (email)
) ENGINE=InnoDB COMMENT='Inscriptions aux événements — evenements.html';


-- ----------------------------------------------------------------
-- 11. TABLE : newsletters  (abonnés depuis l'accueil)
--     Champ thème issu du formulaire JS : articles / evenements / especes
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS newsletters (
  id              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  nom             VARCHAR(120)  NOT NULL,
  email           VARCHAR(180)  NOT NULL UNIQUE,
  theme           ENUM('articles','evenements','especes') NOT NULL,
  date_abonnement DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_nl_email (email)
) ENGINE=InnoDB COMMENT='Abonnés newsletter — index.html';


-- ----------------------------------------------------------------
-- 12. TABLE : contacts  (formulaire contact + FAQ)
--     Champ is_read : marquer lu depuis l'admin (comme dans le JS)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contacts (
  id        INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  nom       VARCHAR(120)  NOT NULL,
  email     VARCHAR(180)  NOT NULL,
  message   TEXT          NOT NULL,
  is_read   TINYINT(1)    NOT NULL DEFAULT 0,
  sent_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_ct_read (is_read)
) ENGINE=InnoDB COMMENT='Messages de contact — contact.html';


-- ================================================================
--  RÉSUMÉ DU MODÈLE (conforme MLD cahier des charges)
--
--  Entités   : admin | utilisateurs | especes | zones |
--              articles | commentaires | media | evenements |
--              inscriptions | newsletters | contacts
--
--  Relations :
--    espece  ↔ zone         N–N  via espece_zone
--    utilisateur → article  1–N  (id_user FK)
--    article → commentaire  1–N  (id_article FK)
--    utilisateur → media    1–N  (id_user FK)
--    utilisateur ↔ evenement N–N via inscriptions
-- ================================================================
